// Textes communs à l'aperçu à l'écran et au PDF.
import type { Atelier, Document } from "./types";
import { dateFr, fcfa, formatTel, totaux, ajouterJours } from "./calcul";
import { montantEnLettresCFA } from "./lettres";
import { estPremium } from "./store";

export const TITRES = { devis: "DEVIS", facture: "FACTURE", recu: "REÇU" } as const;

export function lignesEnTete(a: Atelier): string[] {
  return [
    a.metier,
    a.quartier,
    a.telephone ? `Tél. : ${formatTel(a.telephone)}` : "",
    a.adresse ?? "",
    a.email ?? "",
    [a.nif ? `NIF : ${a.nif}` : "", a.rccm ? `RCCM : ${a.rccm}` : ""].filter(Boolean).join(" · "),
  ].filter(Boolean);
}

export function infosDocument(d: Document): string[] {
  const l = [`Date : ${dateFr(d.date)}${d.type === "devis" && d.validiteJours ? `, valable ${d.validiteJours} jours (jusqu'au ${dateFr(ajouterJours(d.date, d.validiteJours))})` : ""}`];
  l.push(`Client : ${d.client.nom || "—"}${d.client.telephone ? ` · ${formatTel(d.client.telephone)}` : ""}`);
  if (d.objet) l.push(`Objet : ${d.objet}`);
  return l;
}

export function phraseLettres(d: Document): string {
  const t = totaux(d);
  const mot = d.type === "devis" ? "le présent devis" : d.type === "facture" ? "la présente facture" : "le présent reçu";
  const montant = d.type === "recu" ? t.paye : t.total;
  return `Arrêté ${mot} à la somme de ${montantEnLettresCFA(montant).replace(/^./, (c) => c.toLowerCase())}.`;
}

export function lignesConditions(d: Document): string[] {
  const t = totaux(d);
  const l: string[] = [];
  if (d.type !== "recu") {
    if (t.avance > 0 && t.paye === 0) l.push(`Avance demandée (${d.avancePct} %) : ${fcfa(t.avance)} F · Reste à la fin : ${fcfa(t.total - t.avance)} F`);
    if (t.paye > 0) l.push(`Déjà payé : ${fcfa(t.paye)} F · Reste à payer : ${fcfa(t.reste)} F`);
    if (d.delai) l.push(`Délai : ${d.delai}`);
    if (d.moyenPaiement) l.push(`Paiement : ${d.moyenPaiement}`);
  } else {
    const dernier = d.paiements[d.paiements.length - 1];
    if (dernier) l.push(`Payé le ${dateFr(dernier.date)} par ${dernier.moyen}`);
    if (t.reste > 0) l.push(`Reste à payer : ${fcfa(t.reste)} F`);
  }
  return l;
}

export function avecMention(a: Atelier): boolean {
  return !estPremium(a) || a.mentionServiLink;
}

export function nomFichier(d: Document): string {
  const client = d.client.nom.replace(/^(M\.|Mme|Mlle)\s*/i, "").normalize("NFD").replace(/[^\w]+/g, "-").replace(/^-|-$/g, "");
  const type = { devis: "Devis", facture: "Facture", recu: "Recu" }[d.type];
  return `${type}-${d.numero}${client ? `-${client}` : ""}.pdf`;
}
