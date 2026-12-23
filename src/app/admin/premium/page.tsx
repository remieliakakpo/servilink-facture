"use client";
// Espace équipe : vérifier les transferts Mobile Money / Taptap Send et activer Premium.
import { useCallback, useEffect, useState } from "react";
import { Check, LogOut, MessageCircle, RefreshCw, X } from "lucide-react";
import { Entete } from "@/components/ui";
import { ConnexionCode } from "@/components/connexion";
import { compteBranche, sb, seDeconnecter } from "@/lib/supabase";
import { dateFr, fcfa, formatTel } from "@/lib/calcul";
import { lienWhatsApp } from "@/lib/partage";
import { PRIX } from "@/lib/premium";

interface Demande {
  id: string;
  cree_le: string;
  reference: string;
  transaction: string;
  formule: "mensuel" | "annuel";
  statut: "en_verification" | "validee" | "refusee";
  nom: string | null;
  telephone: string | null;
  email: string | null;
  premium_jusquau: string | null;
}

export default function AdminPremium() {
  const [etat, setEtat] = useState<"chargement" | "connexion" | "refuse" | "pret">("chargement");
  const [liste, setListe] = useState<Demande[]>([]);
  const [message, setMessage] = useState("");
  const [occupe, setOccupe] = useState<string | null>(null);

  const charger = useCallback(async () => {
    const c = sb();
    if (!c) return;
    const { data: s } = await c.auth.getSession();
    if (!s.session) return setEtat("connexion");
    const { data: admin } = await c.rpc("est_admin");
    if (!admin) return setEtat("refuse");
    const { data, error } = await c.rpc("demandes_a_traiter");
    if (error) return setMessage("Liste indisponible. Réessayez.");
    setListe(data as Demande[]);
    setEtat("pret");
  }, []);

  useEffect(() => {
    if (compteBranche) void charger();
  }, [charger]);

  async function traiter(d: Demande, accepter: boolean) {
    let motif: string | null = null;
    if (!accepter) {
      motif = window.prompt("Motif du refus (le pro le verra) :", "Transfert introuvable");
      if (motif === null) return;
    }
    setOccupe(d.id);
    const { data, error } = await sb()!.rpc("traiter_demande_premium", { p_id: d.id, p_accepter: accepter, p_motif: motif });
    setOccupe(null);
    if (error) return setMessage(error.message);
    setMessage(accepter ? `Premium activé pour ${d.nom ?? "ce pro"} jusqu'au ${dateFr(String(data).slice(0, 10))}.` : "Demande refusée.");
    void charger();
  }

  if (!compteBranche) return <><Entete titre="Équipe · Premium" retour={false} /><main className="page sans-nav"><p>Le compte en ligne n&apos;est pas branché sur ce serveur (voir le guide).</p></main></>;

  const enAttente = liste.filter((d) => d.statut === "en_verification");
  const traitees = liste.filter((d) => d.statut !== "en_verification");

  return (
    <>
      <Entete titre="Équipe · Premium" retour={false} droite={etat === "pret" ? <button className="icone-btn" aria-label="Se déconnecter" onClick={async () => { await seDeconnecter(); setEtat("connexion"); }}><LogOut size={20} /></button> : undefined} />
      <main className="page sans-nav" style={{ maxWidth: 760, margin: "0 auto", width: "100%" }}>
        {etat === "chargement" && <p>Chargement…</p>}
        {etat === "connexion" && (
          <div className="carte colonne">
            <h2>Connexion de l&apos;équipe</h2>
            <ConnexionCode canalDepart="email" onConnecte={() => charger()} />
          </div>
        )}
        {etat === "refuse" && (
          <div className="carte orange colonne">
            <p style={{ margin: 0 }}>Ce compte ne fait pas partie de l&apos;équipe ServiLink.</p>
            <button className="btn btn-secondaire" onClick={async () => { await seDeconnecter(); setEtat("connexion"); }}>Changer de compte</button>
          </div>
        )}
        {etat === "pret" && (
          <>
            {message && <div className="carte ciel">{message}</div>}
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <h2 className="section-titre" style={{ margin: 0 }}>À vérifier ({enAttente.length})</h2>
              <button className="icone-btn" aria-label="Actualiser" onClick={() => void charger()}><RefreshCw size={20} /></button>
            </div>
            {enAttente.length === 0 && <p className="petit">Aucune demande en attente.</p>}
            {enAttente.map((d) => (
              <div key={d.id} className="carte colonne" style={{ gap: 8 }}>
                <div style={{ display: "flex", justifyContent: "space-between", gap: 8 }}>
                  <b>{d.nom || "Atelier sans nom"}</b>
                  <span className="petit">{dateFr(d.cree_le.slice(0, 10))} {d.cree_le.slice(11, 16)}</span>
                </div>
                <div className="petit">
                  Formule {d.formule} · <b>{fcfa(PRIX[d.formule])} F CFA</b> attendus<br />
                  Identifiant de transaction : <b>{d.transaction}</b><br />
                  Référence : <b>{d.reference}</b>
                  {d.telephone && <><br />Téléphone : {formatTel(d.telephone).startsWith("+") ? "" : "+228 "}{formatTel(d.telephone)}</>}
                  {d.email && <><br />E-mail : {d.email}</>}
                  {d.premium_jusquau && new Date(d.premium_jusquau) > new Date() && <><br />Déjà Premium jusqu&apos;au {dateFr(d.premium_jusquau.slice(0, 10))} (la durée s&apos;ajoute)</>}
                </div>
                <div style={{ display: "flex", gap: 8 }}>
                  <button className="btn btn-principal" disabled={occupe === d.id} onClick={() => void traiter(d, true)}><Check size={18} /> Valider</button>
                  <button className="btn btn-secondaire" disabled={occupe === d.id} onClick={() => void traiter(d, false)}><X size={18} /> Refuser</button>
                </div>
                {d.telephone && (
                  <a className="btn btn-lien" href={lienWhatsApp(d.telephone, `Bonjour ${d.nom ?? ""}, ici l'équipe ServiLink à propos de votre paiement Premium (réf. ${d.reference}).`)} target="_blank" rel="noopener">
                    <MessageCircle size={16} /> Écrire au pro sur WhatsApp
                  </a>
                )}
              </div>
            ))}
            {traitees.length > 0 && <h2 className="section-titre">Déjà traitées</h2>}
            {traitees.map((d) => (
              <div key={d.id} className="ligne-lien" style={{ cursor: "default" }}>
                <span className="txt"><span className="titre">{d.nom || "Atelier sans nom"} · {d.formule}</span><br /><span className="sous">{d.transaction} · {dateFr(d.cree_le.slice(0, 10))}</span></span>
                <span className="petit" style={{ color: d.statut === "validee" ? "var(--vert)" : "var(--orange)" }}>{d.statut === "validee" ? "Validée" : "Refusée"}</span>
              </div>
            ))}
          </>
        )}
      </main>
    </>
  );
}
