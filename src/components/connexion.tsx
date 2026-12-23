"use client";
import { useEffect, useState } from "react";
import { Mail, MessageCircle } from "lucide-react";
import { formatTel, telValide } from "@/lib/calcul";
import { ChampTel } from "./champ-tel";
import { envoyerCode, verifierCode, type Canal } from "@/lib/supabase";

/** Connexion par code à 6 chiffres reçu sur WhatsApp ou par e-mail (pas de SMS : trop cher vers le Togo). */
export function ConnexionCode({ onConnecte, canalDepart = "whatsapp" }: { onConnecte: (canal: Canal, valeur: string) => void | Promise<void>; canalDepart?: Canal }) {
  const [canal, setCanal] = useState<Canal>(canalDepart);
  const [etape, setEtape] = useState<"saisie" | "code">("saisie");
  const [tel, setTel] = useState("");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [erreur, setErreur] = useState("");
  const [occupe, setOccupe] = useState(false);
  const [attente, setAttente] = useState(0);

  useEffect(() => {
    if (attente <= 0) return;
    const t = setTimeout(() => setAttente((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [attente]);

  const valeur = canal === "whatsapp" ? tel : email;

  async function demander() {
    if (canal === "whatsapp" && !telValide(tel)) return setErreur("Numéro incomplet : vérifiez le pays et le nombre de chiffres.");
    if (canal === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return setErreur("Entrez une adresse e-mail valide.");
    setOccupe(true);
    setErreur("");
    const e = await envoyerCode(canal, valeur);
    setOccupe(false);
    if (e) return setErreur(e);
    setCode("");
    setEtape("code");
    setAttente(45);
  }

  async function valider() {
    if (!/^\d{6}$/.test(code)) return setErreur("Le code a 6 chiffres.");
    setOccupe(true);
    setErreur("");
    const e = await verifierCode(canal, valeur, code);
    if (e) {
      setOccupe(false);
      return setErreur(e);
    }
    await onConnecte(canal, valeur);
    setOccupe(false);
  }

  function changerCanal(c: Canal) {
    setCanal(c);
    setEtape("saisie");
    setErreur("");
  }

  if (etape === "code") {
    return (
      <form className="colonne" style={{ width: "100%", textAlign: "left" }} onSubmit={(e) => { e.preventDefault(); void valider(); }}>
        <label className="champ">
          <span className="etiquette">Code reçu {canal === "whatsapp" ? `sur WhatsApp au ${formatTel(tel).startsWith("+") ? "" : "+228 "}${formatTel(tel)}` : `à ${email.trim()}`}</span>
          <input className="input input-code" inputMode="numeric" autoComplete="one-time-code" autoFocus maxLength={6} placeholder="••••••" value={code}
            onChange={(e) => { setCode(e.target.value.replace(/\D/g, "").slice(0, 6)); setErreur(""); }} aria-label="Code à 6 chiffres" />
          {erreur && <p className="erreur-champ">{erreur}</p>}
        </label>
        <button className="btn btn-principal" type="submit" disabled={occupe}>{occupe ? "Vérification…" : "Valider"}</button>
        <div style={{ display: "flex", justifyContent: "space-between", gap: 8 }}>
          <button type="button" className="lien-texte" onClick={() => setEtape("saisie")}>Modifier</button>
          <button type="button" className="lien-texte" disabled={attente > 0 || occupe} onClick={() => void demander()}>
            {attente > 0 ? `Renvoyer dans ${attente} s` : "Renvoyer le code"}
          </button>
        </div>
      </form>
    );
  }

  return (
    <form className="colonne" style={{ width: "100%", textAlign: "left" }} onSubmit={(e) => { e.preventDefault(); void demander(); }}>
      {canal === "whatsapp" ? (
        <label className="champ">
          <span className="etiquette">Mon numéro WhatsApp</span>
          <ChampTel value={tel} autoFocus onChange={(v) => { setTel(v); setErreur(""); }} />
          {erreur && <p className="erreur-champ">{erreur}</p>}
        </label>
      ) : (
        <label className="champ">
          <span className="etiquette">Mon adresse e-mail</span>
          <input className="input" type="email" inputMode="email" autoComplete="email" autoFocus value={email} onChange={(e) => { setEmail(e.target.value); setErreur(""); }} />
          {erreur && <p className="erreur-champ">{erreur}</p>}
        </label>
      )}
      <button className={`btn ${canal === "whatsapp" ? "btn-wa" : "btn-principal"}`} type="submit" disabled={occupe}>
        {canal === "whatsapp" ? <MessageCircle size={20} /> : <Mail size={20} />}
        {occupe ? "Envoi…" : canal === "whatsapp" ? "Recevoir mon code sur WhatsApp" : "Recevoir mon code par e-mail"}
      </button>
      <button type="button" className="lien-texte" onClick={() => changerCanal(canal === "whatsapp" ? "email" : "whatsapp")}>
        {canal === "whatsapp" ? "Recevoir le code par e-mail plutôt" : "Recevoir le code sur WhatsApp plutôt"}
      </button>
    </form>
  );
}
