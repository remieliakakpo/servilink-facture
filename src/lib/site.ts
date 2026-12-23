// Adresse publique de ServiLink, mise en lien sur « Fait avec ServiLink » (documents, PDF, messages).
// À changer dans Vercel (NEXT_PUBLIC_SITE_URL) quand le domaine définitif sera prêt.
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://servilink-facture.vercel.app").replace(/\/$/, "");
export const SITE_COURT = SITE_URL.replace(/^https?:\/\//, "");
