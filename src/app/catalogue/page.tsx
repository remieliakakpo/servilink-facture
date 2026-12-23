"use client";
import { useState } from "react";
import { Package, Pencil, Plus, Trash2 } from "lucide-react";
import { Entete, Champ } from "@/components/ui";
import { Garde } from "@/components/garde";
import { enregistrerArticle, supprimerArticle, uid, useDonnees } from "@/lib/store";
import { UNITES } from "@/lib/metiers";
import { fcfa, lireNombre } from "@/lib/calcul";
import type { Article } from "@/lib/types";
import { IconeArticle } from "@/components/icone-article";

export default function Catalogue() {
  return <Garde><Ecran /></Garde>;
}

function Ecran() {
  const { catalogue } = useDonnees();
  const [edition, setEdition] = useState<Article | null>(null);

  if (edition) {
    return (
      <>
        <Entete titre={catalogue.some((a) => a.id === edition.id) ? "Modifier l'article" : "Nouvel article"} onRetour={() => setEdition(null)} />
        <main className="page sans-nav">
          <Champ label="Désignation"><input className="input" autoFocus value={edition.designation} onChange={(e) => setEdition({ ...edition, designation: e.target.value })} placeholder="Ex. : Peinture extérieure" /></Champ>
          <div className="grille-2">
            <Champ label="Unité"><select className="select" value={edition.unite} onChange={(e) => setEdition({ ...edition, unite: e.target.value })}>{UNITES.map((u) => <option key={u}>{u}</option>)}</select></Champ>
            <Champ label="Prix habituel (F)"><input className="input" inputMode="numeric" value={edition.prix ? fcfa(edition.prix) : ""} onChange={(e) => setEdition({ ...edition, prix: lireNombre(e.target.value) })} /></Champ>
          </div>
          <p className="aide">La dictée reprend ce prix quand vous ne le dites pas.</p>
          <button className="btn btn-principal mt-auto" disabled={!edition.designation.trim()} onClick={() => { enregistrerArticle({ ...edition, designation: edition.designation.trim() }); setEdition(null); }}>Enregistrer</button>
          {catalogue.some((a) => a.id === edition.id) && <button className="btn btn-lien" style={{ color: "var(--rouge)" }} onClick={() => { supprimerArticle(edition.id); setEdition(null); }}><Trash2 size={16} /> Supprimer</button>}
        </main>
      </>
    );
  }

  return (
    <>
      <Entete titre="Mon catalogue" droite={<button className="btn btn-petit" style={{ background: "var(--blanc)", color: "var(--bleu)", width: "auto", minHeight: 34, padding: "0 10px", marginRight: 4 }} onClick={() => setEdition({ id: uid(), designation: "", unite: "forfait", prix: 0 })}><Plus size={16} /> Ajouter</button>} />
      <main className="page sans-nav">
        {catalogue.length === 0 && <div className="vide"><div className="illu"><Package size={40} /></div><b>Catalogue vide</b><span>Ajoutez vos articles et vos prix habituels.</span></div>}
        {catalogue.map((a) => (
          <button key={a.id} className="ligne-lien" onClick={() => setEdition(a)}>
            <IconeArticle designation={a.designation} />
            <span className="txt"><span className="titre">{a.designation}</span><br /><span className="sous">{a.prix ? `${fcfa(a.prix)} F / ${a.unite}` : `Prix à mettre · ${a.unite}`}</span></span>
            <Pencil size={18} color="var(--bleu)" />
          </button>
        ))}
      </main>
    </>
  );
}
