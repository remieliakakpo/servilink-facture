export type TypeDoc = "devis" | "facture" | "recu";
export type Moyen = "Mixx by Yas" | "Flooz" | "Espèces" | "Virement" | "Autre";
export const MOYENS: Moyen[] = ["Mixx by Yas", "Flooz", "Espèces", "Virement", "Autre"];

export interface Atelier {
  nom: string;
  metier: string;
  quartier: string;
  telephone: string;
  nif?: string;
  rccm?: string;
  adresse?: string;
  email?: string;
  logo?: string; // data URL (Premium)
  cachet?: string; // data URL
  signature?: string; // data URL
  tvaActive: boolean;
  mentionServiLink: boolean; // false = sans mention (Premium)
  conditions?: string;
  premiumJusquau?: string; // ISO
  premiumDemande?: { reference: string; transaction: string; formule: "mensuel" | "annuel"; le: string; statut: "en_verification" | "refuse"; motif?: string };
}

export interface Ligne {
  id: string;
  designation: string;
  quantite: number;
  unite: string;
  prixUnitaire: number;
}

export interface Echeance {
  id: string;
  libelle: string;
  date: string; // AAAA-MM-JJ
  montant: number;
  moyen?: Moyen;
}

export interface Paiement {
  id: string;
  montant: number;
  moyen: Moyen;
  date: string;
  photo?: string;
}

export interface EtapeSuivi {
  id: string;
  etape: string;
  le: string; // ISO
  note?: string;
  photo?: string;
}

export type Statut = "brouillon" | "envoye" | "accepte";

export interface Document {
  id: string;
  type: TypeDoc;
  numero: string;
  date: string; // AAAA-MM-JJ
  validiteJours: number;
  client: { nom: string; telephone: string };
  objet: string;
  lignes: Ligne[];
  remise: number;
  tva: boolean;
  avancePct: number;
  delai: string;
  moyenPaiement: string;
  statut: Statut;
  echeances: Echeance[];
  paiements: Paiement[];
  suivi: EtapeSuivi[];
  origineId?: string; // devis d'origine pour une facture, facture pour un reçu
  creeLe: string;
  modifieLe: string;
}

export interface Article {
  id: string;
  designation: string;
  unite: string;
  prix: number;
}

export interface Client {
  id: string;
  nom: string;
  telephone: string;
}

export interface Donnees {
  version: 1;
  atelier: Atelier | null;
  documents: Document[];
  catalogue: Article[];
  clients: Client[];
  compteurs: Record<TypeDoc, number>;
  dicteesCeMois: { mois: string; nombre: number };
  /** Heure de la dernière modification de l'atelier ou du catalogue (synchronisation). */
  atelierModifieLe?: string;
  /** Documents supprimés pas encore annoncés au serveur : id -> heure. */
  supprimes?: Record<string, string>;
}
