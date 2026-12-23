"use client";
import { Plus, Trash2 } from "lucide-react";
import type { Article, Ligne } from "@/lib/types";
import { UNITES } from "@/lib/metiers";
import { fcfa, lireNombre, montantLigne } from "@/lib/calcul";
import { uid } from "@/lib/store";

export function EditeurLignes({ lignes, onChange, catalogue, surligner = false }: { lignes: Ligne[]; onChange: (l: Ligne[]) => void; catalogue: Article[]; surligner?: boolean }) {
  const maj = (id: string, p: Partial<Ligne>) => onChange(lignes.map((l) => (l.id === id ? { ...l, ...p } : l)));
  const ajouter = (a?: Article) =>
    onChange([...lignes, { id: uid(), designation: a?.designation ?? "", quantite: 1, unite: a?.unite ?? "forfait", prixUnitaire: a?.prix ?? 0 }]);
  const dejaLa = new Set(lignes.map((l) => l.designation.toLowerCase()));
  const suggestions = catalogue.filter((a) => !dejaLa.has(a.designation.toLowerCase())).slice(0, 8);

  return (
    <div className="colonne">
      {suggestions.length > 0 && (
        <div>
          <p className="etiquette" style={{ margin: "0 0 8px" }}>Ajouter un article courant</p>
          <div className="puces">
            {suggestions.map((a) => (
              <button type="button" key={a.id} className="puce" onClick={() => ajouter(a)}><Plus size={14} /> {a.designation}</button>
            ))}
          </div>
        </div>
      )}
      {lignes.map((l, i) => (
        <div key={l.id} className="carte" style={{ padding: 14 }}>
          <div className="flex-entre" style={{ marginBottom: 8 }}>
            <span className="etiquette">Ligne {i + 1}</span>
            <button type="button" className="icone-btn" style={{ width: 36, height: 36, color: "var(--rouge)" }} aria-label={`Supprimer la ligne ${i + 1}`} onClick={() => onChange(lignes.filter((x) => x.id !== l.id))}><Trash2 size={18} /></button>
          </div>
          <label className="champ">
            <span className="etiquette">Désignation</span>
            <input className="input" value={l.designation} onChange={(e) => maj(l.id, { designation: e.target.value })} placeholder="Ex. : Peinture extérieure" list="catalogue-liste" />
          </label>
          <div className="grille-3" style={{ marginTop: 10 }}>
            <label className="champ">
              <span className="etiquette">Quantité</span>
              <input className={`input${surligner && !l.quantite ? " manque" : ""}`} inputMode="decimal" value={l.quantite || ""} onChange={(e) => maj(l.id, { quantite: lireNombre(e.target.value) })} />
            </label>
            <label className="champ">
              <span className="etiquette">Unité</span>
              <select className="select" value={l.unite} onChange={(e) => maj(l.id, { unite: e.target.value })}>
                {[...new Set([l.unite, ...UNITES].filter(Boolean))].map((u) => <option key={u}>{u}</option>)}
              </select>
            </label>
            <label className="champ">
              <span className="etiquette">Prix unitaire</span>
              <input className={`input${surligner && !l.prixUnitaire ? " manque" : ""}`} inputMode="numeric" value={l.prixUnitaire ? fcfa(l.prixUnitaire) : ""} onChange={(e) => maj(l.id, { prixUnitaire: lireNombre(e.target.value) })} />
            </label>
          </div>
          <p className="aide" style={{ textAlign: "right", marginTop: 8 }}>Montant : <b style={{ color: "var(--texte)" }}>{fcfa(montantLigne(l))} F</b></p>
        </div>
      ))}
      <datalist id="catalogue-liste">{catalogue.map((a) => <option key={a.id} value={a.designation} />)}</datalist>
      <button type="button" className="btn btn-secondaire" onClick={() => ajouter()}><Plus size={18} /> Ajouter une ligne</button>
    </div>
  );
}
