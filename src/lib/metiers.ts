// Métiers de l'écran « Mon atelier » et articles courants proposés par défaut.
// Les prix sont laissés à 0 : chaque pro met les siens dans « Mon catalogue ».

export interface Metier {
  id: string;
  nom: string;
  icone: string; // nom d'icône lucide
  articles: { designation: string; unite: string }[];
}

export const METIERS: Metier[] = [
  { id: "macon", nom: "Maçon", icone: "BrickWall", articles: [
    { designation: "Maçonnerie (agglos de 15)", unite: "m²" }, { designation: "Crépissage", unite: "m²" },
    { designation: "Chape", unite: "m²" }, { designation: "Ciment", unite: "sac" }, { designation: "Main-d'œuvre", unite: "forfait" }, { designation: "Transport", unite: "forfait" }] },
  { id: "peintre", nom: "Peintre", icone: "PaintRoller", articles: [
    { designation: "Peinture intérieure", unite: "m²" }, { designation: "Peinture extérieure", unite: "m²" },
    { designation: "Enduit", unite: "m²" }, { designation: "Main-d'œuvre", unite: "forfait" }, { designation: "Transport", unite: "forfait" }] },
  { id: "plombier", nom: "Plombier", icone: "Wrench", articles: [
    { designation: "Pose de robinet", unite: "pièce" }, { designation: "Tuyau PVC", unite: "m" },
    { designation: "Débouchage", unite: "forfait" }, { designation: "Installation sanitaire", unite: "pièce" }, { designation: "Déplacement", unite: "forfait" }] },
  { id: "electricien", nom: "Électricien", icone: "Zap", articles: [
    { designation: "Point lumineux", unite: "pièce" }, { designation: "Prise de courant", unite: "pièce" },
    { designation: "Câble électrique", unite: "m" }, { designation: "Tableau électrique", unite: "pièce" }, { designation: "Déplacement", unite: "forfait" }] },
  { id: "menuisier", nom: "Menuisier", icone: "Hammer", articles: [
    { designation: "Porte en bois", unite: "pièce" }, { designation: "Fenêtre", unite: "pièce" },
    { designation: "Placard", unite: "m²" }, { designation: "Pose", unite: "forfait" }, { designation: "Transport", unite: "forfait" }] },
  { id: "soudeur", nom: "Soudeur", icone: "Flame", articles: [
    { designation: "Portail métallique", unite: "pièce" }, { designation: "Grille de protection", unite: "m²" },
    { designation: "Fer", unite: "barre" }, { designation: "Pose", unite: "forfait" }] },
  { id: "carreleur", nom: "Carreleur", icone: "Grid3x3", articles: [
    { designation: "Pose de carreaux", unite: "m²" }, { designation: "Plinthes", unite: "m" },
    { designation: "Carreaux", unite: "m²" }, { designation: "Ciment colle", unite: "sac" }] },
  { id: "mecanicien", nom: "Mécanicien", icone: "Cog", articles: [
    { designation: "Vidange", unite: "forfait" }, { designation: "Pièce de rechange", unite: "pièce" },
    { designation: "Main-d'œuvre", unite: "heure" }, { designation: "Dépannage", unite: "forfait" }] },
  { id: "couturiere", nom: "Couturière", icone: "Scissors", articles: [
    { designation: "Confection", unite: "pièce" }, { designation: "Tissu", unite: "m" }, { designation: "Retouche", unite: "pièce" }] },
  { id: "coiffeuse", nom: "Coiffeuse", icone: "Sparkles", articles: [
    { designation: "Coiffure", unite: "pièce" }, { designation: "Mèches", unite: "paquet" }, { designation: "Déplacement", unite: "forfait" }] },
  { id: "commercant", nom: "Commerçant", icone: "Store", articles: [
    { designation: "Article", unite: "pièce" }, { designation: "Livraison", unite: "forfait" }] },
  { id: "autre", nom: "Autre", icone: "Plus", articles: [
    { designation: "Prestation", unite: "forfait" }, { designation: "Fourniture", unite: "pièce" }, { designation: "Déplacement", unite: "forfait" }] },
];

// Autres métiers, proposés par la recherche (services intellectuels, santé, transport…), pour ne pas surcharger la grille.
const A = (designation: string, unite: string) => ({ designation, unite });
export const METIERS_PLUS: Metier[] = [
  ["Informaticien", [A("Développement", "jour"), A("Maintenance informatique", "heure"), A("Installation réseau", "forfait"), A("Matériel", "pièce")]],
  ["Développeur web", [A("Site internet", "forfait"), A("Développement", "jour"), A("Hébergement", "forfait"), A("Maintenance", "forfait")]],
  ["Avocat", [A("Consultation", "heure"), A("Rédaction d'acte", "forfait"), A("Honoraires de procédure", "forfait"), A("Frais de dossier", "forfait")]],
  ["Huissier", [A("Constat", "forfait"), A("Signification d'acte", "forfait"), A("Frais de déplacement", "forfait")]],
  ["Notaire", [A("Acte notarié", "forfait"), A("Honoraires", "forfait"), A("Frais d'enregistrement", "forfait")]],
  ["Consultant", [A("Mission de conseil", "jour"), A("Étude", "forfait"), A("Formation", "jour"), A("Frais de déplacement", "forfait")]],
  ["Comptable", [A("Tenue de comptabilité", "forfait"), A("Déclaration fiscale", "forfait"), A("Bilan annuel", "forfait")]],
  ["Architecte", [A("Plans", "forfait"), A("Suivi de chantier", "jour"), A("Étude", "forfait")]],
  ["Ingénieur", [A("Étude technique", "forfait"), A("Expertise", "jour"), A("Suivi de chantier", "jour")]],
  ["Géomètre", [A("Bornage", "forfait"), A("Levé topographique", "forfait"), A("Plan de lotissement", "forfait")]],
  ["Graphiste", [A("Logo", "forfait"), A("Affiche", "pièce"), A("Charte graphique", "forfait")]],
  ["Photographe", [A("Séance photo", "forfait"), A("Reportage", "jour"), A("Tirage", "pièce")]],
  ["Vidéaste", [A("Tournage", "jour"), A("Montage", "forfait"), A("Drone", "forfait")]],
  ["Formateur", [A("Formation", "jour"), A("Support de cours", "pièce"), A("Frais de déplacement", "forfait")]],
  ["Enseignant / répétiteur", [A("Cours à domicile", "heure"), A("Forfait mensuel", "forfait")]],
  ["Traducteur", [A("Traduction", "pièce"), A("Interprétariat", "jour")]],
  ["Agent immobilier", [A("Commission", "forfait"), A("Frais de visite", "forfait"), A("Gestion locative", "forfait")]],
  ["Transporteur", [A("Transport", "voyage"), A("Location de camion", "jour"), A("Manutention", "forfait")]],
  ["Taxi-moto / livreur", [A("Course", "voyage"), A("Livraison", "forfait")]],
  ["Traiteur", [A("Repas", "pièce"), A("Buffet", "forfait"), A("Service", "forfait")]],
  ["Décorateur événementiel", [A("Décoration", "forfait"), A("Location de chaises", "pièce"), A("Bâche", "pièce")]],
  ["Vitrier", [A("Vitre", "m²"), A("Pose", "forfait"), A("Main-d'œuvre", "forfait")]],
  ["Staffeur", [A("Plafond en staff", "m²"), A("Corniche", "m"), A("Main-d'œuvre", "forfait")]],
  ["Ferronnier", [A("Portail", "pièce"), A("Grille de protection", "m²"), A("Pose", "forfait")]],
  ["Frigoriste", [A("Installation climatiseur", "pièce"), A("Recharge de gaz", "pièce"), A("Entretien", "forfait")]],
  ["Jardinier", [A("Entretien de jardin", "forfait"), A("Plantes", "pièce"), A("Gazon", "m²")]],
  ["Agent de nettoyage", [A("Nettoyage", "forfait"), A("Nettoyage de bureaux", "m²")]],
  ["Agent de sécurité", [A("Gardiennage", "jour"), A("Forfait mensuel", "forfait")]],
  ["Agriculteur / éleveur", [A("Produit agricole", "kg"), A("Sac", "sac"), A("Livraison", "forfait")]],
  ["Pharmacien", [A("Produit", "pièce")]],
  ["Infirmier / soins à domicile", [A("Soin", "pièce"), A("Visite à domicile", "forfait")]],
  ["Esthéticienne", [A("Soin", "pièce"), A("Manucure", "pièce"), A("Maquillage", "pièce")]],
  ["Imprimeur", [A("Impression", "pièce"), A("Carte de visite", "paquet"), A("Banderole", "m²")]],
  ["Réparateur de téléphones", [A("Réparation", "pièce"), A("Écran", "pièce"), A("Batterie", "pièce")]],
].map(([nom, articles]) => ({ id: String(nom).toLowerCase(), nom: String(nom), icone: "Briefcase", articles: articles as Metier["articles"] }));

const sansAccent = (t: string) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

/** Métiers dont le nom contient le texte cherché (sans tenir compte des accents). */
export function chercherMetiers(texte: string, max = 6): Metier[] {
  const q = sansAccent(texte.trim());
  if (!q) return [];
  return [...METIERS.filter((m) => m.id !== "autre"), ...METIERS_PLUS].filter((m) => sansAccent(m.nom).includes(q)).slice(0, max);
}

export const UNITES = ["m²", "m", "m³", "forfait", "pièce", "sac", "jour", "heure", "barre", "paquet", "litre", "kg", "tonne", "voyage"];

export function metierParNom(nom: string): Metier {
  return METIERS.find((m) => m.nom === nom) ?? METIERS_PLUS.find((m) => m.nom === nom) ?? METIERS[METIERS.length - 1];
}
