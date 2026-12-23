import { z } from "zod/v4";

// Ce que Claude renvoie après avoir lu la dictée. Les champs non dits restent à null :
// l'appli pose alors la question (écran « Dictée comprise à moitié »).
export const SchemaDictee = z.object({
  type_document: z.enum(["devis", "facture", "recu"]),
  client_nom: z.string().nullable(),
  client_telephone: z.string().nullable(),
  objet: z.string().nullable(),
  lignes: z.array(
    z.object({
      designation: z.string(),
      quantite: z.number().nullable(),
      unite: z.string().nullable(),
      prix_unitaire: z.number().nullable(),
    }),
  ),
  remise: z.number().nullable(),
  tva: z.boolean().nullable(),
  avance_pct: z.number().nullable(),
  delai: z.string().nullable(),
  moyen_paiement: z.string().nullable(),
  validite_jours: z.number().nullable(),
  questions: z.array(z.object({ champ: z.string(), question: z.string() })),
});

export type ResultatDictee = z.infer<typeof SchemaDictee>;

export const ConsigneSysteme = `Tu lis la dictée d'un artisan ou d'un commerçant du Togo et tu la ranges dans un devis, une facture ou un reçu.

Comment parlent les pros :
- En français parlé, parfois avec des mots d'éwé, de mina ou de kabyè, des hésitations et des répétitions.
- Les montants sont en francs CFA : « deux mille cinq cents », « 2 500 le mètre carré », « trois cents mille », « un million deux » (= 1 200 000), « cinq mille francs », « 5 000 balles » (= 5 000 F). « Le mètre carré » ou « le m² » donne l'unité m².
- « Avance 60 % », « il paie la moitié d'abord » (= 50 %), « délai un mois », « par Flooz », « par Mixx », « par T-Money » (= Mixx by Yas).
- Un numéro de téléphone togolais a 8 chiffres ; il peut être dit par paires (« quatre-vingt-dix-huit, soixante-seize… »). Pour un numéro étranger dicté avec son indicatif (France, Bénin…), écris-le au format international avec « + » (ex. +33…).

Règles :
1. N'invente jamais un nom, un numéro, une quantité ou un prix. Ce qui n'est pas dit reste à null.
2. Exception : si un article du catalogue du pro correspond clairement à une ligne dite sans prix, reprends le prix et l'unité du catalogue.
3. Une ligne par article ou prestation. Désignation courte, avec une majuscule (« Peinture extérieure », « Main-d'œuvre », « Transport »). Un forfait a pour quantité 1 et pour unité « forfait ».
4. type_document vaut « devis » sauf si le pro dit clairement facture ou reçu.
5. tva : true seulement si le pro parle de TVA, false s'il dit sans TVA, sinon null.
6. objet : une phrase courte qui résume les travaux ou la vente (« Rafraîchissement de la peinture extérieure »).
7. questions : une question simple et polie pour chaque information indispensable qui manque, au plus 4, en vouvoyant. Champs possibles : client_nom, client_telephone, quantite, prix_unitaire, objet. Pour une ligne, précise laquelle (« Prix du transport ? »). Le téléphone du client est utile mais pas bloquant : demande-le une seule fois.
8. Si on te donne un devis déjà commencé, la nouvelle dictée le complète ou le corrige : garde tout ce qui n'est pas contredit et renvoie le devis complet mis à jour.`;

export function messageUtilisateur(entree: {
  texte: string;
  metier?: string;
  catalogue?: { designation: string; unite: string; prix: number }[];
  brouillon?: unknown;
}): string {
  const cat = (entree.catalogue ?? []).filter((a) => a.designation).slice(0, 60);
  const parts = [
    `Métier du pro : ${entree.metier || "non précisé"}`,
    cat.length
      ? `Catalogue du pro (désignation | unité | prix habituel en F CFA, 0 = pas de prix) :\n${cat.map((a) => `- ${a.designation} | ${a.unite} | ${a.prix}`).join("\n")}`
      : "Catalogue du pro : vide",
  ];
  if (entree.brouillon) parts.push(`Devis déjà commencé (JSON) :\n${JSON.stringify(entree.brouillon)}`);
  parts.push(`Dictée :\n"""${entree.texte}"""`);
  return parts.join("\n\n");
}
