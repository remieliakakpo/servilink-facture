"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { CircleCheck, Hourglass } from "lucide-react";
import { Couronne } from "@/components/decor";
import { Entete } from "@/components/ui";
import { Garde } from "@/components/garde";
import { estPremium, useDonnees } from "@/lib/store";
import { AVANTAGES, PRIX } from "@/lib/premium";
import { dateFr, fcfa } from "@/lib/calcul";

export default function Premium() {
  return <Garde><Suspense><Ecran /></Suspense></Garde>;
}

const RAISONS: Record<string, string> = {
  dictees: "Vous avez utilisé vos 10 dictées gratuites du mois. Vous pouvez toujours remplir vos devis à la main.",
  excel: "L'export Excel fait partie de Premium.",
};

function Ecran() {
  const router = useRouter();
  const raison = useSearchParams().get("raison");
  const { atelier } = useDonnees();
  const a = atelier!;
  const [formule, setFormule] = useState<"mensuel" | "annuel">("mensuel");

  if (estPremium(a)) {
    return (
      <>
        <Entete titre="Mon abonnement" />
        <main className="page sans-nav">
          <div className="carte-premium">
            <Couronne taille={70} />
            <h2>Premium <span className="or">activé</span> !</h2>
            <p>Votre abonnement est valable jusqu&apos;au {dateFr(a.premiumJusquau!)}.</p>
          </div>
          <Link href="/" className="btn btn-principal">Super !</Link>
        </main>
      </>
    );
  }

  if (a.premiumDemande?.statut === "en_verification") {
    return (
      <>
        <Entete titre="Mon abonnement" />
        <main className="page sans-nav">
          <div className="centre" style={{ flex: 1 }}>
            <div className="vide" style={{ padding: 0 }}><div className="illu"><Hourglass size={52} /></div></div>
            <h2>Nous vérifions votre paiement</h2>
            <p>Cela prend en général moins d&apos;une heure. Premium s&apos;activera tout seul.</p>
            <p className="petit">Référence {a.premiumDemande.reference} · transaction {a.premiumDemande.transaction}</p>
          </div>
          <Link href="/premium/confirmer" className="btn btn-secondaire">Corriger l&apos;identifiant</Link>
          <Link href="/" className="btn btn-lien">Retour à l&apos;accueil</Link>
        </main>
      </>
    );
  }

  return (
    <>
      <Entete titre="Abonnement Premium" />
      <main className="page sans-nav">
        {raison && RAISONS[raison] && <div className="carte orange petit" style={{ color: "#8a3d00" }}>{RAISONS[raison]}</div>}
        {a.premiumDemande?.statut === "refuse" && <div className="carte orange petit" style={{ color: "#8a3d00" }}>{a.premiumDemande.motif || "Identifiant introuvable"}. Vérifiez-le ou contactez-nous sur WhatsApp.</div>}
        <div className="carte-premium">
          <Couronne taille={64} />
          <h2>ServiLink <em>Premium</em></h2>
          <p style={{ margin: "4px 0 0" }}>Boostez votre activité</p>
          <ul>{AVANTAGES.map((x) => <li key={x}><CircleCheck size={20} color="#fff" fill="#22b35e" /> {x}</li>)}</ul>
          <div className="formules">
            <button className={`formule${formule === "mensuel" ? " choisie" : ""}`} onClick={() => setFormule("mensuel")} aria-pressed={formule === "mensuel"}>Mensuel<b>{fcfa(PRIX.mensuel)} F</b><small>par mois</small></button>
            <button className={`formule${formule === "annuel" ? " choisie" : ""}`} onClick={() => setFormule("annuel")} aria-pressed={formule === "annuel"}>Annuel<b>{fcfa(PRIX.annuel)} F</b><small>2 mois offerts</small></button>
          </div>
          <button className="btn btn-action" onClick={() => router.push(`/premium/payer?formule=${formule}`)}>Choisir cette offre</button>
        </div>
      </main>
    </>
  );
}
