import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { z } from "zod/v4";
import { ConsigneSysteme, SchemaDictee, messageUtilisateur } from "@/lib/extraction";
import { autorise, ipDe } from "@/lib/limite";
import { createClient } from "@supabase/supabase-js";

export const runtime = "nodejs";
export const maxDuration = 60;

const Entree = z.object({
  texte: z.string().trim().min(3).max(4000),
  metier: z.string().max(60).optional(),
  catalogue: z
    .array(z.object({ designation: z.string().max(120), unite: z.string().max(20), prix: z.number() }))
    .max(200)
    .optional(),
  brouillon: z.unknown().optional(),
  complement: z.boolean().optional(),
});

/**
 * Compte en ligne branché : la dictée exige une session et décompte le quota sur le serveur
 * (10 dictées/mois en gratuit, sans limite en Premium). Renvoie une réponse d'erreur, ou null si c'est bon.
 */
async function verifierQuota(req: Request, complement: boolean): Promise<Response | null> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const cle = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !cle) return null;
  const jeton = req.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  if (!jeton) return erreur("Connectez-vous pour utiliser la dictée.", 401);
  const sbase = createClient(url, cle, {
    global: { headers: { Authorization: `Bearer ${jeton}` } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data, error } = await sbase.rpc("consommer_dictee", { p_complement: complement });
  if (error) {
    if (/jwt|token/i.test(error.message)) return erreur("Session expirée. Reconnectez-vous.", 401);
    // Le plus souvent : le fichier SQL 0001_facture.sql n'a pas été exécuté dans Supabase.
    console.error("quota dictée (Supabase)", error.code, error.message);
    return erreur("La dictée n'est pas disponible pour le moment (code S1 : base Supabase non prête).", 503);
  }
  if (!data) return Response.json({ erreur: "Vous avez utilisé vos dictées gratuites de ce mois.", quota: true }, { status: 402 });
  return null;
}

function erreur(message: string, status: number) {
  return Response.json({ erreur: message }, { status });
}

export async function POST(req: Request) {
  if (!process.env.ANTHROPIC_API_KEY && !process.env.ANTHROPIC_AUTH_TOKEN) {
    return erreur("La dictée n'est pas encore branchée sur ce serveur. Remplissez le devis à la main.", 503);
  }
  if (!autorise(`extraire:${ipDe(req)}`, 30, 60 * 60 * 1000)) {
    return erreur("Trop de dictées en peu de temps. Réessayez dans un moment.", 429);
  }

  let entree: z.infer<typeof Entree>;
  try {
    entree = Entree.parse(await req.json());
  } catch {
    return erreur("Dictée trop courte ou illisible.", 400);
  }
  const refus = await verifierQuota(req, !!entree.complement);
  if (refus) return refus;

  const client = new Anthropic();
  const modele = process.env.SERVILINK_MODELE || "claude-opus-5-6";
  const contenu = messageUtilisateur({ texte: entree.texte, metier: entree.metier, catalogue: entree.catalogue, brouillon: entree.brouillon });

  // 1er essai : avec les repli automatiques côté serveur (fallbacks). Si le compte Claude refuse cette
  // option ou le modèle (erreur 400/404), on réessaie sans option, puis avec claude-opus-5-5
  // (Opus 5.6 exige la conservation des données 30 jours ; un compte en « zéro conservation » le refuse).
  const essais: { nom: string; appel: () => Promise<{ stop_reason: string | null; parsed_output: unknown }> }[] = [
    {
      nom: `${modele} + fallbacks`,
      appel: () =>
        client.beta.messages.parse({
          model: modele,
          max_tokens: 16000,
          betas: ["server-side-fallback-2026-07-01"],
          fallbacks: "default",
          output_config: { effort: "low", format: betaZodOutputFormat(SchemaDictee) },
          system: ConsigneSysteme,
          messages: [{ role: "user", content: contenu }],
        }),
    },
    {
      nom: modele,
      appel: () =>
        client.messages.parse({
          model: modele,
          max_tokens: 16000,
          output_config: { effort: "low", format: zodOutputFormat(SchemaDictee) },
          system: ConsigneSysteme,
          messages: [{ role: "user", content: contenu }],
        }),
    },
  ];
  if (modele !== "claude-opus-5-5") {
    essais.push({
      nom: "claude-opus-5-5",
      appel: () =>
        client.messages.parse({
          model: "claude-opus-5-5",
          max_tokens: 16000,
          output_config: { effort: "low", format: zodOutputFormat(SchemaDictee) },
          system: ConsigneSysteme,
          messages: [{ role: "user", content: contenu }],
        }),
    });
  }

  let derniere: unknown = null;
  for (const essai of essais) {
    try {
      const reponse = await essai.appel();
      if (reponse.stop_reason !== "end_turn" || !reponse.parsed_output) {
        console.error("dictée non lue", essai.nom, reponse.stop_reason);
        return erreur(`La dictée n'a pas pu être comprise. Parlez à nouveau ou remplissez à la main (code R : ${reponse.stop_reason}).`, 502);
      }
      return Response.json({ resultat: reponse.parsed_output });
    } catch (e) {
      derniere = e;
      console.error("erreur Claude", essai.nom, e instanceof Anthropic.APIError ? `${e.status} ${e.message}` : e);
      // On ne réessaie que si la requête elle-même est refusée (option, modèle) ; pas pour clé, crédit, réseau.
      const reessayer = e instanceof Anthropic.APIError && (e.status === 400 || e.status === 404 || e.status === 403) && !/credit|billing/i.test(e.message);
      if (!reessayer) break;
    }
  }

  const e = derniere;
  if (e instanceof Anthropic.RateLimitError) return erreur("Service de dictée occupé. Réessayez dans une minute.", 503);
  if (e instanceof Anthropic.AuthenticationError) return erreur("La dictée n'est pas disponible pour le moment (code C1 : clé Claude refusée).", 503);
  if (e instanceof Anthropic.APIConnectionError) return erreur("Le serveur de dictée ne répond pas. Réessayez.", 503);
  if (e instanceof Anthropic.APIError) {
    if (/credit|billing/i.test(e.message)) return erreur("La dictée n'est pas disponible pour le moment (code C2 : crédit Claude épuisé).", 503);
    // Le début du message de Claude aide à trouver la cause depuis le téléphone (pas de donnée personnelle dedans).
    const raison = (e.message || "").replace(/^\d{3}\s*/, "").slice(0, 140);
    return erreur(`La dictée n'a pas pu être lue (code C${e.status ?? 0} : ${raison}).`, 502);
  }
  return erreur("La dictée n'a pas pu être comprise. Parlez à nouveau ou remplissez à la main.", 502);
}
