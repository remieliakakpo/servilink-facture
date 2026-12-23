"use client";
import { useEffect, useState } from "react";
import { Cloud, LogOut, RefreshCw } from "lucide-react";
import { ConnexionCode } from "./connexion";
import { compteBranche, sb, seDeconnecter } from "@/lib/supabase";
import { derniereSynchro, synchroniser } from "@/lib/sync";

/** Compte en ligne : connexion, état de la sauvegarde, déconnexion. Rien n'est affiché si le compte n'est pas branché. */
export function CarteCompte() {
  const [qui, setQui] = useState<string | null | undefined>(undefined);
  const [derniere, setDerniere] = useState<string | undefined>();
  const [message, setMessage] = useState("");

  async function rafraichir() {
    const { data } = await sb()!.auth.getSession();
    const u = data.session?.user;
    setQui(u ? (u.phone ? `+${u.phone}` : u.email ?? "") : null);
    setDerniere(derniereSynchro());
  }

  useEffect(() => {
    if (compteBranche) void rafraichir();
  }, []);

  if (!compteBranche || qui === undefined) return null;

  if (qui === null)
    return (
      <div className="carte ciel colonne">
        <h2 style={{ display: "flex", gap: 8, alignItems: "center" }}><Cloud size={20} /> Sauvegarder mes documents</h2>
        <p className="petit" style={{ margin: 0 }}>Connectez-vous pour retrouver vos devis et factures sur un autre téléphone.</p>
        <ConnexionCode onConnecte={async () => { await synchroniser(); await rafraichir(); }} />
      </div>
    );

  return (
    <div className="carte ciel colonne" style={{ gap: 8 }}>
      <h2 style={{ display: "flex", gap: 8, alignItems: "center", margin: 0 }}><Cloud size={20} /> Compte {qui}</h2>
      <p className="petit" style={{ margin: 0 }}>
        {derniere ? `Documents sauvegardés le ${new Date(derniere).toLocaleString("fr-FR", { dateStyle: "short", timeStyle: "short" })}` : "Pas encore sauvegardé"}
        {message && ` · ${message}`}
      </p>
      <div style={{ display: "flex", gap: 8 }}>
        <button className="btn btn-secondaire" onClick={async () => { setMessage("…"); const e = await synchroniser(); setMessage(e ?? ""); setDerniere(derniereSynchro()); }}><RefreshCw size={18} /> Sauvegarder</button>
        <button className="btn btn-lien" style={{ width: "auto", flex: "none", padding: "0 6px" }} onClick={async () => { if (confirm("Se déconnecter ? Les documents restent sur ce téléphone.")) { await seDeconnecter(); setQui(null); } }}><LogOut size={18} /> Déconnexion</button>
      </div>
    </div>
  );
}
