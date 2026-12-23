"use client";
import { useState } from "react";
import { MessageCircle } from "lucide-react";
import { Entete } from "@/components/ui";
import { Garde } from "@/components/garde";
import { useDoc } from "@/components/useDoc";
import { lienWhatsApp, messageRelance } from "@/lib/partage";
import { planPaiement } from "@/lib/conversion";
import { totaux, aujourdhui, formatTel } from "@/lib/calcul";

export default function Relancer() {
  return <Garde><Ecran /></Garde>;
}

function Ecran() {
  const { doc, atelier } = useDoc();
  const prochaine = (() => {
    if (!doc) return null;
    const t = totaux(doc);
    let c = 0;
    for (const e of planPaiement(doc)) { c += e.montant; if (t.paye < c) return { montant: Math.min(c - t.paye, t.reste), date: e.date }; }
    return { montant: t.reste, date: aujourdhui() };
  })();
  const [texte, setTexte] = useState(doc && prochaine ? messageRelance(doc, atelier, prochaine.montant, prochaine.date) : "");
  if (!doc) return null;

  return (
    <>
      <Entete titre="Relancer sur WhatsApp" />
      <main className="page sans-nav">
        <p className="etiquette" style={{ margin: 0 }}>Message à envoyer{doc.client.telephone ? ` au ${formatTel(doc.client.telephone)}` : ""} :</p>
        <textarea className="textarea" style={{ minHeight: 180 }} value={texte} onChange={(e) => setTexte(e.target.value)} aria-label="Message de relance" />
        <p className="aide">Vous pouvez modifier le message avant de l&apos;envoyer.</p>
        <a className="btn btn-wa mt-auto" href={lienWhatsApp(doc.client.telephone, texte)} target="_blank" rel="noopener noreferrer"><MessageCircle size={20} /> Envoyer sur WhatsApp</a>
      </main>
    </>
  );
}
