"use client";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Entete, Etapes, Champ } from "@/components/ui";
import { ICONES } from "@/components/icones-metier";
import { METIERS, chercherMetiers } from "@/lib/metiers";
import { Search } from "lucide-react";
import { enregistrerAtelier, useDonnees } from "@/lib/store";

export default function MonAtelier() {
  const router = useRouter();
  const { atelier } = useDonnees();
  const [etape, setEtape] = useState(1);
  const [metier, setMetier] = useState("");
  const [autreMetier, setAutreMetier] = useState("");
  const [recherche, setRecherche] = useState("");
  const suggestions = chercherMetiers(recherche);
  const dansGrille = METIERS.some((m) => m.nom === metier);
  const [nom, setNom] = useState("");
  const [quartier, setQuartier] = useState("");

  useEffect(() => { if (atelier) router.replace("/"); }, [atelier, router]);

  function terminer(passer = false) {
    const tel = sessionStorage.getItem("servilink-tel") ?? "";
    const m = metier === "Autre" && autreMetier.trim() ? autreMetier.trim() : metier || "Autre";
    enregistrerAtelier({
      nom: nom.trim() || "Mon atelier",
      metier: m,
      quartier: quartier.trim(),
      telephone: tel,
      tvaActive: false,
      mentionServiLink: true,
    });
    router.replace("/");
  }

  return (
    <>
      <Entete titre="Mon atelier" retour={etape > 1} droite={<span />} onRetour={() => setEtape((e) => Math.max(1, e - 1))} />
      <main className="page sans-nav">
        <Etapes n={etape} />
        {etape === 1 && (
          <>
            <h2 className="txt-centre" style={{ margin: "6px 0 0", fontSize: 19 }}>Quel est votre métier ?</h2>
            <div className="grille-metiers">
              {METIERS.map((m) => {
                const I = ICONES[m.icone];
                return (
                  <button key={m.id} type="button" className={`metier${metier === m.nom ? " choisi" : ""}`} onClick={() => { setMetier(m.nom); setRecherche(""); }} aria-pressed={metier === m.nom}>
                    <I size={28} /><span>{m.nom}</span>
                  </button>
                );
              })}
            </div>
            <div className="recherche-metier">
              <Search size={18} aria-hidden />
              <input className="input" value={recherche} placeholder="Autre métier ? Ex. : avocat, informaticien" aria-label="Rechercher mon métier"
                onChange={(e) => { setRecherche(e.target.value); if (!dansGrille || metier === "Autre") setMetier(""); }} />
            </div>
            {recherche.trim() && metier !== recherche && (
              <div className="suggestions-metier">
                {suggestions.map((m) => (
                  <button key={m.id} type="button" className="puce-metier" onClick={() => { setMetier(m.nom); setRecherche(m.nom); }}>{m.nom}</button>
                ))}
                <button type="button" className="puce-metier libre" onClick={() => { setMetier("Autre"); setAutreMetier(recherche.trim()); setRecherche(recherche.trim()); }}>
                  Utiliser « {recherche.trim()} »
                </button>
              </div>
            )}
            {metier && !dansGrille && <p className="petit txt-centre" style={{ margin: 0 }}>Métier choisi : <b>{metier === "Autre" ? autreMetier : metier}</b></p>}
            {metier === "Autre" && !recherche && (
              <Champ label="Votre métier"><input className="input" value={autreMetier} onChange={(e) => setAutreMetier(e.target.value)} placeholder="Ex. : staffeur, vitrier, traiteur" /></Champ>
            )}
            <button className="btn btn-principal mt-auto" disabled={!metier && !recherche.trim()} onClick={() => {
              if (!metier && recherche.trim()) { setMetier("Autre"); setAutreMetier(recherche.trim()); }
              setEtape(2);
            }}>Continuer</button>
          </>
        )}
        {etape === 2 && (
          <>
            <h2 className="txt-centre" style={{ margin: "6px 0 0", fontSize: 19 }}>Le nom de votre atelier</h2>
            <p className="petit txt-centre" style={{ margin: 0 }}>Il apparaîtra en haut de vos devis et factures.</p>
            <Champ label="Nom de l'atelier ou de la boutique"><input className="input" autoFocus value={nom} onChange={(e) => setNom(e.target.value)} placeholder="Ex. : Atelier du Progrès" maxLength={60} /></Champ>
            <button className="btn btn-principal mt-auto" disabled={!nom.trim()} onClick={() => setEtape(3)}>Continuer</button>
          </>
        )}
        {etape === 3 && (
          <>
            <h2 className="txt-centre" style={{ margin: "6px 0 0", fontSize: 19 }}>Où êtes-vous ?</h2>
            <Champ label="Quartier et ville"><input className="input" autoFocus value={quartier} onChange={(e) => setQuartier(e.target.value)} placeholder="Ex. : Agoè, Lomé" maxLength={60} /></Champ>
            <p className="aide">Logo, cachet, signature et NIF peuvent être ajoutés plus tard dans Profil.</p>
            <button className="btn btn-principal mt-auto" onClick={() => terminer()}>Terminer</button>
            <button className="btn btn-lien" onClick={() => terminer(true)}>Plus tard</button>
          </>
        )}
      </main>
    </>
  );
}
