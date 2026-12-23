import type { Document, Ligne } from "./types";

export const TAUX_TVA = 0.18;

export function montantLigne(l: Pick<Ligne, "quantite" | "prixUnitaire">): number {
  return Math.round((l.quantite || 0) * (l.prixUnitaire || 0));
}

export interface Totaux {
  sousTotal: number;
  remise: number;
  baseHT: number;
  tva: number;
  total: number;
  avance: number;
  paye: number;
  reste: number;
}

export function totaux(d: Pick<Document, "lignes" | "remise" | "tva" | "avancePct" | "paiements">): Totaux {
  const sousTotal = d.lignes.reduce((s, l) => s + montantLigne(l), 0);
  const remise = Math.min(Math.max(0, Math.round(d.remise || 0)), sousTotal);
  const baseHT = sousTotal - remise;
  const tva = d.tva ? Math.round(baseHT * TAUX_TVA) : 0;
  const total = baseHT + tva;
  const avance = Math.round((total * Math.min(100, Math.max(0, d.avancePct || 0))) / 100);
  const paye = (d.paiements || []).reduce((s, p) => s + (p.montant || 0), 0);
  return { sousTotal, remise, baseHT, tva, total, avance, paye, reste: Math.max(0, total - paye) };
}

/** 3690000 -> "3 690 000" (espace insécable fine pour que le nombre ne se coupe pas). */
export function fcfa(n: number): string {
  const s = Math.round(n).toString();
  const neg = s.startsWith("-");
  const chiffres = neg ? s.slice(1) : s;
  const groupes = chiffres.replace(/\B(?=(\d{3})+(?!\d))/g, "\u202f");
  return (neg ? "-" : "") + groupes;
}

export function fcfaF(n: number): string {
  return `${fcfa(n)}\u00a0F`;
}

/** Lecture d'un nombre saisi : « 2 500 », « 2.500 », « 2500 F » -> 2500 */
export function lireNombre(s: string): number {
  const propre = s.replace(/[^\d,]/g, "").replace(",", ".");
  const n = parseFloat(propre);
  return Number.isFinite(n) ? n : 0;
}

/** 98765432 -> "98 76 54 32" */
export function formatTel(t: string): string {
  const c = t.replace(/\D/g, "").replace(/^228/, "");
  return c.replace(/(\d{2})(?=\d)/g, "$1 ").trim();
}

export function telValide(t: string): boolean {
  return /^\d{8}$/.test(t.replace(/\D/g, "").replace(/^228/, ""));
}

export function dateFr(iso: string): string {
  if (!iso) return "";
  const [a, m, j] = iso.slice(0, 10).split("-");
  return `${j}/${m}/${a}`;
}

export function aujourdhui(): string {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

export function ajouterJours(iso: string, jours: number): string {
  const d = new Date(iso + "T12:00:00");
  d.setDate(d.getDate() + jours);
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}
