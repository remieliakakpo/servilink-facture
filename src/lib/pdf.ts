"use client";
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import type { Atelier, Document } from "./types";
import { fcfa, montantLigne, totaux } from "./calcul";
import { SITE_COURT, SITE_URL } from "./site";
import { TITRES, avecMention, infosDocument, lignesConditions, lignesEnTete, phraseLettres } from "./rendu";
import { estPremium } from "./store";

const BLEU: [number, number, number] = [36, 87, 197];
const ORANGE: [number, number, number] = [244, 123, 32];
const CIEL: [number, number, number] = [230, 241, 255];
const TEXTE: [number, number, number] = [29, 36, 51];

// Les polices de base du PDF n'ont pas tous les caractères : on remplace les rares qui manquent.
function t(s: string): string {
  return s.replace(/œ/g, "oe").replace(/Œ/g, "OE").replace(/[\u202f\u00a0]/g, " ").replace(/[’‘]/g, "'").replace(/[«»]/g, '"').replace(/—/g, "-").replace(/…/g, "...");
}

function formatImage(dataUrl: string): "PNG" | "JPEG" {
  return dataUrl.startsWith("data:image/png") ? "PNG" : "JPEG";
}

export function genererPDF(d: Document, a: Atelier): Blob {
  const pdf = new jsPDF({ unit: "mm", format: "a4" });
  const L = 210;
  const marge = 16;
  let y = 18;
  const tot = totaux(d);

  // En-tête : l'atelier en grand (logo en Premium), le type de document à droite
  let xNom = marge;
  if (a.logo && estPremium(a)) {
    try { pdf.addImage(a.logo, formatImage(a.logo), marge, y - 6, 22, 22, undefined, "FAST"); xNom = marge + 26; } catch { /* image illisible */ }
  }
  pdf.setTextColor(...BLEU).setFont("helvetica", "bold").setFontSize(18);
  pdf.text(t(a.nom), xNom, y);
  pdf.setTextColor(...TEXTE).setFont("helvetica", "normal").setFontSize(9.5);
  lignesEnTete(a).forEach((l, i) => pdf.text(t(l), xNom, y + 6 + i * 4.6));

  pdf.setFont("helvetica", "bold").setFontSize(20).setTextColor(...BLEU);
  pdf.text(TITRES[d.type], L - marge, y, { align: "right" });
  pdf.setFontSize(11).setTextColor(...TEXTE);
  pdf.text(t(`N° ${d.numero}`), L - marge, y + 6, { align: "right" });

  y = Math.max(y + 8 + lignesEnTete(a).length * 4.6, 46);
  pdf.setDrawColor(...BLEU).setLineWidth(0.6).line(marge, y, L - marge, y);
  y += 7;

  pdf.setFont("helvetica", "normal").setFontSize(10.5).setTextColor(...TEXTE);
  for (const l of infosDocument(d)) {
    const morceaux = pdf.splitTextToSize(t(l), L - 2 * marge);
    pdf.text(morceaux, marge, y);
    y += 5.4 * morceaux.length;
  }

  if (d.type === "recu") {
    y += 2;
    const phrase = `Reçu de ${d.client.nom || "notre client"} la somme de ${fcfa(tot.paye)} F CFA${d.objet ? ` pour : ${d.objet}` : ""}.`;
    pdf.setFontSize(12);
    const m = pdf.splitTextToSize(t(phrase), L - 2 * marge);
    pdf.text(m, marge, y + 2);
    y += 6 * m.length + 4;
  }

  autoTable(pdf, {
    startY: y + 2,
    margin: { left: marge, right: marge },
    head: [["Désignation", "Qté", "P.U.", "Montant"]],
    body: d.lignes.map((l) => [t(l.designation), t(`${fcfa(l.quantite)} ${l.unite}`), t(`${fcfa(l.prixUnitaire)} F`), t(`${fcfa(montantLigne(l))} F`)]),
    headStyles: { fillColor: CIEL, textColor: BLEU, fontStyle: "bold" },
    styles: { font: "helvetica", fontSize: 10, textColor: TEXTE, cellPadding: 2.6, lineColor: [225, 231, 242], lineWidth: 0.1 },
    columnStyles: { 1: { halign: "right", cellWidth: 30 }, 2: { halign: "right", cellWidth: 32 }, 3: { halign: "right", cellWidth: 36 } },
    alternateRowStyles: { fillColor: [250, 252, 255] },
    didParseCell: (c) => { if (c.section === "head" && c.column.index > 0) c.cell.styles.halign = "right"; },
  });
  y = (pdf as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 6;

  // Totaux
  const xLib = L - marge - 80;
  const ligneTot = (lib: string, val: string, gras = false) => {
    pdf.setFont("helvetica", gras ? "bold" : "normal").setFontSize(10.5).setTextColor(...TEXTE);
    pdf.text(t(lib), xLib, y);
    pdf.text(t(val), L - marge, y, { align: "right" });
    y += 5.5;
  };
  ligneTot("Sous-total :", `${fcfa(tot.sousTotal)} F`);
  if (tot.remise) ligneTot("Remise :", `- ${fcfa(tot.remise)} F`);
  if (tot.tva) ligneTot("TVA 18 % :", `${fcfa(tot.tva)} F`);
  pdf.setFillColor(...BLEU).roundedRect(xLib - 3, y - 4.5, 80 + 3, 9, 1.5, 1.5, "F");
  pdf.setTextColor(255, 255, 255).setFont("helvetica", "bold").setFontSize(12);
  pdf.text(d.tva ? "Total TTC :" : "Total :", xLib, y + 1.5);
  pdf.text(t(`${fcfa(tot.total)} F CFA`), L - marge - 2, y + 1.5, { align: "right" });
  y += 11;

  pdf.setTextColor(...TEXTE).setFont("helvetica", "normal").setFontSize(10);
  for (const l of lignesConditions(d)) { pdf.text(t(l), marge, y); y += 5.2; }
  y += 2;
  pdf.setFont("helvetica", "italic");
  const lettres = pdf.splitTextToSize(t(phraseLettres(d)), L - 2 * marge);
  pdf.text(lettres, marge, y);
  y += 5 * lettres.length + 4;
  if (a.conditions) {
    pdf.setFont("helvetica", "normal").setFontSize(9);
    const c = pdf.splitTextToSize(t(a.conditions), L - 2 * marge);
    pdf.text(c, marge, y);
    y += 4.4 * c.length + 3;
  }

  if (d.type === "recu") {
    pdf.setDrawColor(31, 157, 85).setTextColor(31, 157, 85).setLineWidth(0.8).setFont("helvetica", "bold").setFontSize(16);
    pdf.roundedRect(marge, y, 28, 11, 2, 2);
    pdf.text("PAYÉ", marge + 14, y + 7.8, { align: "center" });
    pdf.setTextColor(...TEXTE);
  }

  // Signatures
  y = Math.max(y + 6, 225);
  if (y > 260) { pdf.addPage(); y = 30; }
  pdf.setFont("helvetica", "normal").setFontSize(10);
  if (d.type === "devis") pdf.text(t("Signature du client\n(Bon pour accord)"), marge, y);
  pdf.text("Signature et cachet", L - marge, y, { align: "right" });
  if (a.signature) { try { pdf.addImage(a.signature, formatImage(a.signature), L - marge - 75, y + 3, 38, 19, undefined, "FAST"); } catch { /* rien */ } }
  if (a.cachet) { try { pdf.addImage(a.cachet, formatImage(a.cachet), L - marge - 32, y + 1, 30, 30, undefined, "FAST"); } catch { /* rien */ } }

  if (avecMention(a)) {
    pdf.setFont("helvetica", "normal").setFontSize(8.5).setTextColor(120, 130, 150);
    pdf.text("Fait avec", L / 2 - 8, 287, { align: "right" });
    pdf.setFont("helvetica", "bold").setTextColor(...BLEU).text("Servi", L / 2 - 6.5, 287);
    pdf.setTextColor(...ORANGE).text("Link", L / 2 - 6.5 + pdf.getTextWidth("Servi"), 287);
    // Zone cliquable sur « ServiLink » + adresse en petit dessous.
    pdf.link(L / 2 - 7, 283.5, pdf.getTextWidth("ServiLink") + 2, 5, { url: SITE_URL });
    pdf.setFont("helvetica", "normal").setFontSize(7).setTextColor(120, 130, 150);
    pdf.textWithLink(SITE_COURT, L / 2 - pdf.getTextWidth(SITE_COURT) / 2, 291, { url: SITE_URL });
  }
  return pdf.output("blob");
}
