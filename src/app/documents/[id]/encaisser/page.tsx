"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Camera, Check } from "lucide-react";
import { Entete, Champ, lireImage, useToast } from "@/components/ui";
import { Garde } from "@/components/garde";
import { Rayons } from "@/components/decor";
import { useDoc } from "@/components/useDoc";
import { enregistrerDocument, uid } from "@/lib/store";
import { aujourdhui, dateFr, fcfa, lireNombre, totaux } from "@/lib/calcul";
import { planPaiement } from "@/lib/conversion";
import { MOYENS, type Moyen } from "@/lib/types";

export default function Encaisser() {
  return <Garde><Ecran /></Garde>;
}

function Ecran() {
  const router = useRouter();
  const { doc } = useDoc();
  const [toast, montrer] = useToast();
  const t = doc ? totaux(doc) : null;
  const prochaine = doc && t ? (() => { let c = 0; for (const e of planPaiement(doc)) { c += e.montant; if (t.paye < c) return Math.min(c - t.paye, t.reste); } return t.reste; })() : 0;
  const [montant, setMontant] = useState(prochaine);
  const [moyen, setMoyen] = useState<Moyen>((doc?.moyenPaiement as Moyen) && MOYENS.includes(doc?.moyenPaiement as Moyen) ? (doc!.moyenPaiement as Moyen) : "Mixx by Yas");
  const [date, setDate] = useState(aujourdhui());
  const [photo, setPhoto] = useState<string>();
  const [fait, setFait] = useState(false);
  if (!doc || !t) return null;

  function enregistrer() {
    if (!doc || !t) return;
    if (montant <= 0) return montrer("Entrez le montant reçu.");
    if (montant > t.reste) return montrer(`Le montant dépasse le reste à payer (${fcfa(t.reste)} F).`);
    try {
      enregistrerDocument({ ...doc, statut: doc.statut === "brouillon" || doc.statut === "envoye" ? "accepte" : doc.statut, paiements: [...doc.paiements, { id: uid(), montant, moyen, date, photo }] });
      setFait(true);
    } catch (e) {
      montrer((e as Error).message);
    }
  }

  if (fait) {
    return (
      <main className="page sans-nav">
        <div className="centre" style={{ flex: 1 }}>
          <div className="rond-ok"><Rayons /><Check size={64} strokeWidth={3} /></div>
          <h2 style={{ color: "var(--vert)" }}>Paiement reçu !</h2>
          <div className="carte" style={{ width: "100%", textAlign: "left" }}>
            <div className="flex-entre"><span className="petit">Montant</span><b>{fcfa(montant)} F CFA</b></div>
            <div className="flex-entre"><span className="petit">Moyen</span><span>{moyen}</span></div>
            <div className="flex-entre"><span className="petit">Date</span><span>{dateFr(date)}</span></div>
          </div>
        </div>
        <button className="btn btn-principal" onClick={() => router.replace(`/documents/${doc.id}/paiement`)}>Voir le plan de paiement</button>
        <button className="btn btn-lien" onClick={() => router.replace(`/documents/${doc.id}`)}>Retour au document</button>
      </main>
    );
  }

  return (
    <>
      <Entete titre="J'ai reçu un paiement" />
      <main className="page sans-nav">
        <p className="petit" style={{ margin: 0 }}>Reste à payer : <b>{fcfa(t.reste)} F</b>. ServiLink enregistre le paiement, l&apos;argent reste entre vous et votre client.</p>
        <Champ label="Montant reçu (F CFA)"><input className="input" inputMode="numeric" style={{ fontSize: 22, fontWeight: 700 }} value={montant ? fcfa(montant) : ""} onChange={(e) => setMontant(lireNombre(e.target.value))} /></Champ>
        <div>
          <p className="etiquette" style={{ margin: "0 0 8px" }}>Moyen</p>
          <div className="puces">{MOYENS.map((m) => <button key={m} className="puce" style={moyen === m ? { borderColor: "var(--bleu)", background: "var(--bleu-ciel)", color: "var(--bleu)", fontWeight: 600 } : undefined} aria-pressed={moyen === m} onClick={() => setMoyen(m)}>{m}</button>)}</div>
        </div>
        <Champ label="Date"><input className="input" type="date" value={date} onChange={(e) => setDate(e.target.value)} /></Champ>
        <label className="zone-image" style={{ cursor: "pointer" }}>
          {photo ? <img src={photo} alt="Preuve du paiement" /> : <span><Camera size={28} /><br />Photo du SMS de confirmation (facultatif)</span>}
          <input type="file" accept="image/*" className="sr" onChange={async (e) => { const f = e.target.files?.[0]; if (f) setPhoto(await lireImage(f, 700, 0.7)); }} />
        </label>
        <button className="btn btn-principal mt-auto" onClick={enregistrer}>Enregistrer</button>
      </main>
      {toast}
    </>
  );
}
