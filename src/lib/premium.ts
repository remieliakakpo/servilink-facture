// Abonnement Premium : prix et numéros donnés par le porteur (23/12/2026).
export const PRIX = { mensuel: 5000, annuel: 50000 } as const;
export const NUMEROS = [
  { operateur: "Mixx by Yas", numero: "91127584" },
  { operateur: "Flooz", numero: "98000493" },
] as const;

/**
 * Codes USSD de transfert (sources publiques, à revérifier si un opérateur change son menu) :
 * - Flooz (Moov Africa Togo) : *155*1*1*numéro*montant*code secret#  -> on pré-remplit tout sauf le code secret.
 * - Mixx by Yas (ex T-Money) : *145*1# ouvre le menu Transfert ; le numéro et le montant se saisissent dans le menu.
 * Le lien « tel: » ouvre le clavier du téléphone avec le code ; la personne tape son code secret et appelle.
 */
export function codeUssd(operateur: string, numero: string, montant: number) {
  if (operateur === "Flooz") {
    const debut = `*155*1*1*${numero}*${montant}*`;
    return { lien: `tel:${debut}`, affiche: `${debut}code secret#`, consigne: "Le clavier s'ouvre avec le numéro et le montant : ajoutez votre code secret, puis # et appelez." };
  }
  return { lien: `tel:${encodeURIComponent("*145*1#")}`, affiche: "*145*1#", consigne: `Le menu Transfert de Mixx s'ouvre : saisissez le ${numero.replace(/(\d{2})(?=\d)/g, "$1 ")}, le montant, puis votre code secret.` };
}

/** Site officiel de Taptap Send (renvoie vers l'appli ou le store). */
export const LIEN_TAPTAP = "https://www.taptapsend.com/";

/** Code à mettre dans le motif du transfert, pour retrouver le pro. */
export function codeReference(telephone: string): string {
  const t = telephone.replace(/\D/g, "") || "00000000";
  let h = 7;
  for (const c of t) h = (h * 31 + c.charCodeAt(0)) % 1000000;
  return `SLK-${String(h).padStart(6, "0")}`;
}

export const AVANTAGES = [
  "Logo et documents personnalisés",
  "Documents sans mention ServiLink",
  "Export Excel et rapports",
  "Dictées vocales illimitées",
  "Relances automatiques (bientôt)",
  "Plusieurs utilisateurs (bientôt)",
];
