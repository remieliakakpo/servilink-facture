import { BrickWall, Droplets, Flame, Grid3x3, HardHat, Hammer, Package, PaintBucket, PaintRoller, Scissors, Truck, Wrench, Zap, type LucideIcon } from "lucide-react";

const REGLES: [RegExp, LucideIcon, string][] = [
  [/peint|enduit|vernis/i, PaintBucket, "orange"],
  [/carre|plinthe/i, Grid3x3, ""],
  [/main.d|pose|prestation|coiffure|retouche|confection/i, HardHat, ""],
  [/transport|livraison|d[ée]placement|voyage/i, Truck, "verte"],
  [/ciment|agglo|ma[çc]on|chape|cr[ée]pi/i, BrickWall, "orange"],
  [/[ée]lectri|c[âa]ble|prise|lumineux/i, Zap, "orange"],
  [/robinet|tuyau|sanitaire|d[ée]bouch|plomb/i, Droplets, ""],
  [/porte|fen[êe]tre|placard|bois/i, Hammer, "orange"],
  [/soud|portail|grille|fer/i, Flame, "orange"],
  [/tissu|couture/i, Scissors, ""],
  [/vidange|pi[èe]ce|m[ée]cani|d[ée]pannage/i, Wrench, ""],
  [/rouleau|pinceau/i, PaintRoller, "orange"],
];

export function IconeArticle({ designation }: { designation: string }) {
  const r = REGLES.find(([re]) => re.test(designation));
  const [I, couleur] = r ? [r[1], r[2]] : [Package, "orange"];
  return <span className={`pastille ${couleur}`}><I size={22} /></span>;
}
