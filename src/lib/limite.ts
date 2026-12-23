import "server-only";

// Limite simple par adresse IP (mémoire du serveur) pour éviter qu'un robot vide le crédit Claude.
const fenetres = new Map<string, { debut: number; n: number }>();

export function autorise(cle: string, max: number, fenetreMs: number): boolean {
  const maintenant = Date.now();
  const f = fenetres.get(cle);
  if (!f || maintenant - f.debut > fenetreMs) {
    fenetres.set(cle, { debut: maintenant, n: 1 });
    if (fenetres.size > 5000) fenetres.clear();
    return true;
  }
  f.n += 1;
  return f.n <= max;
}

export function ipDe(req: Request): string {
  return req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || req.headers.get("x-real-ip") || "inconnue";
}
