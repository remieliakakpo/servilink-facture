import type { Atelier, Document } from "@/lib/types";
import { fcfa, montantLigne, totaux } from "@/lib/calcul";
import { TITRES, avecMention, infosDocument, lignesConditions, lignesEnTete, phraseLettres } from "@/lib/rendu";
import { estPremium } from "@/lib/store";
import { SITE_COURT, SITE_URL } from "@/lib/site";

/** Le document tel qu'il sortira en PDF, en petit. */
export function Feuille({ d, a }: { d: Document; a: Atelier }) {
  const t = totaux(d);
  return (
    <article className="feuille" aria-label={`${TITRES[d.type]} ${d.numero}`}>
      <div className="tete">
        <div style={{ display: "flex", gap: 10, minWidth: 0 }}>
          {a.logo && estPremium(a) && <img src={a.logo} alt="" style={{ width: 46, height: 46, objectFit: "contain" }} />}
          <div style={{ minWidth: 0 }}>
            <div className="atelier-nom">{a.nom}</div>
            {lignesEnTete(a).map((l) => <div key={l}>{l}</div>)}
          </div>
        </div>
      </div>
      <div className="bandeau-doc">{TITRES[d.type]} N° {d.numero || "—"}</div>
      {infosDocument(d).map((l) => <div key={l}>{l}</div>)}
      {d.type === "recu" && (
        <p style={{ fontSize: 13, margin: "8px 0" }}>Reçu de <b>{d.client.nom || "notre client"}</b> la somme de <b>{fcfa(t.paye)} F CFA</b>{d.objet ? ` pour : ${d.objet}` : ""}.</p>
      )}
      <table>
        <thead><tr><th>Désignation</th><th className="num">Qté</th><th className="num">P.U.</th><th className="num">Montant</th></tr></thead>
        <tbody>
          {d.lignes.map((l) => (
            <tr key={l.id}><td>{l.designation}</td><td className="num">{fcfa(l.quantite)} {l.unite}</td><td className="num">{fcfa(l.prixUnitaire)} F</td><td className="num">{fcfa(montantLigne(l))} F</td></tr>
          ))}
        </tbody>
      </table>
      <div className="totaux">
        <div><span>Sous-total :</span><span>{fcfa(t.sousTotal)} F</span></div>
        {t.remise > 0 && <div><span>Remise :</span><span>− {fcfa(t.remise)} F</span></div>}
        {t.tva > 0 && <div><span>TVA 18 % :</span><span>{fcfa(t.tva)} F</span></div>}
        <div className="total"><span>{d.tva ? "Total TTC :" : "Total :"}</span><span>{fcfa(t.total)} F CFA</span></div>
      </div>
      {lignesConditions(d).map((l) => <div key={l} style={{ marginTop: 4 }}>{l}</div>)}
      <p className="lettres">{phraseLettres(d)}</p>
      {a.conditions && <p style={{ fontSize: 10.5 }}>{a.conditions}</p>}
      {d.type === "recu" && <span className="tampon-paye">PAYÉ</span>}
      <div className="signatures">
        <div>{d.type === "devis" && <>Signature du client<br />(Bon pour accord)</>}</div>
        <div style={{ textAlign: "right" }}>
          Signature et cachet
          <div style={{ display: "flex", gap: 6, justifyContent: "flex-end", alignItems: "center", minHeight: 40 }}>
            {a.signature && <img src={a.signature} alt="Signature" />}
            {a.cachet && <img src={a.cachet} alt="Cachet" style={{ maxHeight: 58 }} />}
          </div>
        </div>
      </div>
      {avecMention(a) && <div className="pied"><a href={SITE_URL} target="_blank" rel="noopener">Fait avec <b>Servi<span>Link</span></b><br /><small>{SITE_COURT}</small></a></div>}
    </article>
  );
}
