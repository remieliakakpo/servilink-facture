"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { MessageCircle } from "lucide-react";
import { Logo } from "@/components/ui";
import { Vague } from "@/components/decor";
import { Carrousel } from "@/components/carrousel";
import { telValide, formatTel } from "@/lib/calcul";

export default function Bienvenue() {
  const router = useRouter();
  const [etape, setEtape] = useState<"accueil" | "numero">("accueil");
  const [tel, setTel] = useState("");
  const [erreur, setErreur] = useState("");

  function continuer() {
    if (!telValide(tel)) return setErreur("Entrez un numéro togolais à 8 chiffres.");
    sessionStorage.setItem("servilink-tel", tel.replace(/\D/g, "").replace(/^228/, ""));
    router.push("/atelier");
  }

  return (
    <main className="page sans-nav avec-vague" style={{ alignItems: "center", textAlign: "center", paddingTop: 32, paddingBottom: 130 }}>
      <Vague position="haut" hauteur={90} />
      <Vague position="bas" hauteur={110} />
      <Logo grand />
      <p className="slogan" style={{ margin: 0 }}>Votre facture en un clic</p>
      <div style={{ width: "100%" }}><Carrousel hauteur={300} /></div>
      <h1 style={{ fontSize: 24, fontWeight: 800, margin: "4px 0 0" }}>Bienvenue sur ServiLink</h1>
      <p className="petit" style={{ margin: 0 }}>Dictez vos devis, envoyez-les sur WhatsApp et suivez vos paiements.</p>

      {etape === "accueil" ? (
        <button className="btn btn-wa mt-auto" onClick={() => setEtape("numero")}>
          <MessageCircle size={22} /> Continuer avec mon numéro WhatsApp
        </button>
      ) : (
        <form className="colonne mt-auto" style={{ width: "100%", textAlign: "left" }} onSubmit={(e) => { e.preventDefault(); continuer(); }}>
          <label className="champ">
            <span className="etiquette">Mon numéro WhatsApp</span>
            <div style={{ display: "flex", gap: 8 }}>
              <span className="input" style={{ width: 80, flex: "none", display: "grid", placeItems: "center", background: "var(--bleu-ciel)" }}>+228</span>
              <input className="input" inputMode="tel" autoComplete="tel-national" autoFocus placeholder="98 76 54 32" value={formatTel(tel)}
                onChange={(e) => { setTel(e.target.value.replace(/\D/g, "").slice(0, 8)); setErreur(""); }} />
            </div>
            {erreur && <p className="erreur-champ">{erreur}</p>}
          </label>
          <button className="btn btn-principal" type="submit">Continuer</button>
        </form>
      )}
    </main>
  );
}
