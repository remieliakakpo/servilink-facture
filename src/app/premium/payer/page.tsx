"use client";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { CreditCard, Globe, Info, Smartphone } from "lucide-react";
import { Entete } from "@/components/ui";
import { Garde } from "@/components/garde";
import { useDonnees } from "@/lib/store";
import { NUMEROS, PRIX, codeReference } from "@/lib/premium";
import { fcfa, formatTel } from "@/lib/calcul";

export default function Payer() {
  return <Garde><Suspense><Ecran /></Suspense></Garde>;
}

function Ecran() {
  const formule = useSearchParams().get("formule") === "annuel" ? "annuel" : "mensuel";
  const { atelier } = useDonnees();
  const ref = codeReference(atelier!.telephone);
  const prix = PRIX[formule];

  return (
    <>
      <Entete titre="Payer mon abonnement" />
      <main className="page sans-nav">
        <div className="carte ciel txt-centre"><span className="petit">Premium {formule}</span><div className="gros-montant bleu">{fcfa(prix)} F CFA</div><span className="petit">Votre code : <b style={{ color: "var(--texte)" }}>{ref}</b></span></div>

        <div className="carte" style={{ display: "flex", gap: 12 }}>
          <span className="pastille orange"><Smartphone size={22} /></span>
          <div>
            <b>Mobile Money</b>
            <p className="petit" style={{ margin: "4px 0 0" }}>Envoyez {fcfa(prix)} F au <b>{formatTel(NUMEROS[0].numero)}</b> ({NUMEROS[0].operateur}) ou au <b>{formatTel(NUMEROS[1].numero)}</b> ({NUMEROS[1].operateur}) en mettant le code <b>{ref}</b> dans le motif.</p>
          </div>
        </div>
        <div className="carte" style={{ display: "flex", gap: 12 }}>
          <span className="pastille verte"><Globe size={22} /></span>
          <div>
            <b>Taptap Send (depuis l&apos;étranger)</b>
            <p className="petit" style={{ margin: "4px 0 0" }}>Envoyez vers le <b>+228 {formatTel(NUMEROS[0].numero)}</b> ou le <b>+228 {formatTel(NUMEROS[1].numero)}</b>, avec le code <b>{ref}</b>.</p>
          </div>
        </div>
        <div className="carte" style={{ display: "flex", gap: 12, opacity: 0.6 }}>
          <span className="pastille"><CreditCard size={22} /></span>
          <div><b>Carte Visa ou prépayée</b><p className="petit" style={{ margin: "4px 0 0" }}>Bientôt disponible.</p></div>
        </div>
        <p className="petit"><Info size={14} style={{ verticalAlign: -2 }} /> Une fois le paiement effectué, votre abonnement sera activé.</p>
        <Link href={`/premium/confirmer?formule=${formule}`} className="btn btn-principal mt-auto">J&apos;ai payé</Link>
      </main>
    </>
  );
}
