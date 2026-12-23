"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight, FileClock, UserRoundPen } from "lucide-react";
import type { Atelier, Document } from "@/lib/types";
import { estPremium, lireBrouillon } from "@/lib/store";
import { NOMS_TYPE } from "./statut";

const LE_DOC = { devis: "votre devis", facture: "votre facture", recu: "votre reçu" } as const;

function aDuContenu(d?: Document | null): d is Document {
  return !!d && (!!d.client?.nom?.trim() || d.lignes?.some((l) => l.designation.trim()));
}

/** Devis ou facture commencé mais pas encore créé (saisie à la main ou dictée à vérifier). */
export function saisieEnCours(): { href: string; doc: Document } | null {
  const b = lireBrouillon();
  if (aDuContenu(b?.doc)) return { href: "/verifier", doc: b!.doc };
  for (let i = 0; i < localStorage.length; i++) {
    const cle = localStorage.key(i) ?? "";
    if (!cle.startsWith("servilink-saisie-")) continue;
    try {
      const e = JSON.parse(localStorage.getItem(cle) || "null");
      if (!aDuContenu(e?.doc)) continue;
      const id = cle.slice("servilink-saisie-".length);
      return { href: id === "nouveau" ? "/nouveau" : `/nouveau?id=${id}`, doc: e.doc };
    } catch {}
  }
  return null;
}

/** Sur Profil : bouton pour revenir au document en cours. */
export function RetourSaisie() {
  const [s, setS] = useState<ReturnType<typeof saisieEnCours>>(null);
  useEffect(() => setS(saisieEnCours()), []);
  if (!s) return null;
  return (
    <Link href={s.href} className="carte orange" style={{ display: "flex", alignItems: "center", gap: 12, padding: "12px 14px", color: "var(--texte)" }}>
      <span className="pastille orange"><FileClock size={22} /></span>
      <span style={{ flex: 1 }}>
        <b>Revenir à {LE_DOC[s.doc.type]} en cours</b><br />
        <span className="petit">{NOMS_TYPE[s.doc.type]}{s.doc.client.nom ? ` pour ${s.doc.client.nom}` : ""} · rien n&apos;a été perdu</span>
      </span>
      <ArrowRight size={20} color="var(--orange-fonce)" />
    </Link>
  );
}

/** Pendant la création : ce qui manque au profil, avec la promesse que la saisie est gardée. */
export function RappelProfil({ a, type }: { a: Atelier; type: Document["type"] }) {
  const manque = [!a.cachet && "cachet", !a.signature && "signature", estPremium(a) && !a.logo && "logo"].filter(Boolean) as string[];
  if (!manque.length) return null;
  const noms = manque.map((m, i) => (i === 0 ? m[0].toUpperCase() + m.slice(1) : m));
  const liste = noms.length === 1 ? noms[0] : `${noms.slice(0, -1).join(", ")} et ${noms[noms.length - 1]}`;
  return (
    <Link href="/profil/identite" className="carte ciel petit" style={{ display: "flex", alignItems: "center", gap: 10, padding: "10px 14px", color: "var(--texte)" }}>
      <UserRoundPen size={20} color="var(--bleu)" style={{ flex: "none" }} />
      <span style={{ flex: 1 }}>{liste} {manque.length > 1 ? "manquants" : manque[0] === "signature" ? "manquante" : "manquant"}. <b style={{ color: "var(--bleu)" }}>Compléter mon profil</b> ({LE_DOC[type]} reste gardé)</span>
    </Link>
  );
}
