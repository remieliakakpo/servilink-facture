"use client";
import Link from "next/link";
import { ChevronRight, CircleHelp, Crown, Building2, Package, Settings, FileSpreadsheet, Info } from "lucide-react";
import { Entete } from "@/components/ui";
import { Garde } from "@/components/garde";
import { RetourSaisie } from "@/components/saisie-en-cours";
import { compteBranche } from "@/lib/supabase";
import { estPremium, useDonnees, dicteesRestantes, DICTEES_GRATUITES } from "@/lib/store";
import { dateFr, formatTel } from "@/lib/calcul";
import { exporterExcel } from "@/lib/excel";

export default function Profil() {
  return <Garde><Ecran /></Garde>;
}

function Ecran() {
  const { atelier, documents } = useDonnees();
  const a = atelier!;
  const premium = estPremium(a);
  const initiales = a.nom.split(/\s+/).filter(Boolean).slice(0, 2).map((m) => m[0]?.toUpperCase()).join("");
  const restantes = dicteesRestantes();

  const Ligne = ({ href, Icone, titre, sous }: { href: string; Icone: typeof Settings; titre: string; sous?: string }) => (
    <Link href={href} className="ligne-lien"><span className="pastille"><Icone size={20} /></span><span className="txt"><span className="titre">{titre}</span>{sous && <><br /><span className="sous">{sous}</span></>}</span><ChevronRight size={20} color="var(--texte-2)" /></Link>
  );

  return (
    <>
      <Entete titre="Mon profil" retour={false} clair droite={<span />} />
      <main className="page">
        <RetourSaisie />
        <div className="centre" style={{ paddingTop: 4, gap: 6 }}>
          {a.logo && premium ? <img src={a.logo} alt="" style={{ width: 84, height: 84, objectFit: "contain", borderRadius: 42, background: "#fff" }} /> :
            <div style={{ width: 84, height: 84, borderRadius: 42, background: "var(--bleu)", color: "#fff", display: "grid", placeItems: "center", fontSize: 30, fontWeight: 800 }}>{initiales || "SL"}</div>}
          <b style={{ fontSize: 18 }}>{a.nom}</b>
          <span className="petit">{a.metier}{a.quartier ? ` · ${a.quartier}` : ""}{a.telephone ? ` · ${formatTel(a.telephone)}` : ""}</span>
          {premium ? <span className="statut orange"><Crown size={14} /> Premium jusqu&apos;au {dateFr(a.premiumJusquau!)}</span> : <span className="statut gris">Version gratuite · {restantes} dictée{restantes > 1 ? "s" : ""} sur {DICTEES_GRATUITES} ce mois</span>}
        </div>
        <Ligne href="/profil/identite" Icone={Building2} titre="Identité de mon entreprise" sous="Logo, cachet, signature, NIF" />
        <Ligne href="/catalogue" Icone={Package} titre="Mon catalogue" sous="Articles et prix habituels" />
        <Ligne href="/premium" Icone={Crown} titre="Mon abonnement" sous={premium ? `Actif jusqu'au ${dateFr(a.premiumJusquau!)}` : a.premiumDemande?.statut === "en_verification" ? "Paiement en cours de vérification" : "Passer en Premium"} />
        <Ligne href="/profil/parametres" Icone={Settings} titre="Paramètres des documents" sous="TVA, mentions, conditions" />
        {premium && documents.length > 0 && (
          <button className="ligne-lien" onClick={() => exporterExcel(documents)}><span className="pastille verte"><FileSpreadsheet size={20} /></span><span className="txt"><span className="titre">Exporter en Excel</span><br /><span className="sous">Tous mes documents</span></span></button>
        )}
        <Ligne href="/aide" Icone={CircleHelp} titre="Aide et support" />
        <p className="petit txt-centre"><Info size={13} style={{ verticalAlign: -2 }} /> {compteBranche ? "Vos documents sont sauvegardés sur votre compte (Paramètres)." : "Vos documents sont enregistrés sur ce téléphone."}</p>
      </main>
      
    </>
  );
}
