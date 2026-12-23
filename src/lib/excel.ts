"use client";
// Export Excel (Premium) : tableau HTML au format .xls, ouvert directement par Excel, WPS et Google Sheets.
import type { Document } from "./types";
import { dateFr, montantLigne, totaux } from "./calcul";
import { telecharger } from "./partage";

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

export function exporterExcel(docs: Document[], nom = "servilink-documents.xls") {
  const types = { devis: "Devis", facture: "Facture", recu: "Reçu" };
  const resume = docs.map((d) => {
    const t = totaux(d);
    return `<tr><td>${types[d.type]}</td><td>${esc(d.numero)}</td><td>${dateFr(d.date)}</td><td>${esc(d.client.nom)}</td><td>${esc(d.client.telephone)}</td><td>${esc(d.objet)}</td><td>${t.total}</td><td>${t.paye}</td><td>${t.reste}</td></tr>`;
  }).join("");
  const lignes = docs.flatMap((d) => d.lignes.map((l) => `<tr><td>${esc(d.numero)}</td><td>${esc(l.designation)}</td><td>${l.quantite}</td><td>${esc(l.unite)}</td><td>${l.prixUnitaire}</td><td>${montantLigne(l)}</td></tr>`)).join("");
  const html = `<html><head><meta charset="utf-8"></head><body>
<table border="1"><tr><th>Type</th><th>Numéro</th><th>Date</th><th>Client</th><th>Téléphone</th><th>Objet</th><th>Total (F CFA)</th><th>Payé</th><th>Reste</th></tr>${resume}</table>
<br/><table border="1"><tr><th>Numéro</th><th>Désignation</th><th>Quantité</th><th>Unité</th><th>Prix unitaire</th><th>Montant</th></tr>${lignes}</table>
</body></html>`;
  telecharger(new Blob(["\ufeff" + html], { type: "application/vnd.ms-excel" }), nom);
}
