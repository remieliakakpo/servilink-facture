"use client";
import { useCallback, useEffect, useLayoutEffect, useState } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";

export interface EtapeGuide {
  cible?: string; // valeur de data-guide de l'élément à montrer ; vide = bulle au centre
  titre: string;
  texte: string;
}

const CLE = "servilink-guide-vu";

function dejaVu(id: string): boolean {
  try { return (JSON.parse(localStorage.getItem(CLE) || "[]") as string[]).includes(id); } catch { return false; }
}
function marquerVu(id: string) {
  try {
    const vus = new Set(JSON.parse(localStorage.getItem(CLE) || "[]") as string[]);
    vus.add(id);
    localStorage.setItem(CLE, JSON.stringify([...vus]));
  } catch { /* rien */ }
}
/** Pour « Revoir le guide » dans l'aide. */
export function reinitialiserGuide() {
  try { localStorage.removeItem(CLE); } catch { /* rien */ }
}

/**
 * Guide de première utilisation : met en lumière les vrais boutons de l'écran, un par un,
 * avec Retour / Continuer / Passer. Ne s'affiche qu'une fois par écran.
 */
export function Guide({ id, etapes, delai = 500, onFin }: { id: string; etapes: EtapeGuide[]; delai?: number; onFin?: () => void }) {
  const [actif, setActif] = useState(false);
  const [liste, setListe] = useState<EtapeGuide[]>([]);
  const [i, setI] = useState(0);
  const [rect, setRect] = useState<DOMRect | null>(null);

  useEffect(() => {
    if (dejaVu(id)) return;
    const t = setTimeout(() => {
      // On ne garde que les étapes dont le bouton est bien à l'écran.
      setListe(etapes.filter((e) => !e.cible || document.querySelector(`[data-guide="${e.cible}"]`)));
      setActif(true);
    }, delai);
    return () => clearTimeout(t);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, delai]);

  const etape = liste[i];

  const mesurer = useCallback(() => {
    if (!etape?.cible) return setRect(null);
    const el = document.querySelector<HTMLElement>(`[data-guide="${etape.cible}"]`);
    setRect(el ? el.getBoundingClientRect() : null);
  }, [etape]);

  useLayoutEffect(() => {
    if (!actif || !etape) return;
    const el = etape.cible ? document.querySelector<HTMLElement>(`[data-guide="${etape.cible}"]`) : null;
    if (el) {
      const r = el.getBoundingClientRect();
      if (r.top < 70 || r.bottom > window.innerHeight - 220) el.scrollIntoView({ block: "center", behavior: "smooth" });
    }
    mesurer();
    const t = setTimeout(mesurer, 400);
    window.addEventListener("resize", mesurer);
    window.addEventListener("scroll", mesurer, true);
    return () => { clearTimeout(t); window.removeEventListener("resize", mesurer); window.removeEventListener("scroll", mesurer, true); };
  }, [actif, etape, mesurer]);

  if (!actif || !etape) return null;

  const fermer = () => { marquerVu(id); setActif(false); onFin?.(); };
  const dernier = i === liste.length - 1;
  const marge = 6;
  const hauteurBulle = 190;
  // Bulle sous l'élément s'il est en haut de l'écran, sinon au-dessus.
  const enDessous = rect ? rect.top + rect.height / 2 < window.innerHeight / 2 : false;
  const top = !rect ? Math.max(80, window.innerHeight / 2 - hauteurBulle / 2)
    : enDessous ? Math.min(rect.bottom + 16, window.innerHeight - hauteurBulle - 10) : Math.max(10, rect.top - hauteurBulle - 16);

  return (
    <div className="guide-voile" role="dialog" aria-modal="true" aria-labelledby="guide-titre">
      {rect ? (
        <div className="guide-trou" style={{ top: rect.top - marge, left: rect.left - marge, width: rect.width + marge * 2, height: rect.height + marge * 2 }} />
      ) : <div className="guide-fond" />}
      <div className="guide-bulle" style={{ top }}>
        <button className="passer" onClick={fermer}>Passer</button>
        <h3 id="guide-titre">{etape.titre}</h3>
        <p>{etape.texte}</p>
        <div className="bas">
          <span className="compte">{liste.length > 1 ? `${i + 1} / ${liste.length}` : ""}</span>
          {i > 0 && <button className="btn btn-secondaire" onClick={() => setI(i - 1)}><ArrowLeft size={16} /> Retour</button>}
          <button className="btn btn-action" autoFocus onClick={() => (dernier ? fermer() : setI(i + 1))}>
            {dernier ? "C'est compris" : "Continuer"} {!dernier && <ArrowRight size={16} />}
          </button>
        </div>
      </div>
    </div>
  );
}
