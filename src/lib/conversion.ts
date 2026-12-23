import type { ResultatDictee } from "./extraction";
import type { Document, Echeance } from "./types";
import { uid } from "./store";
import { ajouterJours, totaux } from "./calcul";

/** Applique ce que Claude a compris sur un document (nouveau ou en cours). */
export function appliquerDictee(doc: Document, r: ResultatDictee): Document {
  const lignes = r.lignes.map((l, i) => ({
    id: doc.lignes[i]?.id ?? uid(),
    designation: l.designation,
    quantite: l.quantite ?? 0,
    unite: l.unite ?? (l.quantite == null || l.quantite === 1 ? "forfait" : ""),
    prixUnitaire: l.prix_unitaire ?? 0,
  }));
  const brut = (r.client_telephone ?? "").trim();
  const chiffres = brut.replace(/\D/g, "").replace(/^00/, "");
  // Numéro étranger dicté avec son indicatif (« +33… », « 0033… ») : gardé en international.
  const tel = /^(\+|00)/.test(brut) && !chiffres.startsWith("228") ? `+${chiffres}` : chiffres.replace(/^228(?=\d{8}$)/, "").slice(0, 8);
  const suivant: Document = {
    ...doc,
    type: r.type_document,
    client: { nom: r.client_nom ?? doc.client.nom, telephone: tel || doc.client.telephone },
    objet: r.objet ?? doc.objet,
    lignes: lignes.length ? lignes : doc.lignes,
    remise: r.remise ?? doc.remise,
    tva: r.tva ?? doc.tva,
    avancePct: r.avance_pct ?? doc.avancePct,
    delai: r.delai ?? doc.delai,
    moyenPaiement: r.moyen_paiement ?? doc.moyenPaiement,
    validiteJours: r.validite_jours ?? doc.validiteJours,
  };
  return suivant;
}

/** Le document dans la forme attendue par Claude, pour une dictée qui complète. */
export function versDictee(doc: Document): ResultatDictee {
  return {
    type_document: doc.type,
    client_nom: doc.client.nom || null,
    client_telephone: doc.client.telephone || null,
    objet: doc.objet || null,
    lignes: doc.lignes.map((l) => ({ designation: l.designation, quantite: l.quantite || null, unite: l.unite || null, prix_unitaire: l.prixUnitaire || null })),
    remise: doc.remise || null,
    tva: doc.tva,
    avance_pct: doc.avancePct || null,
    delai: doc.delai || null,
    moyen_paiement: doc.moyenPaiement || null,
    validite_jours: doc.validiteJours || null,
    questions: [],
  };
}

/** Plan de paiement : celui saisi par le pro, sinon avance aujourd'hui + solde à la fin du délai. */
export function planPaiement(doc: Document): Echeance[] {
  if (doc.echeances.length) return doc.echeances;
  const t = totaux(doc);
  if (t.total <= 0) return [];
  if (!doc.avancePct || doc.avancePct >= 100) return [{ id: "auto-total", libelle: "Paiement", date: doc.date, montant: t.total }];
  return [
    { id: "auto-avance", libelle: `Avance ${doc.avancePct} %`, date: doc.date, montant: t.avance },
    { id: "auto-solde", libelle: "Solde", date: ajouterJours(doc.date, joursDuDelai(doc.delai)), montant: t.total - t.avance },
  ];
}

/** « 1 mois » -> 30, « 2 semaines » -> 14, « 10 jours » -> 10 ; 30 par défaut. */
export function joursDuDelai(delai: string): number {
  const m = delai.toLowerCase().match(/(\d+|un|une|deux|trois|quatre)\s*(jour|semaine|mois)/);
  if (!m) return 30;
  const mots: Record<string, number> = { un: 1, une: 1, deux: 2, trois: 3, quatre: 4 };
  const n = mots[m[1]] ?? parseInt(m[1], 10);
  return m[2].startsWith("jour") ? n : m[2].startsWith("semaine") ? n * 7 : n * 30;
}

/** Questions encore utiles après correction à la main. */
export function questionsRestantes(doc: Document, questions: { champ: string; question: string }[]) {
  return questions.filter((q) => {
    if (q.champ === "client_nom") return !doc.client.nom.trim();
    if (q.champ === "client_telephone") return !doc.client.telephone.trim();
    if (q.champ === "objet") return !doc.objet.trim();
    if (q.champ === "prix_unitaire") return doc.lignes.some((l) => !l.prixUnitaire);
    if (q.champ === "quantite") return doc.lignes.some((l) => !l.quantite);
    return true;
  });
}
