// Montant en toutes lettres, règles françaises (1990) avec les traits d'union
// classiques des documents commerciaux : « quatre millions trois cent vingt-quatre mille sept cents ».

const UNITES = [
  "zéro", "un", "deux", "trois", "quatre", "cinq", "six", "sept", "huit", "neuf",
  "dix", "onze", "douze", "treize", "quatorze", "quinze", "seize",
  "dix-sept", "dix-huit", "dix-neuf",
];
const DIZAINES = ["", "", "vingt", "trente", "quarante", "cinquante", "soixante"];

function moinsDeCent(n: number): string {
  if (n < 20) return UNITES[n];
  const d = Math.floor(n / 10);
  const u = n % 10;
  if (d === 7 || d === 9) {
    const base = d === 7 ? "soixante" : "quatre-vingt";
    const reste = 10 + u;
    if (d === 7 && u === 1) return "soixante et onze";
    return `${base}-${UNITES[reste]}`;
  }
  if (d === 8) return u === 0 ? "quatre-vingts" : `quatre-vingt-${UNITES[u]}`;
  if (u === 0) return DIZAINES[d];
  if (u === 1) return `${DIZAINES[d]} et un`;
  return `${DIZAINES[d]}-${UNITES[u]}`;
}

/** n entre 0 et 999 ; `finale` = le groupe termine le nombre (accord de « cents »). */
function moinsDeMille(n: number, finale: boolean): string {
  const c = Math.floor(n / 100);
  const r = n % 100;
  const parts: string[] = [];
  if (c > 0) {
    if (c === 1) parts.push("cent");
    else parts.push(`${UNITES[c]} cent${r === 0 && finale ? "s" : ""}`);
  }
  if (r > 0 || c === 0) parts.push(moinsDeCent(r));
  return parts.join(" ");
}

export function enLettres(montant: number): string {
  let n = Math.round(Math.abs(montant));
  if (n === 0) return "zéro";
  const milliards = Math.floor(n / 1e9);
  n %= 1e9;
  const millions = Math.floor(n / 1e6);
  n %= 1e6;
  const milliers = Math.floor(n / 1000);
  const reste = n % 1000;
  const parts: string[] = [];
  if (milliards) parts.push(`${moinsDeMille(milliards, true)} milliard${milliards > 1 ? "s" : ""}`);
  if (millions) parts.push(`${moinsDeMille(millions, true)} million${millions > 1 ? "s" : ""}`);
  if (milliers) parts.push(milliers === 1 ? "mille" : `${moinsDeMille(milliers, false).replace(/quatre-vingts$/, "quatre-vingt")} mille`);
  if (reste) parts.push(moinsDeMille(reste, true));
  return parts.join(" ");
}

export function montantEnLettresCFA(montant: number): string {
  const t = enLettres(montant);
  return `${t.charAt(0).toUpperCase()}${t.slice(1)} francs CFA`;
}
