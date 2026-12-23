"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check, FileText, Pencil, Wallet, ClipboardList, Trash2, Receipt, Copy } from "lucide-react";
import { Entete, useToast } from "@/components/ui";
import { Garde } from "@/components/garde";
import { Guide } from "@/components/guide";
import { NOMS_TYPE, PuceStatut } from "@/components/statut";
import { useDoc } from "@/components/useDoc";
import { enregistrerDocument, nouveauDocument, supprimerDocument, uid } from "@/lib/store";
import { dateFr, fcfa, totaux, aujourdhui } from "@/lib/calcul";
import type { Document } from "@/lib/types";

export default function Detail() {
  return <Garde><Ecran /></Garde>;
}

function etapesFrise(d: Document, lies: Document[]) {
  const t = totaux(d);
  const aFacture = d.type !== "devis" || lies.some((x) => x.type === "facture");
  const aRecu = lies.some((x) => x.type === "recu") || d.type === "recu";
  return [
    { nom: "Devis", fait: true },
    { nom: "Accepté", fait: d.statut === "accepte" || aFacture || t.paye > 0 },
    { nom: "Facture", fait: aFacture },
    { nom: "Avance", fait: t.paye > 0 },
    { nom: "Solde", fait: t.total > 0 && t.reste <= 0 },
    { nom: "Reçu", fait: aRecu },
  ];
}

function Ecran() {
  const router = useRouter();
  const { doc, atelier, donnees } = useDoc();
  const [toast, montrer] = useToast();
  if (!doc) return <><Entete titre="Document" /><main className="page"><p className="vide">Ce document n&apos;existe plus.</p></main></>;

  const t = totaux(doc);
  const lies = donnees.documents.filter((x) => x.origineId === doc.id || x.id === doc.origineId);
  const frise = etapesFrise(doc, lies);
  const indexEncours = frise.findIndex((e) => !e.fait);
  const facture = lies.find((x) => x.type === "facture");

  function transformerEnFacture() {
    if (!doc) return;
    if (facture) return router.push(`/documents/${facture.id}`);
    enregistrerDocument({ ...doc, statut: "accepte" });
    const f = enregistrerDocument(nouveauDocument({
      ...doc, id: uid(), type: "facture", numero: "", statut: "accepte", date: aujourdhui(), origineId: doc.id,
      paiements: doc.paiements, echeances: doc.echeances, suivi: doc.suivi, creeLe: new Date().toISOString(),
    }));
    router.push(`/documents/${f.id}/apercu`);
  }

  function faireRecu() {
    if (!doc) return;
    const r = enregistrerDocument(nouveauDocument({ ...doc, id: uid(), type: "recu", numero: "", statut: "accepte", date: aujourdhui(), origineId: doc.id, creeLe: new Date().toISOString() }));
    router.push(`/documents/${r.id}/apercu`);
  }

  function dupliquer() {
    if (!doc) return;
    const c = enregistrerDocument(nouveauDocument({ ...doc, id: uid(), numero: "", statut: "brouillon", date: aujourdhui(), paiements: [], echeances: [], suivi: [], origineId: undefined, client: { nom: "", telephone: "" } }));
    router.push(`/nouveau?id=${c.id}`);
  }

  function supprimer() {
    if (!doc || !confirm(`Supprimer ${NOMS_TYPE[doc.type].toLowerCase()} ${doc.numero} ? Cette action est définitive.`)) return;
    supprimerDocument(doc.id);
    router.replace("/documents");
  }

  return (
    <>
      <Entete titre={`${NOMS_TYPE[doc.type]} ${doc.numero}`} />
      <main className="page sans-nav">
        {doc.type !== "recu" && (
          <div className="carte" style={{ padding: "12px 10px" }} data-guide="frise">
            <div className="frise">
              {frise.map((e, i) => (
                <div key={e.nom} className={`etape${e.fait ? " fait" : i === indexEncours ? " encours" : ""}`}>
                  <span className="point">{e.fait && <Check size={14} />}</span>{e.nom}
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="carte txt-centre">
          <div className="gras" style={{ fontSize: 18 }}>{atelier.nom}</div>
          <div className="petit">{doc.objet || atelier.metier}</div>
          <hr className="trait" style={{ margin: "10px 0" }} />
          <div className="flex-entre"><span className="petit">Client</span><b>{doc.client.nom || "—"}</b></div>
          <div className="flex-entre"><span className="petit">Date</span><span>{dateFr(doc.date)}</span></div>
          <div className="flex-entre"><span className="petit">État</span><PuceStatut d={doc} /></div>
        </div>

        <div className="carte ciel txt-centre">
          <span className="petit">{doc.type === "recu" ? "Montant reçu" : "Total à payer"}</span>
          <div className="gros-montant">{fcfa(doc.type === "recu" ? t.paye : t.total)} F CFA</div>
          {doc.type !== "recu" && t.paye > 0 && <span className="petit">Déjà payé {fcfa(t.paye)} F · reste {fcfa(t.reste)} F</span>}
        </div>

        {doc.type === "devis" && (
          <>
            {doc.statut !== "accepte" && !facture && <button className="btn btn-secondaire" onClick={() => { enregistrerDocument({ ...doc, statut: "accepte" }); montrer("Devis marqué comme accepté."); }}><Check size={18} /> Le client a accepté</button>}
            <button className="btn btn-action" onClick={transformerEnFacture} data-guide="facture">{facture ? `Voir la facture ${facture.numero}` : "Transformer en facture"}</button>
          </>
        )}
        {facture && <p className="aide txt-centre">Les paiements et le suivi se font maintenant sur la facture {facture.numero}.</p>}
        {doc.type !== "recu" && !facture && t.paye > 0 && <button className="btn btn-ciel" onClick={faireRecu}><Receipt size={18} /> Faire un reçu</button>}

        <Link href={`/documents/${doc.id}/apercu`} className="ligne-lien"><span className="pastille"><FileText size={20} /></span><span className="txt titre">Voir le document</span></Link>
        {doc.type !== "recu" && !facture && <Link href={`/documents/${doc.id}/paiement`} className="ligne-lien" data-guide="plan"><span className="pastille verte"><Wallet size={20} /></span><span className="txt"><span className="titre">Plan de paiement</span><br /><span className="sous">Avance, échéances, relances</span></span></Link>}
        {doc.type !== "recu" && !facture && <Link href={`/documents/${doc.id}/suivi`} className="ligne-lien"><span className="pastille orange"><ClipboardList size={20} /></span><span className="txt"><span className="titre">Suivi des travaux</span><br /><span className="sous">{doc.suivi.length ? `${doc.suivi.length} mise(s) à jour` : "Étapes, photos, notes"}</span></span></Link>}
        <Link href={`/nouveau?id=${doc.id}`} className="ligne-lien"><span className="pastille"><Pencil size={20} /></span><span className="txt titre">Modifier</span></Link>
        <button className="ligne-lien" onClick={dupliquer}><span className="pastille"><Copy size={20} /></span><span className="txt titre">Copier pour un autre client</span></button>
        <button className="btn btn-lien" style={{ color: "var(--rouge)" }} onClick={supprimer}><Trash2 size={16} /> Supprimer</button>
      </main>
      <Guide id="document" etapes={[
        { cible: "frise", titre: "Où en est ce document", texte: "La frise avance toute seule : accepté, facture, avance, solde, reçu." },
        { cible: "facture", titre: "Le client est d'accord ?", texte: "Transformez le devis en facture en un toucher, sans rien retaper." },
        { cible: "plan", titre: "Avance et solde", texte: "Notez les paiements reçus et relancez le client sur WhatsApp quand une échéance arrive." },
      ]} />
      {toast}
    </>
  );
}
