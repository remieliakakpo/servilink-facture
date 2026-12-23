import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { z } from "zod/v4";
import { ConsigneSysteme, SchemaDictee, messageUtilisateur } from "@/lib/extraction";
import { autorise, ipDe } from "@/lib/limite";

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
});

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

  const client = new Anthropic();
  try {
    const reponse = await client.beta.messages.parse({
      model: process.env.SERVILINK_MODELE || "claude-opus-5-6",
      max_tokens: 16000,
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      output_config: { effort: "low", format: betaZodOutputFormat(SchemaDictee) },
      system: ConsigneSysteme,
      messages: [{ role: "user", content: messageUtilisateur(entree) }],
    });

    if (reponse.stop_reason !== "end_turn" || !reponse.parsed_output) {
      console.error("dictée non lue", reponse.stop_reason);
      return erreur("La dictée n'a pas pu être comprise. Parlez à nouveau ou remplissez à la main.", 502);
    }
    return Response.json({ resultat: reponse.parsed_output });
  } catch (e) {
    if (e instanceof Anthropic.RateLimitError) return erreur("Service de dictée occupé. Réessayez dans une minute.", 503);
    if (e instanceof Anthropic.AuthenticationError) {
      console.error("clé Claude refusée");
      return erreur("La dictée n'est pas disponible pour le moment.", 503);
    }
    if (e instanceof Anthropic.APIConnectionError) return erreur("Le serveur de dictée ne répond pas. Réessayez.", 503);
    if (e instanceof Anthropic.APIError) {
      console.error("erreur Claude", e.status, e.message);
      return erreur("La dictée n'a pas pu être lue. Réessayez.", 502);
    }
    console.error("erreur dictée", e);
    return erreur("La dictée n'a pas pu être comprise. Parlez à nouveau ou remplissez à la main.", 502);
  }
}
