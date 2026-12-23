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

export const UNITES = ["m²", "m", "m³", "forfait", "pièce", "sac", "jour", "heure", "barre", "paquet", "litre", "kg", "tonne", "voyage"];

export function metierParNom(nom: string): Metier {
  return METIERS.find((m) => m.nom === nom) ?? METIERS[METIERS.length - 1];
}
