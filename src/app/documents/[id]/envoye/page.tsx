"use client";
import Link from "next/link";
import { Check } from "lucide-react";
import { Garde } from "@/components/garde";
import { Rayons } from "@/components/decor";
import { NOMS_TYPE, LE } from "@/components/statut";
import { useDoc } from "@/components/useDoc";

export default function Envoye() {
  return <Garde><Ecran /></Garde>;
}

function Ecran() {
  const { doc } = useDoc();
  if (!doc) return null;
  const nom = NOMS_TYPE[doc.type];
  return (
    <main className="page sans-nav">
      <div className="centre" style={{ flex: 1 }}>
        <div className="rond-ok"><Rayons /><Check size={64} strokeWidth={3} /></div>
        <h2>{nom} envoyé{doc.type === "facture" ? "e" : ""} !</h2>
        <p>{doc.client.nom ? `${doc.client.nom} va recevoir` : "Votre client va recevoir"} le PDF sur WhatsApp.</p>
        <p className="petit">Quand le client est d&apos;accord, marquez-le dans le document pour suivre l&apos;avance et le solde.</p>
      </div>
      <Link href={`/documents/${doc.id}`} className="btn btn-principal">Suivre {LE[doc.type]}</Link>
      <Link href="/" className="btn btn-lien">Retour à l&apos;accueil</Link>
    </main>
  );
}
