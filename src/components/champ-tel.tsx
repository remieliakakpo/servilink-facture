"use client";
import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { PAYS, TOGO, composer, decomposer, type Pays } from "@/lib/telephone";

/** Champ de téléphone avec choix du pays (drapeau + indicatif). Togo par défaut. */
export function ChampTel({ value, onChange, autoFocus, placeholder, id, autoComplete = "tel-national" }: {
  value: string;
  onChange: (v: string) => void;
  autoFocus?: boolean;
  placeholder?: string;
  id?: string;
  autoComplete?: string;
}) {
  const depart = decomposer(value);
  // Le pays suit le numéro (ex. client choisi dans les suggestions) ; on garde le choix tant que le champ est vide.
  const [paysVide, setPays] = useState<Pays>(TOGO);
  const pays = value && depart.pays.iso ? depart.pays : paysVide;
  const national = value ? depart.national : "";
  const affiche = pays.iso === "TG" ? national.replace(/(\d{2})(?=\d)/g, "$1 ").trim() : national;

  return (
    <div className="champ-tel">
      <label className="champ-tel-pays" aria-label="Pays">
        <span aria-hidden>{pays.drapeau} +{pays.indicatif}</span>
        <ChevronDown size={14} aria-hidden />
        <select value={pays.iso} onChange={(e) => { const p = PAYS.find((x) => x.iso === e.target.value) ?? TOGO; setPays(p); onChange(composer(p, national)); }}>
          {PAYS.map((p) => <option key={p.iso} value={p.iso}>{p.drapeau} {p.nom} (+{p.indicatif})</option>)}
        </select>
      </label>
      <input id={id} className="input" inputMode="tel" autoComplete={autoComplete} autoFocus={autoFocus}
        placeholder={placeholder ?? (pays.iso === "TG" ? "Numéro à 8 chiffres" : `Numéro (${pays.min === pays.max ? pays.min : `${pays.min} à ${pays.max}`} chiffres)`)}
        value={affiche}
        onChange={(e) => onChange(composer(pays, e.target.value.replace(/\D/g, "").slice(0, pays.iso === "TG" ? 8 : pays.max + 1)))} />
    </div>
  );
}
