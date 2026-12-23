"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Download, FileSpreadsheet, MessageCircle, Pencil, Lock } from "lucide-react";
import { Entete, useToast } from "@/components/ui";
import { Garde } from "@/components/garde";
import { Guide } from "@/components/guide";
import { Feuille } from "@/components/feuille";
import { DU } from "@/components/statut";
import { useDoc } from "@/components/useDoc";
import { enregistrerDocument, estPremium } from "@/lib/store";
import { envoyerSurWhatsApp, telechargerPDF } from "@/lib/partage";
import { exporterExcel } from "@/lib/excel";

export default function Apercu() {
  return <Garde><Ecran /></Garde>;
}

function Ecran() {
  const router = useRouter();
  const { doc, atelier } = useDoc();
  const [occupe, setOccupe] = useState(false);
  const [toast, montrer] = useToast();
  if (!doc) return null;

  async function envoyer() {
    if (!doc) return;
    setOccupe(true);
    try {
      const r = await envoyerSurWhatsApp(doc, atelier);
      if (r !== "annule") {
        if (doc.statut === "brouillon") enregistrerDocument({ ...doc, statut: "envoye" });
        router.push(`/documents/${doc.id}/envoye`);
      }
    } catch {
      montrer("Le PDF n'a pas pu être créé. Réessayez.");
    } finally {
      setOccupe(false);
    }
  }

  return (
    <>
      <Entete titre={`Aperçu ${DU[doc.type]}`} versRetour={`/documents/${doc.id}`} />
      <main className="page sans-nav">
        <Feuille d={doc} a={atelier} />
        <button className="btn btn-wa" onClick={envoyer} disabled={occupe} data-guide="envoyer"><MessageCircle size={22} /> {occupe ? "Préparation…" : "Envoyer sur WhatsApp"}</button>
        <div className="rangee">
          <button className="btn btn-secondaire" onClick={() => telechargerPDF(doc, atelier)}><Download size={18} /> PDF</button>
          <button className="btn btn-secondaire" onClick={() => (estPremium(atelier) ? exporterExcel([doc], `${doc.numero}.xls`) : router.push("/premium?raison=excel"))}>
            {estPremium(atelier) ? <FileSpreadsheet size={18} /> : <Lock size={16} />} Excel
          </button>
        </div>
        <button className="btn btn-lien" onClick={() => router.push(`/nouveau?id=${doc.id}`)}><Pencil size={16} /> Modifier</button>
      </main>
      <Guide id="apercu" etapes={[
        { cible: "envoyer", titre: "Envoyez sur WhatsApp", texte: "Le PDF est prêt. Touchez ici, choisissez WhatsApp puis votre client : il reçoit le document avec un message." },
      ]} />
      {toast}
    </>
  );
}
