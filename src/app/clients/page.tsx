"use client";
import Link from "next/link";
import { useState } from "react";
import { ChevronDown, MessageCircle, Search, User, Users } from "lucide-react";
import { BarreNav, Entete } from "@/components/ui";
import { Garde } from "@/components/garde";
import { aSuivre, NOMS_TYPE, PuceStatut } from "@/components/statut";
import { useDonnees } from "@/lib/store";
import { fcfa, formatTel, totaux } from "@/lib/calcul";
import { lienWhatsApp } from "@/lib/partage";

export default function Clients() {
  return <Garde><Ecran /></Garde>;
}

function Ecran() {
  const { clients, documents } = useDonnees();
  const [q, setQ] = useState("");
  const [ouvert, setOuvert] = useState<string | null>(null);
  const r = q.trim().toLowerCase();
  const memeClient = (c: { nom: string; telephone: string }, d: { client: { nom: string; telephone: string } }) =>
    (c.telephone && d.client.telephone.replace(/\D/g, "") === c.telephone.replace(/\D/g, "")) || d.client.nom.trim().toLowerCase() === c.nom.toLowerCase();
  const liste = clients.filter((c) => !r || `${c.nom} ${c.telephone}`.toLowerCase().includes(r));

  return (
    <>
      <Entete titre="Mes clients" retour={false} clair droite={<span />} />
      <main className="page">
        {clients.length === 0 ? (
          <div className="vide"><div className="illu"><Users size={40} /></div><b>Aucun client pour le moment</b><span>Vos clients s&apos;ajoutent tout seuls quand vous créez un devis.</span></div>
        ) : (
          <>
            <div className="recherche"><Search size={18} /><input className="input" placeholder="Rechercher…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Rechercher un client" /></div>
            {liste.map((c) => {
              const docs = documents.filter((d) => memeClient(c, d));
              const du = aSuivre(docs).reduce((s, d) => s + totaux(d).reste, 0);
              const estOuvert = ouvert === c.id;
              return (
                <div key={c.id} className="carte" style={{ padding: 0 }}>
                  <button className="ligne-lien" style={{ boxShadow: "none" }} onClick={() => setOuvert(estOuvert ? null : c.id)} aria-expanded={estOuvert}>
                    <span className="pastille"><User size={20} /></span>
                    <span className="txt"><span className="titre">{c.nom}</span><br /><span className="sous">{c.telephone ? formatTel(c.telephone) : "Pas de numéro"} · {docs.length} document{docs.length > 1 ? "s" : ""}</span>{du > 0 && <><br /><span className="sous" style={{ color: "var(--orange-fonce)", fontWeight: 600 }}>Doit {fcfa(du)} F</span></>}</span>
                    <ChevronDown size={20} style={{ transform: estOuvert ? "rotate(180deg)" : undefined }} />
                  </button>
                  {estOuvert && (
                    <div style={{ padding: "0 16px 14px" }}>
                      {docs.map((d) => (
                        <Link key={d.id} href={`/documents/${d.id}`} className="ligne-devis">
                          <span className="txt"><span className="des">{NOMS_TYPE[d.type]} {d.numero}</span><br /><span className="det">{fcfa(totaux(d).total)} F</span></span>
                          <PuceStatut d={d} />
                        </Link>
                      ))}
                      {c.telephone && <a className="btn btn-wa btn-petit" style={{ width: "100%", marginTop: 10 }} href={lienWhatsApp(c.telephone, `Bonjour ${c.nom},`)} target="_blank" rel="noopener noreferrer"><MessageCircle size={18} /> Écrire sur WhatsApp</a>}
                    </div>
                  )}
                </div>
              );
            })}
          </>
        )}
      </main>
      <BarreNav />
    </>
  );
}
