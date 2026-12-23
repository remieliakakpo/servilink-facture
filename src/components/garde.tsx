"use client";
import { useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { useDonnees, useHydrate } from "@/lib/store";

/** Renvoie vers « Bienvenue » tant que l'atelier n'est pas créé. */
export function Garde({ children }: { children: ReactNode }) {
  const pret = useHydrate();
  const { atelier } = useDonnees();
  const router = useRouter();
  useEffect(() => {
    if (pret && !atelier) router.replace("/bienvenue");
  }, [pret, atelier, router]);
  if (!pret || !atelier) return null;
  return <>{children}</>;
}
