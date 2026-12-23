import { describe, expect, it } from "vitest";
import { enLettres } from "./lettres";
import { totaux, fcfa } from "./calcul";

describe("enLettres", () => {
  const cas: [number, string][] = [
    [0, "zéro"], [1, "un"], [16, "seize"], [21, "vingt et un"], [71, "soixante et onze"],
    [80, "quatre-vingts"], [81, "quatre-vingt-un"], [91, "quatre-vingt-onze"], [99, "quatre-vingt-dix-neuf"],
    [100, "cent"], [200, "deux cents"], [201, "deux cent un"], [1000, "mille"], [2000, "deux mille"],
    [80000, "quatre-vingt mille"], [200000, "deux cent mille"], [1000000, "un million"],
    [4324700, "quatre millions trois cent vingt-quatre mille sept cents"],
    [3690000, "trois millions six cent quatre-vingt-dix mille"],
    [2214000, "deux millions deux cent quatorze mille"],
    [1476000, "un million quatre cent soixante-seize mille"],
    [15000, "quinze mille"],
  ];
  for (const [n, t] of cas) it(String(n), () => expect(enLettres(n)).toBe(t));
});

describe("totaux", () => {
  it("devis du peintre de Legbassito", () => {
    const t = totaux({
      lignes: [
        { id: "a", designation: "Peinture des murs", quantite: 1350, unite: "m²", prixUnitaire: 2500 },
        { id: "b", designation: "Main-d'œuvre", quantite: 1, unite: "forfait", prixUnitaire: 300000 },
        { id: "c", designation: "Transport", quantite: 1, unite: "forfait", prixUnitaire: 15000 },
      ],
      remise: 25000, tva: true, avancePct: 60, paiements: [],
    });
    expect(t.sousTotal).toBe(3690000);
    expect(t.tva).toBe(659700);
    expect(t.total).toBe(4324700);
    expect(t.avance).toBe(2594820);
  });
  it("sans TVA par défaut", () => {
    const t = totaux({ lignes: [{ id: "a", designation: "x", quantite: 2, unite: "u", prixUnitaire: 1000 }], remise: 0, tva: false, avancePct: 50, paiements: [{ id: "p", montant: 500, moyen: "Flooz", date: "2026-12-23" }] });
    expect(t.total).toBe(2000);
    expect(t.reste).toBe(1500);
  });
  it("espaces dans les montants", () => expect(fcfa(3690000)).toBe("3\u202f690\u202f000"));
});
