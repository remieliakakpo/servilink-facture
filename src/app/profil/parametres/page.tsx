"use client";
import Link from "next/link";
import { useState } from "react";
import { Crown } from "lucide-react";
import { Entete, Champ, useToast } from "@/components/ui";
import { Garde } from "@/components/garde";
import { CarteCompte } from "@/components/compte";
import { estPremium, modifierAtelier, useDonnees } from "@/lib/store";

export default function Parametres() {
  return <Garde><Ecran /></Garde>;
}

function Ecran() {
  const { atelier } = useDonnees();
  const a = atelier!;
  const [conditions, setConditions] = useState(a.conditions ?? "");
  const [toast, montrer] = useToast();
  const premium = estPremium(a);

  return (
    <>
      <Entete titre="Paramètres" />
      <main className="page sans-nav">
        <CarteCompte />
        <label className="ligne-lien" style={{ cursor: a.nif ? "pointer" : "default" }}>
          <span className="txt"><span className="titre">TVA 18 %</span><br /><span className="sous">{a.nif ? "Ajoutée par défaut aux nouveaux documents" : "Ajoutez d'abord votre NIF dans Identité de mon entreprise"}</span></span>
          <input type="checkbox" disabled={!a.nif} checked={a.tvaActive} onChange={(e) => { modifierAtelier({ tvaActive: e.target.checked }); montrer(e.target.checked ? "TVA activée." : "TVA désactivée."); }} style={{ width: 24, height: 24 }} />
        </label>
        <p className="aide">La plupart des artisans ne facturent pas la TVA. Activez-la seulement si votre entreprise y est soumise.</p>

        <label className="ligne-lien" style={{ cursor: premium ? "pointer" : "default" }}>
          <span className="txt"><span className="titre">Afficher la mention ServiLink</span><br /><span className="sous">{premium ? "« Fait avec ServiLink » en bas des documents" : "Retirer la mention est inclus dans Premium"}</span></span>
          <input type="checkbox" disabled={!premium} checked={!premium || a.mentionServiLink} onChange={(e) => modifierAtelier({ mentionServiLink: e.target.checked })} style={{ width: 24, height: 24 }} />
        </label>
        {!premium && <Link href="/premium" className="btn btn-lien"><Crown size={16} /> Découvrir Premium</Link>}

        <Champ label="Conditions ou mentions en bas des documents" aide="Ex. : Les matériaux restent la propriété de l'atelier jusqu'au paiement complet.">
          <textarea className="textarea" value={conditions} onChange={(e) => setConditions(e.target.value)} maxLength={400} />
        </Champ>
        <button className="btn btn-principal" onClick={() => { modifierAtelier({ conditions: conditions.trim() || undefined }); montrer("Enregistré."); }}>Enregistrer</button>
      </main>
      {toast}
    </>
  );
}
