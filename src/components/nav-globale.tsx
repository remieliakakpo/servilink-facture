"use client";
import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { BarreNav } from "./ui";

// Écrans plein écran sans menu du bas : accueil de connexion, création de l'atelier, dictée,
// page du client et espace équipe. Partout ailleurs, le menu reste visible pour revenir à l'accueil ou au profil.
const SANS_MENU = [/^\/bienvenue/, /^\/atelier/, /^\/dicter/, /^\/d\//, /^\/admin/];

export function NavGlobale() {
  const chemin = usePathname();
  const visible = !SANS_MENU.some((r) => r.test(chemin));
  useEffect(() => {
    document.body.classList.toggle("avec-menu", visible);
  }, [visible]);
  return visible ? <BarreNav /> : null;
}
