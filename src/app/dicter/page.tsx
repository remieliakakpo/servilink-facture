"use client";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";
import { Mic, Square, X, Keyboard, CircleCheck, TriangleAlert } from "lucide-react";
import { Garde } from "@/components/garde";
import { Guide } from "@/components/guide";
import { jetonSession } from "@/lib/supabase";
import { compterDictee, dicteesRestantes, donnees, ecrireBrouillon, lireBrouillon, nouveauDocument } from "@/lib/store";
import { demarrerEnregistrement, demarrerReco, recoDisponible, type SessionDictee } from "@/lib/dictee";
import { appliquerDictee, versDictee } from "@/lib/conversion";
import type { ResultatDictee } from "@/lib/extraction";

export default function Dicter() {
  return <Garde><Suspense><Ecran /></Suspense></Garde>;
}

type Phase = "pret" | "ecoute" | "lecture" | "erreur" | "ecrire";

function Ecran() {
  const router = useRouter();
  const complement = useSearchParams().get("complement") === "1";
  const [phase, setPhase] = useState<Phase>("pret");
  const [texte, setTexte] = useState("");
  const [provisoire, setProvisoire] = useState("");
  const [secondes, setSecondes] = useState(0);
  const [niveaux, setNiveaux] = useState<number[]>(() => Array(24).fill(0.15));
  const [message, setMessage] = useState("");
  const session = useRef<SessionDictee | null>(null);

  useEffect(() => {
    if (!complement && dicteesRestantes() <= 0) router.replace("/premium?raison=dictees");
  }, [complement, router]);

  useEffect(() => {
    if (phase !== "ecoute") return;
    const t = setInterval(() => setSecondes((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, [phase]);

  useEffect(() => () => session.current?.annuler(), []);

  const rappels = {
    surTexte: (d: string, p: string) => { setTexte(d); setProvisoire(p); },
    surNiveau: (n: number) => setNiveaux((v) => [...v.slice(1), Math.max(0.12, n)]),
    surErreur: (m: string) => { setMessage(m); setPhase("erreur"); },
  };

  async function demarrer() {
    setMessage("");
    setTexte("");
    setProvisoire("");
    setSecondes(0);
    try {
      session.current = recoDisponible() ? await demarrerReco(rappels) : await demarrerEnregistrement(rappels);
      setPhase("ecoute");
    } catch {
      setMessage("Le micro n'est pas accessible. Autorisez-le dans les réglages du navigateur, ou écrivez votre devis.");
      setPhase("erreur");
    }
  }

  async function terminer() {
    const s = session.current;
    session.current = null;
    setPhase("lecture");
    let final = texte;
    try {
      if (s) final = (await s.arreter()) || `${texte} ${provisoire}`.trim();
    } catch (e) {
      setMessage((e as Error).message);
      setPhase("erreur");
      return;
    }
    await lire(final);
  }

  async function lire(final: string) {
    if (final.trim().length < 3) {
      setMessage("Je n'ai rien entendu. Rapprochez le téléphone et parlez à nouveau.");
      setPhase("erreur");
      return;
    }
    setTexte(final);
    setPhase("lecture");
    const d = donnees();
    const precedent = complement ? lireBrouillon() : null;
    try {
      const jeton = await jetonSession();
      const rep = await fetch("/api/extraire", {
        method: "POST",
        headers: { "Content-Type": "application/json", ...(jeton ? { Authorization: `Bearer ${jeton}` } : {}) },
        body: JSON.stringify({
          texte: final,
          metier: d.atelier?.metier,
          catalogue: d.catalogue.map(({ designation, unite, prix }) => ({ designation, unite, prix })),
          brouillon: precedent ? versDictee(precedent.doc) : undefined,
          complement,
        }),
      });
      const j = await rep.json();
      if (rep.status === 402 && j.quota) return router.replace("/premium?raison=dictees");
      if (!rep.ok) throw new Error(j.erreur || "La dictée n'a pas pu être comprise.");
      const r = j.resultat as ResultatDictee;
      const base = precedent?.doc ?? nouveauDocument();
      const doc = appliquerDictee(base, r);
      ecrireBrouillon({ doc, texte: precedent ? `${precedent.texte ?? ""}\n${final}`.trim() : final, questions: r.questions });
      if (!complement) compterDictee();
      router.replace("/verifier");
    } catch (e) {
      setMessage(navigator.onLine ? (e as Error).message : "Pas de réseau : la dictée a besoin d'internet. Votre texte est gardé, réessayez dès que le réseau revient.");
      setPhase("erreur");
    }
  }

  function annuler() {
    session.current?.annuler();
    router.back();
  }

  const mm = String(Math.floor(secondes / 60)).padStart(2, "0");
  const ss = String(secondes % 60).padStart(2, "0");

  if (phase === "ecrire") {
    return (
      <main className="ecran-bleu">
        <h1>Écrire mon devis</h1>
        <p style={{ margin: 0, opacity: 0.85 }}>Écrivez comme vous parleriez.</p>
        <textarea className="textarea" style={{ minHeight: 200, color: "var(--texte)" }} autoFocus value={texte} onChange={(e) => setTexte(e.target.value)}
          placeholder="Ex. : Pour M. Amegnran, peinture extérieure 1 350 m² à 2 500, main-d'œuvre 300 000, transport 15 000, avance 60 %, délai un mois." />
        <button className="btn btn-action" onClick={() => lire(texte)} disabled={texte.trim().length < 3}>Créer le devis</button>
        <button className="btn btn-secondaire" style={{ background: "transparent", color: "#fff", borderColor: "#fff" }} onClick={() => setPhase("pret")}>Revenir au micro</button>
      </main>
    );
  }

  return (
    <main className="ecran-bleu">
      {phase === "pret" && !complement && (
        <Guide id="dicter" etapes={[
          { cible: "micro", titre: "Touchez le micro et parlez", texte: "Dites le nom du client, les travaux, les quantités et les prix. Le texte s'affiche pendant que vous parlez. Touchez « Terminer » quand vous avez fini." },
          { cible: "ecrire", titre: "Vous préférez écrire ?", texte: "Écrivez votre devis comme vous le diriez : ServiLink le range de la même façon." },
        ]} />
      )}
      <div>
        <h1>{phase === "ecoute" ? "Enregistrement en cours" : phase === "lecture" ? "Je prépare votre devis…" : complement ? "Complétez votre devis" : "Dictez votre devis"}</h1>
        <p style={{ margin: "4px 0 0", opacity: 0.85 }}>{phase === "lecture" ? "Quelques secondes" : "Parlez naturellement"}</p>
      </div>

      {phase === "erreur" ? (
        <div className="rond-alerte" style={{ color: "var(--orange)" }}><TriangleAlert size={72} /></div>
      ) : (
        <>
          <div className="minuteur" aria-live="off">{mm}:{ss}</div>
          <div className="onde" aria-hidden="true">
            {niveaux.map((n, i) => <span key={i} style={{ height: `${Math.round((phase === "ecoute" ? n : 0.15) * 70)}px` }} />)}
          </div>
        </>
      )}

      {phase === "pret" && (
        <button className="micro-rond" onClick={demarrer} aria-label="Commencer la dictée" data-guide="micro"><Mic size={44} /></button>
      )}
      {phase === "ecoute" && (
        <button className="micro-rond actif" onClick={terminer} aria-label="Terminer la dictée"><Mic size={44} /></button>
      )}

      {phase === "pret" && !complement && (
        <div className="compris">
          <div className="titre"><Mic size={16} color="var(--orange)" /> Dites par exemple</div>
          <p className="provisoire">« Pour M. Amegnran, peinture extérieure, 1 350 mètres carrés à 2 500, main-d'œuvre 300 000, transport 15 000, avance 60 %, délai un mois. »</p>
        </div>
      )}
      {(phase === "ecoute" || phase === "lecture") && (
        <div className="compris" aria-live="polite">
          <div className="titre"><CircleCheck size={16} color="var(--vert)" /> Ce que j&apos;ai compris</div>
          <p>{texte} <span className="provisoire">{provisoire}</span>{!texte && !provisoire && <span className="provisoire">{recoDisponible() ? "Je vous écoute…" : "Votre note est enregistrée, le texte s'affichera à la fin."}</span>}</p>
        </div>
      )}
      {phase === "erreur" && (
        <div className="compris" role="alert"><p>{message}</p></div>
      )}

      <div className="colonne mt-auto" style={{ width: "100%" }}>
        {phase === "ecoute" && <button className="btn btn-rouge" onClick={terminer}><Square size={18} fill="currentColor" /> Terminer</button>}
        {phase === "erreur" && (
          <>
            <button className="btn btn-action" onClick={() => (texte.trim().length >= 3 && message.includes("réseau") ? lire(texte) : demarrer())}>
              <Mic size={20} /> {texte.trim().length >= 3 && message.includes("réseau") ? "Réessayer" : "Parler à nouveau"}
            </button>
            <button className="btn btn-secondaire" onClick={() => router.replace("/nouveau")}>Remplir à la main</button>
          </>
        )}
        {(phase === "pret" || phase === "erreur") && (
          <button className="btn btn-lien" style={{ color: "#fff" }} onClick={() => setPhase("ecrire")} data-guide="ecrire"><Keyboard size={18} /> Écrire au lieu de parler</button>
        )}
        {phase !== "lecture" && (
          <button className="btn btn-secondaire" style={{ background: "transparent", color: "#fff", borderColor: "rgba(255,255,255,0.7)" }} onClick={annuler}><X size={18} /> Annuler</button>
        )}
      </div>
    </main>
  );
}
