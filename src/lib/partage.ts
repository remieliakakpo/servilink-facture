"use client";
import type { Atelier, Document } from "./types";
import { fcfa, totaux, dateFr } from "./calcul";
import { nomFichier } from "./rendu";
import { NOMS_TYPE } from "@/components/statut";

export function lienWhatsApp(tel: string, texte: string): string {
  const num = tel.replace(/\D/g, "").replace(/^228/, "");
  return num.length === 8 ? `https://wa.me/228${num}?text=${encodeURIComponent(texte)}` : `https://wa.me/?text=${encodeURIComponent(texte)}`;
}

export function messageEnvoi(d: Document, a: Atelier): string {
  const t = totaux(d);
  const nom = NOMS_TYPE[d.type].toLowerCase();
  const montant = d.type === "recu" ? t.paye : t.total;
  return `Bonjour ${d.client.nom || ""},\nVoici votre ${nom} N° ${d.numero} de ${fcfa(montant).replace(/\u202f/g, " ")} F CFA${d.objet ? ` (${d.objet})` : ""}.\n${a.nom}${a.telephone ? ` · ${a.telephone}` : ""}`.replace("Bonjour ,", "Bonjour,");
}

export function messageRelance(d: Document, a: Atelier, montant: number, date: string): string {
  return `Bonjour ${d.client.nom || ""}, petit rappel pour l'échéance de ${fcfa(montant).replace(/\u202f/g, " ")} F CFA prévue le ${dateFr(date)} (${NOMS_TYPE[d.type].toLowerCase()} N° ${d.numero}). Merci.\n${a.nom}`.replace("Bonjour ,", "Bonjour,");
}

export function telecharger(blob: Blob, nom: string) {
  const url = URL.createObjectURL(blob);
  const lien = document.createElement("a");
  lien.href = url;
  lien.download = nom;
  document.body.appendChild(lien);
  lien.click();
  lien.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}

/**
 * Envoie le PDF : feuille de partage du téléphone (le pro choisit WhatsApp),
 * sinon téléchargement du PDF + ouverture de WhatsApp avec le message.
 * Renvoie "partage" | "whatsapp" | "annule".
 */
export async function envoyerSurWhatsApp(d: Document, a: Atelier): Promise<"partage" | "whatsapp" | "annule"> {
  const { genererPDF } = await import("./pdf");
  const blob = genererPDF(d, a);
  const fichier = new File([blob], nomFichier(d), { type: "application/pdf" });
  const texte = messageEnvoi(d, a);
  if (navigator.canShare?.({ files: [fichier] })) {
    try {
      await navigator.share({ files: [fichier], text: texte, title: fichier.name });
      return "partage";
    } catch (e) {
      if ((e as Error).name === "AbortError") return "annule";
    }
  }
  telecharger(blob, fichier.name);
  window.open(lienWhatsApp(d.client.telephone, `${texte}\n(Le PDF est joint.)`), "_blank", "noopener");
  return "whatsapp";
}

export async function telechargerPDF(d: Document, a: Atelier) {
  const { genererPDF } = await import("./pdf");
  telecharger(genererPDF(d, a), nomFichier(d));
}
