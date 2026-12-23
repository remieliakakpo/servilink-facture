"use client";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { Camera, Smartphone } from "lucide-react";
import { Entete, lireImage, useToast } from "@/components/ui";
import { Garde } from "@/components/garde";
import { modifierAtelier, useDonnees } from "@/lib/store";
import { codeReference } from "@/lib/premium";
import { ajouterJours, aujourdhui } from "@/lib/calcul";

export default function Confirmer() {
  return <Garde><Suspense><Ecran /></Suspense></Garde>;
}

// Code de test pour essayer Premium avant le branchement de la vérification (variable NEXT_PUBLIC_CODE_TEST).
const CODE_TEST = process.env.NEXT_PUBLIC_CODE_TEST;

function Ecran() {
  const router = useRouter();
  const formule = useSearchParams().get("formule") === "annuel" ? "annuel" : "mensuel";
  const { atelier } = useDonnees();
  const [transaction, setTransaction] = useState(atelier?.premiumDemande?.transaction ?? "");
  const [photo, setPhoto] = useState(false);
  const [toast, montrer] = useToast();

  function valider() {
    const t = transaction.trim();
    if (!t && !photo) return montrer("Saisissez l'identifiant ou joignez la photo du SMS.");
    if (CODE_TEST && t === CODE_TEST) {
      modifierAtelier({ premiumJusquau: ajouterJours(aujourdhui(), formule === "annuel" ? 365 : 30) + "T23:59:59", premiumDemande: undefined });
      return router.replace("/premium");
    }
    modifierAtelier({ premiumDemande: { reference: codeReference(atelier!.telephone), transaction: t || "photo jointe", formule, le: new Date().toISOString(), statut: "en_verification" } });
    router.replace("/premium");
  }

  return (
    <>
      <Entete titre="Confirmation" />
      <main className="page sans-nav">
        <div className="centre"><Smartphone size={72} color="var(--bleu)" /><h2 style={{ fontSize: 19 }}>Saisissez l&apos;identifiant de votre transaction</h2><p className="petit">Il est dans le SMS reçu après le transfert.</p></div>
        <input className="input" style={{ textAlign: "center", fontSize: 18 }} placeholder="Ex. 12345678" value={transaction} onChange={(e) => setTransaction(e.target.value)} aria-label="Identifiant de transaction" />
        <label className="btn btn-lien" style={{ cursor: "pointer" }}>
          <Camera size={18} /> {photo ? "Photo jointe" : "ou joignez une photo"}
          <input type="file" accept="image/*" className="sr" onChange={async (e) => { const f = e.target.files?.[0]; if (f) { await lireImage(f, 600, 0.6); setPhoto(true); } }} />
        </label>
        <button className="btn btn-principal mt-auto" onClick={valider}>Valider</button>
      </main>
      {toast}
    </>
  );
}
