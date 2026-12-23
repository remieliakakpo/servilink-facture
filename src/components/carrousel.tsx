"use client";
import { useEffect, useRef, useState } from "react";

const IMAGES = [
  { src: "/artisan-dicte-1.webp", alt: "Un artisan dicte son devis à son téléphone sur un chantier" },
  { src: "/artisan-dicte-2.webp", alt: "Une artisane dicte son devis à son téléphone sur un chantier" },
];

/** Photos de l'accueil : défilent toutes les 5 secondes, se glissent au doigt. */
export function Carrousel({ hauteur = 230, delai = 5000 }: { hauteur?: number; delai?: number }) {
  const piste = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  const [pause, setPause] = useState(false);

  useEffect(() => {
    if (pause || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setTimeout(() => {
      const p = piste.current;
      if (!p) return;
      const suivant = (index + 1) % IMAGES.length;
      p.scrollTo({ left: suivant * p.clientWidth, behavior: "smooth" });
    }, delai);
    return () => clearTimeout(t);
  }, [index, pause, delai]);

  const surDefilement = () => {
    const p = piste.current;
    if (p) setIndex(Math.round(p.scrollLeft / p.clientWidth));
  };

  return (
    <div className="hero carrousel" onPointerDown={() => setPause(true)} onPointerUp={() => setTimeout(() => setPause(false), 3000)} aria-roledescription="carrousel">
      <div className="piste" ref={piste} onScroll={surDefilement}>
        {IMAGES.map((im, i) => (
          <img key={im.src} src={im.src} alt={im.alt} style={{ height: hauteur }} loading={i === 0 ? "eager" : "lazy"} aria-hidden={i !== index} />
        ))}
      </div>
      <div className="points" role="tablist" aria-label="Choisir une photo">
        {IMAGES.map((im, i) => (
          <button key={im.src} role="tab" aria-selected={i === index} aria-label={`Photo ${i + 1}`} className={i === index ? "actif" : ""}
            onClick={() => piste.current?.scrollTo({ left: i * piste.current.clientWidth, behavior: "smooth" })} />
        ))}
      </div>
    </div>
  );
}
