"use client";
import type { Atelier, Document } from "./types";
import { fcfa, formatTel, totaux, dateFr } from "./calcul";
import { avecMention, nomFichier } from "./rendu";
import { SITE_URL } from "./site";
import { international, valide } from "./telephone";
import { NOMS_TYPE } from "@/components/statut";

export function lienWhatsApp(tel: string, texte: string): string {
  return tel && valide(tel) ? `https://wa.me/${international(tel)}?text=${encodeURIComponent(texte)}` : `https://wa.me/?text=${encodeURIComponent(texte)}`;
}

export function messageEnvoi(d: Document, a: Atelier, lien?: string | null): string {
  const t = totaux(d);
  const nom = NOMS_TYPE[d.type].toLowerCase();
  const montant = d.type === "recu" ? t.paye : t.total;
  const voir = lien ? `\n${d.type === "devis" && d.statut !== "accepte" ? "Voir et accepter le devis" : `Voir le ${nom}`} : ${lien}` : "";
  const pied = avecMention(a) ? `\n\nFait avec ServiLink : ${SITE_URL}` : "";
  return `Bonjour ${d.client.nom || ""},\nVoici votre ${nom} N° ${d.numero} de ${fcfa(montant).replace(/\u202f/g, " ")} F CFA${d.objet ? ` (${d.objet})` : ""}.${voir}\n${a.nom}${a.telephone ? ` · ${formatTel(a.telephone)}` : ""}${pied}`.replace("Bonjour ,", "Bonjour,");
}

/** À appeler à l'ouverture de l'écran d'envoi : prépare le lien client pour que l'envoi soit immédiat. */
export async function preparerLien(d: Document) {
  const { compteBranche } = await import("./supabase");
  if (!compteBranche || !d.numero) return;
  const { lienClient } = await import("./sync");
  void lienClient(d.id);
}

/** Lien client déjà prêt, sinon on attend au plus 1,5 s (le partage du téléphone doit suivre vite le clic). */
async function lienRapide(d: Document): Promise<string | null> {
  const { compteBranche } = await import("./supabase");
  if (!compteBranche) return null;
  const { lienClient, lienEnCache } = await import("./sync");
  return lienEnCache(d.id) ?? Promise.race([lienClient(d.id), new Promise<null>((r) => setTimeout(() => r(null), 1500))]);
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
  const texte = messageEnvoi(d, a, await lienRapide(d));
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
