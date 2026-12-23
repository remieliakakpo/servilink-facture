"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { ArrowLeft, CircleHelp, FileText, House, User, Users, Wallet, WifiOff, Check } from "lucide-react";

export function Logo({ grand = false }: { grand?: boolean }) {
  const largeur = grand ? 210 : 132;
  return (
    <span className={`logo${grand ? " grand" : ""}`} aria-label="ServiLink">
      <span className="mot"><span className="servi">Servi</span><span className="link">Link</span></span>
      <svg width={largeur} height={grand ? 14 : 9} viewBox="0 0 210 14" aria-hidden="true">
        <path d="M4 10 C 60 2, 140 0, 206 6" stroke="#F47B20" strokeWidth="5" fill="none" strokeLinecap="round" />
      </svg>
    </span>
  );
}

export function Entete({ titre, retour = true, droite, clair = false, versRetour, onRetour }: { titre: string; retour?: boolean; droite?: ReactNode; clair?: boolean; versRetour?: string; onRetour?: () => void }) {
  const router = useRouter();
  return (
    <header className={`entete${clair ? " clair" : ""}`}>
      {retour ? (
        <button className="icone-btn" aria-label="Retour" onClick={() => (onRetour ? onRetour() : versRetour ? router.push(versRetour) : history.length > 1 ? router.back() : router.push("/"))}>
          <ArrowLeft size={22} />
        </button>
      ) : <span />}
      <h1>{titre}</h1>
      {droite ?? <Link href="/aide" className="icone-btn" aria-label="Aide"><CircleHelp size={22} /></Link>}
    </header>
  );
}

const LIENS = [
  { href: "/", nom: "Accueil", Icone: House },
  { href: "/documents", nom: "Documents", Icone: FileText },
  { href: "/paiements", nom: "Paiements", Icone: Wallet },
  { href: "/clients", nom: "Clients", Icone: Users },
  { href: "/profil", nom: "Profil", Icone: User },
];

export function BarreNav() {
  const chemin = usePathname();
  return (
    <nav className="nav" aria-label="Navigation principale">
      {LIENS.map(({ href, nom, Icone }) => {
        const actif = href === "/" ? chemin === "/" : chemin.startsWith(href);
        return (
          <Link key={href} href={href} className={actif ? "actif" : ""} aria-current={actif ? "page" : undefined} data-guide={`nav-${nom.toLowerCase()}`}>
            <span className="ic"><Icone size={22} strokeWidth={actif ? 2.5 : 1.9} /></span>
            {nom}
          </Link>
        );
      })}
    </nav>
  );
}

export function HorsLigne() {
  const [enLigne, setEnLigne] = useState(true);
  useEffect(() => {
    const maj = () => setEnLigne(navigator.onLine);
    maj();
    window.addEventListener("online", maj);
    window.addEventListener("offline", maj);
    return () => { window.removeEventListener("online", maj); window.removeEventListener("offline", maj); };
  }, []);
  if (enLigne) return null;
  return <div className="hors-ligne" role="status"><WifiOff size={16} /> Pas de réseau : tout est enregistré sur le téléphone.</div>;
}

export function Etapes({ n, total = 3 }: { n: number; total?: number }) {
  return (
    <div className="etapes" aria-label={`Étape ${n} sur ${total}`}>
      {Array.from({ length: total }, (_, i) => i + 1).map((i) => (
        <span key={i} style={{ display: "contents" }}>
          {i > 1 && <span className="trait" />}
          <span className={`n${i === n ? " actif" : i < n ? " fait" : ""}`}>{i < n ? <Check size={16} /> : i}</span>
        </span>
      ))}
    </div>
  );
}

export function Champ({ label, children, aide, erreur }: { label: string; children: ReactNode; aide?: string; erreur?: string }) {
  return (
    <label className="champ">
      <span className="etiquette">{label}</span>
      {children}
      {erreur ? <p className="erreur-champ">{erreur}</p> : aide ? <p className="aide">{aide}</p> : null}
    </label>
  );
}

export function useToast(): [ReactNode, (m: string) => void] {
  const [msg, setMsg] = useState<string | null>(null);
  useEffect(() => {
    if (!msg) return;
    const t = setTimeout(() => setMsg(null), 3200);
    return () => clearTimeout(t);
  }, [msg]);
  return [msg ? <div className="toast" role="status">{msg}</div> : null, setMsg];
}

/** Lit une image choisie et la réduit (pour ne pas remplir la mémoire du téléphone). */
export async function lireImage(fichier: File, maxCote = 900, qualite = 0.82): Promise<string> {
  const url = URL.createObjectURL(fichier);
  try {
    const img = await new Promise<HTMLImageElement>((ok, ko) => {
      const i = new Image();
      i.onload = () => ok(i);
      i.onerror = ko;
      i.src = url;
    });
    const r = Math.min(1, maxCote / Math.max(img.width, img.height));
    const c = document.createElement("canvas");
    c.width = Math.round(img.width * r);
    c.height = Math.round(img.height * r);
    c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
    const png = fichier.type === "image/png";
    return c.toDataURL(png ? "image/png" : "image/jpeg", qualite);
  } finally {
    URL.revokeObjectURL(url);
  }
}
