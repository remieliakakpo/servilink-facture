"use client";
import { useEffect, useRef, useState } from "react";

/** Zone où le pro signe au doigt. Renvoie une image PNG transparente. */
export function ZoneSignature({ onValider, onAnnuler }: { onValider: (png: string) => void; onAnnuler: () => void }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [vide, setVide] = useState(true);
  const dessine = useRef(false);

  useEffect(() => {
    const c = ref.current!;
    const r = c.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    c.width = r.width * dpr;
    c.height = r.height * dpr;
    const ctx = c.getContext("2d")!;
    ctx.scale(dpr, dpr);
    ctx.lineWidth = 2.6;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.strokeStyle = "#1a3f94";
  }, []);

  const point = (e: React.PointerEvent) => {
    const r = ref.current!.getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top] as const;
  };

  return (
    <div className="colonne">
      <canvas ref={ref} className="zone-signature" aria-label="Zone de signature"
        onPointerDown={(e) => { dessine.current = true; ref.current!.setPointerCapture(e.pointerId); const ctx = ref.current!.getContext("2d")!; const [x, y] = point(e); ctx.beginPath(); ctx.moveTo(x, y); }}
        onPointerMove={(e) => { if (!dessine.current) return; const ctx = ref.current!.getContext("2d")!; const [x, y] = point(e); ctx.lineTo(x, y); ctx.stroke(); setVide(false); }}
        onPointerUp={() => { dessine.current = false; }} />
      <p className="aide txt-centre">Signez avec le doigt dans le cadre.</p>
      <div className="rangee">
        <button className="btn btn-secondaire" onClick={() => { const c = ref.current!; c.getContext("2d")!.clearRect(0, 0, c.width, c.height); setVide(true); }}>Effacer</button>
        <button className="btn btn-principal" disabled={vide} onClick={() => onValider(ref.current!.toDataURL("image/png"))}>Valider</button>
      </div>
      <button className="btn btn-lien" onClick={onAnnuler}>Annuler</button>
    </div>
  );
}
