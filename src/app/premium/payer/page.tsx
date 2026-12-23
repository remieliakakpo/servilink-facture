"use client";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { Copy, CreditCard, ExternalLink, Globe, Info, Phone, Smartphone } from "lucide-react";
import { Entete, useToast } from "@/components/ui";
import { Garde } from "@/components/garde";
import { useDonnees } from "@/lib/store";
import { NUMEROS, PRIX, codeReference, codeUssd, LIEN_TAPTAP } from "@/lib/premium";
import { fcfa, formatTel } from "@/lib/calcul";

export default function Payer() {
  return <Garde><Suspense><Ecran /></Suspense></Garde>;
}

function Ecran() {
  const formule = useSearchParams().get("formule") === "annuel" ? "annuel" : "mensuel";
  const { atelier } = useDonnees();
  const ref = codeReference(atelier!.telephone);
  const prix = PRIX[formule];
  const [toast, montrer] = useToast();
  // L'iPhone n'ouvre pas les codes « * # » depuis un lien : on affiche le code à taper.
  const [iphone, setIphone] = useState(false);
  useEffect(() => setIphone(/iPhone|iPad|iPod/.test(navigator.userAgent)), []);

  async function copier(texte: string, quoi: string) {
    try {
      await navigator.clipboard.writeText(texte);
      montrer(`${quoi} copié.`);
    } catch {
      montrer(texte);
    }
  }

  return (
    <>
      <Entete titre="Payer mon abonnement" />
      <main className="page sans-nav">
        <div className="carte ciel txt-centre"><span className="petit">Premium {formule}</span><div className="gros-montant bleu">{fcfa(prix)} F CFA</div><span className="petit">Votre code : <b style={{ color: "var(--texte)" }}>{ref}</b></span></div>

        <h2 className="section-titre" style={{ margin: 0 }}>Mobile Money (Togo)</h2>
        {NUMEROS.map((n) => {
          const ussd = codeUssd(n.operateur, n.numero, prix);
          return (
            <div key={n.numero} className="carte colonne" style={{ gap: 10 }}>
              <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
                <span className="pastille orange"><Smartphone size={22} /></span>
                <div style={{ flex: 1 }}>
                  <b>{n.operateur}</b>
                  <div className="petit">Envoyer <b>{fcfa(prix)} F</b> au <b>{formatTel(n.numero)}</b></div>
                </div>
                <button className="icone-btn" aria-label={`Copier le numéro ${n.operateur}`} onClick={() => void copier(n.numero, "Numéro")}><Copy size={18} /></button>
              </div>
              {iphone ? (
                <p className="petit" style={{ margin: 0 }}>Tapez <b>{ussd.affiche}</b> dans le téléphone, puis suivez le menu.</p>
              ) : (
                <a className="btn btn-action" href={ussd.lien}><Phone size={20} /> Payer avec {n.operateur}</a>
              )}
              <p className="petit" style={{ margin: 0 }}>{ussd.consigne} Si un motif est demandé, mettez <b>{ref}</b>.</p>
            </div>
          );
        })}

        <h2 className="section-titre" style={{ margin: 0 }}>Depuis l&apos;étranger</h2>
        <div className="carte colonne" style={{ gap: 10 }}>
          <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
            <span className="pastille verte"><Globe size={22} /></span>
            <div style={{ flex: 1 }}>
              <b>Taptap Send</b>
              <div className="petit">Pays : Togo · vers le <b>+228 {formatTel(NUMEROS[0].numero)}</b> ({NUMEROS[0].operateur})</div>
            </div>
            <button className="icone-btn" aria-label="Copier le numéro Taptap Send" onClick={() => void copier("+228" + NUMEROS[0].numero, "Numéro")}><Copy size={18} /></button>
          </div>
          <a className="btn btn-secondaire" href={LIEN_TAPTAP} target="_blank" rel="noopener"><ExternalLink size={18} /> Ouvrir Taptap Send</a>
          <p className="petit" style={{ margin: 0 }}>Montant à recevoir : {fcfa(prix)} F CFA. Ajoutez le code <b>{ref}</b> en message si l&apos;appli le permet.</p>
        </div>

        <div className="carte" style={{ display: "flex", gap: 12, opacity: 0.6 }}>
          <span className="pastille"><CreditCard size={22} /></span>
          <div><b>Carte Visa ou prépayée</b><p className="petit" style={{ margin: "4px 0 0" }}>Bientôt disponible.</p></div>
        </div>
        <p className="petit"><Info size={14} style={{ verticalAlign: -2 }} /> Après le transfert, gardez le SMS de confirmation et appuyez sur « J&apos;ai payé ».</p>
        <Link href={`/premium/confirmer?formule=${formule}`} className="btn btn-principal mt-auto">J&apos;ai payé</Link>
      </main>
      {toast}
    </>
  );
}
