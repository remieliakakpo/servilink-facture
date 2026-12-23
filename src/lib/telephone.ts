// Numéros de téléphone de tous pays. Un numéro togolais reste enregistré sur 8 chiffres (comme avant) ;
// un numéro étranger est enregistré au format international « +33612345678 ».

export interface Pays {
  iso: string;
  nom: string;
  drapeau: string;
  indicatif: string;
  /** Nombre de chiffres du numéro national, sans le 0 du début. */
  min: number;
  max: number;
}

export const PAYS: Pays[] = [
  { iso: "TG", nom: "Togo", drapeau: "🇹🇬", indicatif: "228", min: 8, max: 8 },
  { iso: "BJ", nom: "Bénin", drapeau: "🇧🇯", indicatif: "229", min: 8, max: 10 },
  { iso: "GH", nom: "Ghana", drapeau: "🇬🇭", indicatif: "233", min: 9, max: 9 },
  { iso: "CI", nom: "Côte d'Ivoire", drapeau: "🇨🇮", indicatif: "225", min: 10, max: 10 },
  { iso: "BF", nom: "Burkina Faso", drapeau: "🇧🇫", indicatif: "226", min: 8, max: 8 },
  { iso: "NE", nom: "Niger", drapeau: "🇳🇪", indicatif: "227", min: 8, max: 8 },
  { iso: "NG", nom: "Nigeria", drapeau: "🇳🇬", indicatif: "234", min: 10, max: 10 },
  { iso: "SN", nom: "Sénégal", drapeau: "🇸🇳", indicatif: "221", min: 9, max: 9 },
  { iso: "ML", nom: "Mali", drapeau: "🇲🇱", indicatif: "223", min: 8, max: 8 },
  { iso: "CM", nom: "Cameroun", drapeau: "🇨🇲", indicatif: "237", min: 9, max: 9 },
  { iso: "GA", nom: "Gabon", drapeau: "🇬🇦", indicatif: "241", min: 7, max: 9 },
  { iso: "FR", nom: "France", drapeau: "🇫🇷", indicatif: "33", min: 9, max: 9 },
  { iso: "BE", nom: "Belgique", drapeau: "🇧🇪", indicatif: "32", min: 8, max: 9 },
  { iso: "CH", nom: "Suisse", drapeau: "🇨🇭", indicatif: "41", min: 9, max: 9 },
  { iso: "DE", nom: "Allemagne", drapeau: "🇩🇪", indicatif: "49", min: 10, max: 11 },
  { iso: "IT", nom: "Italie", drapeau: "🇮🇹", indicatif: "39", min: 9, max: 10 },
  { iso: "ES", nom: "Espagne", drapeau: "🇪🇸", indicatif: "34", min: 9, max: 9 },
  { iso: "GB", nom: "Royaume-Uni", drapeau: "🇬🇧", indicatif: "44", min: 10, max: 10 },
  { iso: "CA", nom: "Canada / États-Unis", drapeau: "🇨🇦", indicatif: "1", min: 10, max: 10 },
  { iso: "CN", nom: "Chine", drapeau: "🇨🇳", indicatif: "86", min: 11, max: 11 },
  { iso: "AE", nom: "Émirats arabes unis", drapeau: "🇦🇪", indicatif: "971", min: 9, max: 9 },
];

export const TOGO = PAYS[0];

/** Sépare un numéro enregistré en pays + numéro national. */
export function decomposer(t: string): { pays: Pays; national: string } {
  const s = (t || "").trim();
  if (s.startsWith("+") || s.startsWith("00")) {
    const chiffres = s.replace(/\D/g, "").replace(/^00/, "");
    const pays = [...PAYS].sort((a, b) => b.indicatif.length - a.indicatif.length).find((p) => chiffres.startsWith(p.indicatif));
    if (pays) return { pays, national: chiffres.slice(pays.indicatif.length) };
    return { pays: { iso: "", nom: "Autre", drapeau: "🌍", indicatif: "", min: 6, max: 14 }, national: chiffres };
  }
  return { pays: TOGO, national: s.replace(/\D/g, "").replace(/^228(?=\d{8}$)/, "") };
}

/** Assemble pays + numéro national dans le format enregistré. */
export function composer(pays: Pays, national: string): string {
  const n = national.replace(/\D/g, "");
  if (pays.iso === "TG") return n.slice(0, 8);
  if (!n) return "";
  return `+${pays.indicatif}${n.replace(/^0+/, "")}`;
}

const paires = (n: string) => n.replace(/(\d{2})(?=\d)/g, "$1 ").trim();

function grouper(n: string): string {
  return n.length % 2 === 1 ? `${n[0]} ${paires(n.slice(1))}`.trim() : paires(n);
}

/** Affichage : « 90 12 34 56 » pour le Togo, « +33 6 12 34 56 78 » ailleurs. */
export function afficher(t: string): string {
  const { pays, national } = decomposer(t);
  if (!national) return "";
  if (pays.iso === "TG") return paires(national);
  return `+${pays.indicatif} ${grouper(national)}`.trim();
}

export function valide(t: string): boolean {
  const { pays, national } = decomposer(t);
  const n = pays.iso === "TG" ? national : national.replace(/^0+/, "");
  return n.length >= pays.min && n.length <= pays.max;
}

/** Numéro international sans « + » (pour wa.me et la connexion). */
export function international(t: string): string {
  const { pays, national } = decomposer(t);
  return pays.indicatif + national.replace(/^0+/, "");
}
