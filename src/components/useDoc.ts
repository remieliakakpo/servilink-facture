"use client";
import { useParams } from "next/navigation";
import { useDonnees } from "@/lib/store";

export function useDoc() {
  const { id } = useParams<{ id: string }>();
  const d = useDonnees();
  return { doc: d.documents.find((x) => x.id === id) ?? null, atelier: d.atelier!, donnees: d };
}
