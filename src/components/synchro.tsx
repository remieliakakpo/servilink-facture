"use client";
import { useEffect } from "react";
import { useDonnees } from "@/lib/store";
import { synchroniser } from "@/lib/sync";
import { compteBranche, sb } from "@/lib/supabase";

/** Synchronise en arrière-plan : au démarrage, au retour du réseau, et 4 s après chaque modification. */
export function SynchroAuto() {
  const d = useDonnees();
  useEffect(() => {
    if (!compteBranche) return;
    const lancer = () => void synchroniser();
    lancer();
    window.addEventListener("online", lancer);
    const visible = () => document.visibilityState === "visible" && lancer();
    document.addEventListener("visibilitychange", visible);
    const { data } = sb()!.auth.onAuthStateChange((evt) => evt === "SIGNED_IN" && lancer());
    return () => {
      window.removeEventListener("online", lancer);
      document.removeEventListener("visibilitychange", visible);
      data.subscription.unsubscribe();
    };
  }, []);
  useEffect(() => {
    if (!compteBranche) return;
    const t = setTimeout(() => void synchroniser(), 4000);
    return () => clearTimeout(t);
  }, [d.documents, d.atelier, d.catalogue, d.supprimes]);
  return null;
}
