"use client";
import Link from "next/link";
import { useState } from "react";
import { Calendar, MessageCircle, Plus, Trash2, Wallet, CircleCheck } from "lucide-react";
import { Entete, Champ, useToast } from "@/components/ui";
import { Garde } from "@/components/garde";
import { useDoc } from "@/components/useDoc";
import { enregistrerDocument, uid } from "@/lib/store";
import { planPaiement } from "@/lib/conversion";
import { aujourdhui, dateFr, fcfa, lireNombre, totaux } from "@/lib/calcul";
import { MOYENS, type Echeance, type Moyen } from "@/lib/types";

export default function PlanPaiement() {
  return <Garde><Ecran /></Garde>;
}

function Ecran() {
  const { doc } = useDoc();
  const [edition, setEdition] = useState<Echeance[] | null>(null);
  const [toast, montrer] = useToast();
  if (!doc) return null;
  const t = totaux(doc);
  const plan = planPaiement(doc);
  let cumul = 0;
  const auj = aujourdhui();

  function sauver() {
    if (!doc || !edition) return;
    const somme = edition.reduce((s, e) => s + e.montant, 0);
    if (somme !== t.total) return montrer(`Le total des échéances (${fcfa(somme)} F) doit faire ${fcfa(t.total)} F.`);
    enregistrerDocument({ ...doc, echeances: edition });
    setEdition(null);
    montrer("Plan de paiement enregistré.");
  }

  if (edition) {
    const somme = edition.reduce((s, e) => s + e.montant, 0);
    return (
      <>
        <Entete titre="Modifier le plan" onRetour={() => setEdition(null)} />
        <main className="page sans-nav">
          {edition.map((e, i) => (
            <div key={e.id} className="carte colonne" style={{ gap: 10 }}>
              <div className="flex-entre"><b>Échéance {i + 1}</b><button className="icone-btn" style={{ color: "var(--rouge)" }} aria-label="Supprimer" onClick={() => setEdition(edition.filter((x) => x.id !== e.id))}><Trash2 size={18} /></button></div>
              <Champ label="Libellé"><input className="input" value={e.libelle} onChange={(ev) => setEdition(edition.map((x) => x.id === e.id ? { ...x, libelle: ev.target.value } : x))} /></Champ>
              <div className="grille-2">
                <Champ label="Date"><input className="input" type="date" value={e.date} onChange={(ev) => setEdition(edition.map((x) => x.id === e.id ? { ...x, date: ev.target.value } : x))} /></Champ>
                <Champ label="Montant (F)"><input className="input" inputMode="numeric" value={e.montant ? fcfa(e.montant) : ""} onChange={(ev) => setEdition(edition.map((x) => x.id === e.id ? { ...x, montant: lireNombre(ev.target.value) } : x))} /></Champ>
              </div>
              <Champ label="Moyen prévu">
                <select className="select" value={e.moyen ?? ""} onChange={(ev) => setEdition(edition.map((x) => x.id === e.id ? { ...x, moyen: (ev.target.value || undefined) as Moyen | undefined } : x))}>
                  <option value="">À préciser</option>{MOYENS.map((m) => <option key={m}>{m}</option>)}
                </select>
              </Champ>
            </div>
          ))}
          <button className="btn btn-secondaire" onClick={() => setEdition([...edition, { id: uid(), libelle: `Échéance ${edition.length + 1}`, date: auj, montant: Math.max(0, t.total - somme) }])}><Plus size={18} /> Ajouter une échéance</button>
          <p className={somme === t.total ? "aide txt-centre" : "erreur-champ txt-centre"}>Total des échéances : {fcfa(somme)} F sur {fcfa(t.total)} F</p>
          <button className="btn btn-principal" onClick={sauver}>Enregistrer le plan</button>
        </main>
        {toast}
      </>
    );
  }

  return (
    <>
      <Entete titre="Plan de paiement" />
      <main className="page sans-nav">
        <div className="carte">
          <div className="flex-entre"><span className="petit">{doc.avancePct ? "Avance demandée" : "Payé"}</span><b>{doc.avancePct ? `${doc.avancePct} %` : `${t.total ? Math.round((t.paye / t.total) * 100) : 0} %`}</b></div>
          <div style={{ height: 10, borderRadius: 5, background: "var(--bleu-ciel)", marginTop: 8, overflow: "hidden" }} role="progressbar" aria-valuenow={t.paye} aria-valuemax={t.total}>
            <div style={{ height: "100%", width: `${t.total ? Math.min(100, (t.paye / t.total) * 100) : 0}%`, background: "var(--bleu)" }} />
          </div>
          <p className="petit" style={{ margin: "8px 0 0" }}>Payé {fcfa(t.paye)} F sur {fcfa(t.total)} F · reste {fcfa(t.reste)} F</p>
        </div>

        <section className="carte">
          <div className="flex-entre"><h2 style={{ margin: 0 }}>Échéances</h2><button className="btn btn-ciel btn-petit" onClick={() => setEdition(plan.map((e) => ({ ...e, id: e.id.startsWith("auto") ? uid() : e.id })))}>Modifier</button></div>
          {plan.length === 0 && <p className="petit">Ajoutez des articles au document pour calculer le plan.</p>}
          {plan.map((e) => {
            cumul += e.montant;
            const paye = t.paye >= cumul;
            const retard = !paye && e.date < auj;
            return (
              <div key={e.id} className="ligne-devis" style={{ alignItems: "center" }}>
                <span className={`pastille ${paye ? "verte" : retard ? "rouge" : ""}`}>{paye ? <CircleCheck size={20} /> : <Calendar size={20} />}</span>
                <span className="txt">
                  <span className="des">{e.date === auj ? "Aujourd'hui" : dateFr(e.date)} · {e.libelle}</span><br />
                  <span className="det">{paye ? "Payé" : retard ? "En retard" : "À venir"}{e.moyen || doc.moyenPaiement ? ` · Moyen : ${e.moyen ?? doc.moyenPaiement}` : ""}</span>
                </span>
                <span className="mt">{fcfa(e.montant)} F</span>
              </div>
            );
          })}
        </section>

        {doc.paiements.length > 0 && (
          <section className="carte">
            <h2>Paiements reçus</h2>
            {doc.paiements.map((p) => (
              <div key={p.id} className="ligne-devis"><span className="txt"><span className="des">{dateFr(p.date)}</span><br /><span className="det">{p.moyen}</span></span><span className="mt" style={{ color: "var(--vert)" }}>{fcfa(p.montant)} F</span></div>
            ))}
          </section>
        )}

        {t.reste > 0 && <Link href={`/documents/${doc.id}/encaisser`} className="btn btn-principal"><Wallet size={20} /> J&apos;ai reçu un paiement</Link>}
        {t.reste > 0 && <Link href={`/documents/${doc.id}/relancer`} className="btn btn-wa"><MessageCircle size={20} /> Relancer sur WhatsApp</Link>}
        {t.reste <= 0 && t.total > 0 && <div className="carte verte txt-centre"><b>Tout est payé.</b></div>}
      </main>
      {toast}
    </>
  );
}
