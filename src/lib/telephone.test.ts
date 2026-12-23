import { describe, expect, it } from "vitest";
import { afficher, composer, decomposer, international, valide, PAYS } from "./telephone";

const FR = PAYS.find((p) => p.iso === "FR")!;
const TG = PAYS[0];

describe("téléphone", () => {
  it("garde le format togolais sur 8 chiffres", () => {
    expect(composer(TG, "90 12 34 56")).toBe("90123456");
    expect(afficher("90123456")).toBe("90 12 34 56");
    expect(valide("90123456")).toBe(true);
    expect(valide("9012345")).toBe(false);
    expect(international("90123456")).toBe("22890123456");
  });
  it("accepte un numéro français avec ou sans 0", () => {
    expect(composer(FR, "0612345678")).toBe("+33612345678");
    expect(composer(FR, "612345678")).toBe("+33612345678");
    expect(afficher("+33612345678")).toBe("+33 6 12 34 56 78");
    expect(valide("+33612345678")).toBe(true);
    expect(valide("+3361234567")).toBe(false);
    expect(international("+33612345678")).toBe("33612345678");
    expect(decomposer("+33612345678").pays.iso).toBe("FR");
  });
  it("reconnaît les indicatifs longs avant les courts", () => {
    expect(decomposer("+22990123456").pays.iso).toBe("BJ");
    expect(decomposer("+12025550123").pays.iso).toBe("CA");
    expect(decomposer("+22890123456").national).toBe("90123456");
  });
});
