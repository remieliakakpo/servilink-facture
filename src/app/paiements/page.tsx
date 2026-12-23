"use client";
import Link from "next/link";
import { useState } from "react";
import { Wallet } from "lucide-react";
import { BarreNav, Entete } from "@/components/ui";
import { Garde } from "@/components/garde";
import { aSuivre, enRetard, NOMS_TYPE } from "@/components/statut";
import { useDonnees } from "@/lib/store";
import { planPaiement } from "@/lib/conversion";
import { aujourdhui, ajouterJours, dateFr, fcfa, totaux } from "@/lib/calcul";

export default function Paiements() {
  return <Garde><Ecran /></Garde>;
}

function Ecran() {
  const { documents } = useDonnees();
  const [onglet, setOnglet] = useState<"attendus" | "recus">("attendus");
  const auj = aujourdhui();
  const finSemaine = ajouterJours(auj, 7);
  const mois = auj.slice(0, 7);
  const suivis = aSuivre(documents);

  // Échéances non payées, avec le document
  const attendus = suivis.flatMap((d) => {
    const t = totaux(d);
    let cumul = 0;
    return planPaiement(d).flatMap((e) => {
      const avant = cumul;
      cumul += e.montant;
      const du = Math.max(0, Math.min(e.montant, cumul - Math.max(t.paye, avant)));
      return du > 0 && t.paye < cumul ? [{ d, e, du }] : [];
    });
  }).sort((a, b) => a.e.date.localeCompare(b.e.date));

  const recus = suivis.concat(documents.filter((d) => d.statut === "brouillon" && d.paiements.length)).flatMap((d) => d.paiements.map((p) => ({ d, p }))).sort((a, b) => b.p.date.localeCompare(a.p.date));
  const semaine = attendus.filter((x) => x.e.date >= auj && x.e.date <= finSemaine).reduce((s, x) => s + x.du, 0);
  const retard = attendus.filter((x) => x.e.date < auj).reduce((s, x) => s + x.du, 0);
  const encaisse = recus.filter((x) => x.p.date.startsWith(mois)).reduce((s, x) => s + x.p.montant, 0);
  const nbRetard = suivis.filter(enRetard).length;

  return (
    <>
      <Entete titre="Paiements" retour={false} clair droite={<span />} />
      <main className="page">
        <div className="chiffres">
          <div className="chiffre"><b>{fcfa(semaine)} F</b><span>Attendu cette semaine</span></div>
          <div className="chiffre rouge"><b>{fcfa(retard)} F</b><span>En retard{nbRetard ? ` (${nbRetard})` : ""}</span></div>
          <div className="chiffre vert"><b>{fcfa(encaisse)} F</b><span>Encaissé ce mois</span></div>
        </div>
        <div className="onglets">
          <button className={`onglet${onglet === "attendus" ? " actif" : ""}`} onClick={() => setOnglet("attendus")}>À encaisser</button>
          <button className={`onglet${onglet === "recus" ? " actif" : ""}`} onClick={() => setOnglet("recus")}>Derniers paiements</button>
        </div>
        {onglet === "attendus" && (
          attendus.length === 0 ? <div className="vide"><div className="illu"><Wallet size={40} /></div><b>Rien à encaisser</b><span>Les avances et soldes de vos devis envoyés apparaîtront ici.</span></div> :
          attendus.map(({ d, e, du }) => (
            <Link key={`${d.id}-${e.id}`} href={`/documents/${d.id}/paiement`} className="ligne-lien">
              <span className={`pastille ${e.date < auj ? "rouge" : ""}`}><Wallet size={20} /></span>
              <span className="txt"><span className="titre">{fcfa(du)} F</span><br /><span className="sous">{d.client.nom || "Client"} · {NOMS_TYPE[d.type]} {d.numero}</span><br /><span className="sous" style={e.date < auj ? { color: "var(--rouge)", fontWeight: 600 } : undefined}>{e.libelle} · {e.date < auj ? "en retard depuis le " : "le "}{dateFr(e.date)}</span></span>
            </Link>
          ))
        )}
        {onglet === "recus" && (
          recus.length === 0 ? <p className="vide">Aucun paiement enregistré.</p> :
          <section className="carte">
            {recus.map(({ d, p }) => (
              <Link key={p.id} href={`/documents/${d.id}/paiement`} className="ligne-devis">
                <span className="txt"><span className="des">{dateFr(p.date)}</span><br /><span className="det">{d.client.nom} · {p.moyen}</span></span>
                <span className="mt" style={{ color: "var(--vert)" }}>{fcfa(p.montant)} F</span>
              </Link>
            ))}
          </section>
        )}
      </main>
      <BarreNav />
    </>
  );
}
