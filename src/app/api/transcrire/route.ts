import { autorise, ipDe } from "@/lib/limite";

// Transcription de secours quand le téléphone n'a pas de reconnaissance vocale intégrée.
// Service compatible « audio/transcriptions » (Groq, OpenAI…) configuré par variables d'environnement.

export const runtime = "nodejs";
export const maxDuration = 60;

const TAILLE_MAX = 8 * 1024 * 1024; // ~ 4 minutes de note vocale

export async function POST(req: Request) {
  const url = process.env.TRANSCRIPTION_URL;
  const cle = process.env.TRANSCRIPTION_CLE;
  if (!url || !cle) return Response.json({ erreur: "indisponible" }, { status: 503 });
  if (!autorise(`transcrire:${ipDe(req)}`, 30, 60 * 60 * 1000)) {
    return Response.json({ erreur: "Trop de dictées en peu de temps. Réessayez dans un moment." }, { status: 429 });
  }

  const form = await req.formData().catch(() => null);
  const audio = form?.get("audio");
  if (!(audio instanceof Blob) || audio.size < 1000) return Response.json({ erreur: "Enregistrement vide." }, { status: 400 });
  if (audio.size > TAILLE_MAX) return Response.json({ erreur: "Enregistrement trop long (4 minutes au plus)." }, { status: 413 });

  const envoi = new FormData();
  const ext = audio.type.includes("mp4") ? "m4a" : audio.type.includes("ogg") ? "ogg" : "webm";
  envoi.append("file", audio, `dictee.${ext}`);
  envoi.append("model", process.env.TRANSCRIPTION_MODELE || "whisper-large-v3");
  envoi.append("language", "fr");

  try {
    const r = await fetch(url, { method: "POST", headers: { Authorization: `Bearer ${cle}` }, body: envoi });
    if (!r.ok) {
      console.error("transcription", r.status);
      return Response.json({ erreur: "La note vocale n'a pas pu être transcrite. Réessayez." }, { status: 502 });
    }
    const j = (await r.json()) as { text?: string };
    return Response.json({ texte: (j.text ?? "").trim() });
  } catch {
    return Response.json({ erreur: "Le service de transcription ne répond pas." }, { status: 503 });
  }
}
