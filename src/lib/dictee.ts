"use client";
// Micro : reconnaissance vocale du téléphone (Chrome Android, Safari) en direct,
// sinon enregistrement d'une note vocale envoyée au serveur pour transcription.

/* eslint-disable @typescript-eslint/no-explicit-any */
type Reco = any;

export function recoDisponible(): boolean {
  if (typeof window === "undefined") return false;
  return !!((window as any).SpeechRecognition || (window as any).webkitSpeechRecognition);
}

export interface SessionDictee {
  arreter: () => Promise<string>;
  annuler: () => void;
}

export interface Rappels {
  surTexte: (definitif: string, provisoire: string) => void;
  surNiveau: (niveau: number) => void; // 0..1 pour l'onde
  surErreur: (message: string) => void;
}

export async function demarrerReco(r: Rappels): Promise<SessionDictee> {
  const C = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
  const reco: Reco = new C();
  reco.lang = "fr-FR";
  reco.continuous = true;
  reco.interimResults = true;
  let definitif = "";
  let actif = true;
  let finir: ((t: string) => void) | null = null;

  reco.onresult = (e: any) => {
    let provisoire = "";
    for (let i = e.resultIndex; i < e.results.length; i++) {
      const res = e.results[i];
      if (res.isFinal) definitif = `${definitif} ${res[0].transcript}`.trim();
      else provisoire += res[0].transcript;
    }
    r.surTexte(definitif, provisoire);
    r.surNiveau(0.4 + Math.random() * 0.6);
  };
  reco.onerror = (e: any) => {
    if (e.error === "not-allowed" || e.error === "service-not-allowed") {
      actif = false;
      r.surErreur("Autorisez le micro pour dicter, ou écrivez votre devis.");
    } else if (e.error === "network") {
      actif = false;
      r.surErreur("La dictée a besoin du réseau. Écrivez votre devis ou réessayez plus tard.");
    }
  };
  // Android coupe la reconnaissance après un silence : on relance tant que le pro n'a pas fini.
  reco.onend = () => {
    if (actif) {
      try { reco.start(); } catch { /* déjà relancé */ }
    } else if (finir) {
      finir(definitif);
    }
  };
  reco.start();

  return {
    arreter: () =>
      new Promise<string>((ok) => {
        actif = false;
        finir = ok;
        try { reco.stop(); } catch { ok(definitif); }
        setTimeout(() => ok(definitif), 1500);
      }),
    annuler: () => {
      actif = false;
      try { reco.abort(); } catch { /* rien */ }
    },
  };
}

export async function demarrerEnregistrement(r: Rappels): Promise<SessionDictee> {
  const flux = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
  const type = ["audio/webm;codecs=opus", "audio/mp4", "audio/ogg;codecs=opus"].find((t) => MediaRecorder.isTypeSupported(t)) ?? "";
  const rec = new MediaRecorder(flux, type ? { mimeType: type } : undefined);
  const morceaux: Blob[] = [];
  rec.ondataavailable = (e) => e.data.size && morceaux.push(e.data);

  const ctx = new AudioContext();
  const source = ctx.createMediaStreamSource(flux);
  const analyse = ctx.createAnalyser();
  analyse.fftSize = 256;
  source.connect(analyse);
  const tampon = new Uint8Array(analyse.frequencyBinCount);
  let boucle = 0;
  const mesurer = () => {
    analyse.getByteTimeDomainData(tampon);
    let max = 0;
    for (const v of tampon) max = Math.max(max, Math.abs(v - 128));
    r.surNiveau(Math.min(1, max / 60));
    boucle = requestAnimationFrame(mesurer);
  };
  mesurer();
  rec.start(1000);

  const fermer = () => {
    cancelAnimationFrame(boucle);
    flux.getTracks().forEach((t) => t.stop());
    ctx.close().catch(() => {});
  };

  return {
    arreter: () =>
      new Promise<string>((ok, ko) => {
        rec.onstop = async () => {
          fermer();
          const audio = new Blob(morceaux, { type: rec.mimeType || "audio/webm" });
          const f = new FormData();
          f.append("audio", audio);
          try {
            const rep = await fetch("/api/transcrire", { method: "POST", body: f });
            const j = await rep.json();
            if (!rep.ok) return ko(new Error(j.erreur === "indisponible" ? "La dictée n'est pas disponible sur ce téléphone. Écrivez votre devis." : j.erreur));
            ok(j.texte as string);
          } catch {
            ko(new Error("Pas de réseau. Votre note n'a pas pu être envoyée."));
          }
        };
        rec.stop();
      }),
    annuler: () => {
      rec.onstop = null;
      try { rec.stop(); } catch { /* rien */ }
      fermer();
    },
  };
}
