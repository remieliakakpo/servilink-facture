"use client";
import Link from "next/link";
import { useState } from "react";
import { FileText, Plus, Search } from "lucide-react";
import { BarreNav, Entete } from "@/components/ui";
import { Garde } from "@/components/garde";
import { PuceStatut, NOMS_TYPE } from "@/components/statut";
import { useDonnees } from "@/lib/store";
import { dateFr, fcfa, totaux } from "@/lib/calcul";
import type { TypeDoc } from "@/lib/types";

export default function Documents() {
  return <Garde><Liste /></Garde>;
}

function Liste() {
  const { documents } = useDonnees();
  const [filtre, setFiltre] = useState<"tous" | TypeDoc>("tous");
  const [q, setQ] = useState("");
  const recherche = q.trim().toLowerCase();
  const liste = documents.filter((d) => (filtre === "tous" || d.type === filtre) && (!recherche || `${d.numero} ${d.client.nom} ${d.objet}`.toLowerCase().includes(recherche)));
  const compte = (t: TypeDoc) => documents.filter((d) => d.type === t).length;

  return (
    <>
      <Entete titre="Mes documents" retour={false} clair droite={<span />} />
      <main className="page">
        {documents.length === 0 ? (
          <div className="vide">
            <div className="illu"><FileText size={44} /></div>
            <b>Aucun document pour le moment</b>
            <span>Créez votre premier devis par la voix ou à la main.</span>
            <Link href="/dicter" className="btn btn-principal" style={{ marginTop: 8 }}>Créer un devis</Link>
          </div>
        ) : (
          <>
            <div className="recherche"><Search size={18} /><input className="input" placeholder="Rechercher un client, un numéro…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Rechercher" /></div>
            <div className="onglets" role="tablist">
              {([["tous", `Tous (${documents.length})`], ["devis", `Devis (${compte("devis")})`], ["facture", `Factures (${compte("facture")})`], ["recu", `Reçus (${compte("recu")})`]] as const).map(([v, l]) => (
                <button key={v} role="tab" aria-selected={filtre === v} className={`onglet${filtre === v ? " actif" : ""}`} onClick={() => setFiltre(v)}>{l}</button>
              ))}
            </div>
            {liste.length === 0 && <p className="petit txt-centre">Aucun document ne correspond.</p>}
            {liste.map((d) => (
              <Link key={d.id} href={`/documents/${d.id}`} className="ligne-lien">
                <span className="pastille"><FileText size={20} /></span>
                <span className="txt">
                  <span className="titre">{NOMS_TYPE[d.type]} {d.numero}</span><br />
                  <span className="sous">{d.client.nom || "Client à préciser"} · {dateFr(d.date)}</span><br />
                  <span className="sous gras" style={{ color: "var(--texte)" }}>{fcfa(totaux(d).total)} F</span>
                </span>
                <PuceStatut d={d} />
              </Link>
            ))}
          </>
        )}
      </main>
      <Link href="/dicter" className="fab" aria-label="Nouveau devis"><Plus size={28} /></Link>
      <BarreNav />
    </>
  );
}
