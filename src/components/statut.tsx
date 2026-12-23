import type { Document } from "@/lib/types";
import { totaux } from "@/lib/calcul";
import { aujourdhui } from "@/lib/calcul";
import { planPaiement } from "@/lib/conversion";

export type Etat = { libelle: string; couleur: "vert" | "bleu" | "orange" | "rouge" | "gris" };

export function enRetard(d: Document): boolean {
  const t = totaux(d);
  if (t.reste <= 0) return false;
  let cumul = 0;
  const auj = aujourdhui();
  for (const e of [...planPaiement(d)].sort((a, b) => a.date.localeCompare(b.date))) {
    cumul += e.montant;
    if (e.date < auj && t.paye < cumul) return true;
  }
  return false;
}

export function etatDocument(d: Document): Etat {
  const t = totaux(d);
  if (d.type === "recu") return { libelle: "Reçu", couleur: "vert" };
  if (t.total > 0 && t.reste <= 0) return { libelle: "Payé", couleur: "vert" };
  if (enRetard(d)) return { libelle: "En retard", couleur: "rouge" };
  if (t.paye > 0) return { libelle: "Avance reçue", couleur: "bleu" };
  if (d.statut === "accepte") return { libelle: d.type === "facture" ? "Facture" : "Accepté", couleur: "vert" };
  if (d.statut === "envoye") return { libelle: "Envoyé", couleur: "bleu" };
  return { libelle: "Brouillon", couleur: "gris" };
}

export function PuceStatut({ d }: { d: Document }) {
  const e = etatDocument(d);
  return <span className={`statut ${e.couleur}`}>{e.libelle}</span>;
}

export const NOMS_TYPE = { devis: "Devis", facture: "Facture", recu: "Reçu" } as const;
/** « le devis », « la facture », « le reçu » */
export const LE = { devis: "le devis", facture: "la facture", recu: "le reçu" } as const;
/** « du devis », « de la facture », « du reçu » */
export const DU = { devis: "du devis", facture: "de la facture", recu: "du reçu" } as const;
/** « un devis », « une facture », « un reçu » */
export const UN = { devis: "un devis", facture: "une facture", recu: "un reçu" } as const;

/** Documents qui portent de l'argent à encaisser : pas les reçus, pas les brouillons, pas un devis déjà transformé en facture. */
export function aSuivre(docs: Document[]): Document[] {
  const remplaces = new Set(docs.filter((x) => x.type === "facture" && x.origineId).map((x) => x.origineId));
  return docs.filter((d) => d.type !== "recu" && d.statut !== "brouillon" && !remplaces.has(d.id));
}
