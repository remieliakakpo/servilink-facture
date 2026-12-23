// Abonnement Premium : prix et numéros donnés par le porteur (23/12/2026).
export const PRIX = { mensuel: 5000, annuel: 50000 } as const;
export const NUMEROS = [
  { operateur: "Mixx by Yas", numero: "91127584" },
  { operateur: "Flooz", numero: "98000493" },
] as const;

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
  "Relances automatiques",
  "Plusieurs utilisateurs",
];
