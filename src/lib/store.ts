"use client";
// Données gardées sur le téléphone (localStorage). Tout marche sans réseau.
// Avec un compte (Supabase branché), sync.ts envoie et récupère ces mêmes données.

import { useSyncExternalStore } from "react";
import type { Article, Atelier, Client, Document, Donnees, TypeDoc } from "./types";
import { aujourdhui } from "./calcul";
import { metierParNom } from "./metiers";

const CLE = "servilink-facture-v1";

const VIDE: Donnees = {
  version: 1,
  atelier: null,
  documents: [],
  catalogue: [],
  clients: [],
  compteurs: { devis: 0, facture: 0, recu: 0 },
  dicteesCeMois: { mois: "", nombre: 0 },
};

let etat: Donnees = VIDE;
let charge = false;
const abonnes = new Set<() => void>();

function charger() {
  if (charge || typeof window === "undefined") return;
  charge = true;
  try {
    const brut = window.localStorage.getItem(CLE);
    if (brut) etat = { ...VIDE, ...JSON.parse(brut) };
  } catch {
    etat = VIDE;
  }
}

export class StockagePlein extends Error {}

function sauver(nouveau: Donnees) {
  etat = nouveau;
  try {
    window.localStorage.setItem(CLE, JSON.stringify(nouveau));
  } catch {
    // Mémoire du navigateur pleine (photos trop lourdes) : on garde l'état en mémoire et on prévient.
    abonnes.forEach((f) => f());
    throw new StockagePlein("Mémoire du téléphone pleine pour ServiLink. Retirez des photos ou des documents anciens.");
  }
  abonnes.forEach((f) => f());
}

/** Remplace les données sans toucher aux heures de modification (utilisé par la synchronisation). */
export function remplacerDonnees(nouveau: Donnees) {
  sauver(nouveau);
}

const maintenant = () => new Date().toISOString();

function abonner(f: () => void) {
  abonnes.add(f);
  const surStockage = (e: StorageEvent) => {
    if (e.key === CLE) {
      charge = false;
      charger();
      f();
    }
  };
  window.addEventListener("storage", surStockage);
  return () => {
    abonnes.delete(f);
    window.removeEventListener("storage", surStockage);
  };
}

function lire() {
  charger();
  return etat;
}

export function useDonnees(): Donnees {
  return useSyncExternalStore(abonner, lire, () => VIDE);
}

/** true après le premier rendu côté téléphone (évite d'afficher « vide » avant lecture). */
export function useHydrate(): boolean {
  return useSyncExternalStore(abonner, () => true, () => false);
}

export function donnees(): Donnees {
  return lire();
}

export function uid(): string {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
}

const PREFIXES: Record<TypeDoc, string> = { devis: "SL", facture: "FA", recu: "RE" };

export function prochainNumero(type: TypeDoc): string {
  const n = (lire().compteurs[type] || 0) + 1;
  return `${PREFIXES[type]}-${String(n).padStart(4, "0")}`;
}

export function enregistrerAtelier(a: Atelier) {
  const d = lire();
  const catalogue = d.catalogue.length
    ? d.catalogue
    : metierParNom(a.metier).articles.map((x) => ({ id: uid(), designation: x.designation, unite: x.unite, prix: 0 }));
  sauver({ ...d, atelier: a, catalogue, atelierModifieLe: maintenant() });
}

export function modifierAtelier(p: Partial<Atelier>) {
  const d = lire();
  if (!d.atelier) return;
  sauver({ ...d, atelier: { ...d.atelier, ...p }, atelierModifieLe: maintenant() });
}

export function nouveauDocument(partiel: Partial<Document> & { type?: TypeDoc } = {}): Document {
  const type = partiel.type ?? "devis";
  const maintenant = new Date().toISOString();
  return {
    id: uid(),
    type,
    numero: "",
    date: aujourdhui(),
    validiteJours: 30,
    client: { nom: "", telephone: "" },
    objet: "",
    lignes: [],
    remise: 0,
    tva: !!lire().atelier?.tvaActive,
    avancePct: 0,
    delai: "",
    moyenPaiement: "",
    statut: "brouillon",
    echeances: [],
    paiements: [],
    suivi: [],
    creeLe: maintenant,
    modifieLe: maintenant,
    ...partiel,
  };
}

/** Enregistre un document ; lui donne un numéro définitif la première fois. */
export function enregistrerDocument(doc: Document): Document {
  const d = lire();
  let compteurs = d.compteurs;
  let final = { ...doc, modifieLe: new Date().toISOString() };
  if (!final.numero) {
    const n = (compteurs[final.type] || 0) + 1;
    compteurs = { ...compteurs, [final.type]: n };
    final = { ...final, numero: `${PREFIXES[final.type]}-${String(n).padStart(4, "0")}` };
  }
  const existe = d.documents.some((x) => x.id === final.id);
  const documents = existe ? d.documents.map((x) => (x.id === final.id ? final : x)) : [final, ...d.documents];
  sauver({ ...d, documents, compteurs, clients: fusionnerClient(d.clients, final.client) });
  return final;
}

export function supprimerDocument(id: string) {
  const d = lire();
  sauver({ ...d, documents: d.documents.filter((x) => x.id !== id), supprimes: { ...d.supprimes, [id]: maintenant() } });
}

function fusionnerClient(clients: Client[], c: { nom: string; telephone: string }): Client[] {
  if (!c.nom.trim()) return clients;
  const tel = c.telephone.replace(/\D/g, "");
  const i = clients.findIndex((x) => (tel && x.telephone.replace(/\D/g, "") === tel) || x.nom.toLowerCase() === c.nom.trim().toLowerCase());
  if (i >= 0) {
    const copie = [...clients];
    copie[i] = { ...copie[i], nom: c.nom.trim() || copie[i].nom, telephone: c.telephone || copie[i].telephone };
    return copie;
  }
  return [{ id: uid(), nom: c.nom.trim(), telephone: c.telephone }, ...clients];
}

export function enregistrerArticle(a: Article) {
  const d = lire();
  const existe = d.catalogue.some((x) => x.id === a.id);
  sauver({ ...d, catalogue: existe ? d.catalogue.map((x) => (x.id === a.id ? a : x)) : [...d.catalogue, a], atelierModifieLe: maintenant() });
}

export function supprimerArticle(id: string) {
  const d = lire();
  sauver({ ...d, catalogue: d.catalogue.filter((x) => x.id !== id), atelierModifieLe: maintenant() });
}

/** Ajoute au catalogue les articles d'un devis qui n'y sont pas encore (avec leur prix). */
export function apprendreArticles(doc: Document) {
  const d = lire();
  const noms = new Set(d.catalogue.map((x) => x.designation.toLowerCase()));
  const nouveaux = doc.lignes
    .filter((l) => l.designation.trim() && l.prixUnitaire > 0 && !noms.has(l.designation.toLowerCase()))
    .map((l) => ({ id: uid(), designation: l.designation, unite: l.unite, prix: l.prixUnitaire }));
  const misAJour = d.catalogue.map((a) => {
    const l = doc.lignes.find((x) => x.designation.toLowerCase() === a.designation.toLowerCase() && x.prixUnitaire > 0);
    return l && !a.prix ? { ...a, prix: l.prixUnitaire, unite: l.unite || a.unite } : a;
  });
  if (nouveaux.length || misAJour.some((a, i) => a !== d.catalogue[i])) sauver({ ...d, catalogue: [...misAJour, ...nouveaux], atelierModifieLe: maintenant() });
}

export const DICTEES_GRATUITES = 10;

export function estPremium(a: Atelier | null): boolean {
  return !!a?.premiumJusquau && new Date(a.premiumJusquau) > new Date();
}

export function dicteesRestantes(): number {
  const d = lire();
  if (estPremium(d.atelier)) return Infinity;
  const mois = aujourdhui().slice(0, 7);
  const n = d.dicteesCeMois.mois === mois ? d.dicteesCeMois.nombre : 0;
  return Math.max(0, DICTEES_GRATUITES - n);
}

export function compterDictee() {
  const d = lire();
  const mois = aujourdhui().slice(0, 7);
  const n = d.dicteesCeMois.mois === mois ? d.dicteesCeMois.nombre : 0;
  sauver({ ...d, dicteesCeMois: { mois, nombre: n + 1 } });
}

// Brouillon en cours (dictée -> vérifier -> modifier), gardé à part pour survivre à un rechargement.
const CLE_BROUILLON = "servilink-facture-brouillon";

export interface Brouillon {
  doc: Document;
  texte?: string;
  questions?: { champ: string; question: string }[];
}

export function lireBrouillon(): Brouillon | null {
  try {
    const b = window.sessionStorage.getItem(CLE_BROUILLON) ?? window.localStorage.getItem(CLE_BROUILLON);
    return b ? (JSON.parse(b) as Brouillon) : null;
  } catch {
    return null;
  }
}

export function ecrireBrouillon(b: Brouillon | null) {
  if (b) window.localStorage.setItem(CLE_BROUILLON, JSON.stringify(b));
  else window.localStorage.removeItem(CLE_BROUILLON);
}
