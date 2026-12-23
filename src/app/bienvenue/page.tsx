"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { MessageCircle } from "lucide-react";
import { Logo } from "@/components/ui";
import { Vague } from "@/components/decor";
import { Carrousel } from "@/components/carrousel";
import { ConnexionCode } from "@/components/connexion";
import { ChampTel } from "@/components/champ-tel";
import { telValide } from "@/lib/calcul";
import { compteBranche, type Canal } from "@/lib/supabase";
import { synchroniser } from "@/lib/sync";
import { donnees } from "@/lib/store";

export default function Bienvenue() {
  const router = useRouter();
  const [etape, setEtape] = useState<"accueil" | "numero">("accueil");
  const [tel, setTel] = useState("");
  const [erreur, setErreur] = useState("");

  function continuer() {
    if (!telValide(tel)) return setErreur("Numéro incomplet : vérifiez le pays et le nombre de chiffres.");
    sessionStorage.setItem("servilink-tel", tel);
    router.push("/atelier");
  }

  // Compte en ligne : après le code, on récupère l'atelier et les documents déjà enregistrés.
  async function connecte(canal: Canal, valeur: string) {
    if (canal === "whatsapp") sessionStorage.setItem("servilink-tel", valeur);
    await synchroniser();
    router.replace(donnees().atelier ? "/" : "/atelier");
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
      ) : compteBranche ? (
        <div className="mt-auto" style={{ width: "100%" }}><ConnexionCode onConnecte={connecte} /></div>
      ) : (
        <form className="colonne mt-auto" style={{ width: "100%", textAlign: "left" }} onSubmit={(e) => { e.preventDefault(); continuer(); }}>
          <label className="champ">
            <span className="etiquette">Mon numéro WhatsApp</span>
            <ChampTel value={tel} autoFocus onChange={(v) => { setTel(v); setErreur(""); }} />
            {erreur && <p className="erreur-champ">{erreur}</p>}
          </label>
          <button className="btn btn-principal" type="submit">Continuer</button>
        </form>
      )}
    </main>
  );
}
