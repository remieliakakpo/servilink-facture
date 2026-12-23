"use client";
import { useRouter } from "next/navigation";
import { Compass } from "lucide-react";
import { reinitialiserGuide } from "./guide";

export function RevoirGuide() {
  const router = useRouter();
  return <button className="btn btn-ciel" onClick={() => { reinitialiserGuide(); router.push("/"); }}><Compass size={18} /> Revoir le guide</button>;
}
