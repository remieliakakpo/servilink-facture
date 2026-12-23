"use client";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { Entete, Etapes, Champ } from "@/components/ui";
import { Garde } from "@/components/garde";
import { EditeurLignes } from "@/components/lignes";
import { NOMS_TYPE, LE, UN } from "@/components/statut";
import { apprendreArticles, donnees, ecrireBrouillon, enregistrerDocument, lireBrouillon, nouveauDocument, useDonnees } from "@/lib/store";
import { fcfa, lireNombre, telValide, totaux } from "@/lib/calcul";
import { ChampTel } from "@/components/champ-tel";
import { RappelProfil } from "@/components/saisie-en-cours";
import { MOYENS, type Document } from "@/lib/types";

export default function Nouveau() {
  return <Garde><Suspense><Editeur /></Suspense></Garde>;
}

function Editeur() {
  const router = useRouter();
  const q = useSearchParams();
  const depuisBrouillon = q.get("brouillon") === "1";
  const idExistant = q.get("id");
  const { catalogue, clients, atelier } = useDonnees();
  const [etape, setEtape] = useState(Number(q.get("etape")) || 1);
  const [doc, setDoc] = useState<Document | null>(null);
  const [repris, setRepris] = useState(false);
  // Saisie en cours gardée sur le téléphone : on peut aller compléter son profil (cachet, logo…) et revenir.
  const cleEnCours = `servilink-saisie-${idExistant ?? "nouveau"}`;

  useEffect(() => {
    if (!depuisBrouillon) {
      try {
        const e = JSON.parse(localStorage.getItem(cleEnCours) || "null");
        if (e?.doc && (e.doc.client?.nom?.trim() || e.doc.lignes?.length)) {
          setDoc(e.doc);
          if (e.etape) setEtape(e.etape);
          setRepris(true);
          return;
        }
      } catch {}
    }
    if (depuisBrouillon) {
      const b = lireBrouillon();
      if (b) return setDoc(b.doc);
    }
    if (idExistant) {
      const d = donnees().documents.find((x) => x.id === idExistant);
      if (d) return setDoc(d);
    }
    setDoc(nouveauDocument());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [depuisBrouillon, idExistant]);

  useEffect(() => {
    if (!doc) return;
    if (depuisBrouillon) {
      const b = lireBrouillon();
      ecrireBrouillon({ ...(b ?? {}), doc });
    } else {
      localStorage.setItem(cleEnCours, JSON.stringify({ doc, etape }));
    }
  }, [doc, etape, depuisBrouillon, cleEnCours]);

  function recommencer() {
    localStorage.removeItem(cleEnCours);
    setRepris(false);
    setEtape(1);
    setDoc(idExistant ? donnees().documents.find((x) => x.id === idExistant) ?? nouveauDocument() : nouveauDocument());
  }

  if (!doc) return null;
  const maj = (p: Partial<Document>) => setDoc({ ...doc, ...p });
  const t = totaux(doc);
  const telOk = !doc.client.telephone || telValide(doc.client.telephone);

  function valider() {
    if (!doc) return;
    if (depuisBrouillon) {
      const b = lireBrouillon();
      ecrireBrouillon({ ...(b ?? {}), doc });
      router.replace("/verifier");
      return;
    }
    localStorage.removeItem(cleEnCours);
    const final = enregistrerDocument(doc);
    apprendreArticles(final);
    router.replace(idExistant ? `/documents/${final.id}` : `/documents/${final.id}/apercu`);
  }

  const titre = depuisBrouillon || idExistant ? `Modifier ${LE[doc.type]}` : `Créer ${UN[doc.type]}`;
  const suggestionsClients = clients.filter((c) => doc.client.nom.length >= 1 && c.nom.toLowerCase().includes(doc.client.nom.toLowerCase()) && c.nom !== doc.client.nom).slice(0, 3);

  return (
    <>
      <Entete titre={titre} onRetour={etape > 1 && !q.get("etape") ? () => setEtape(etape - 1) : undefined} />
      <main className="page sans-nav">
        {!q.get("etape") && <Etapes n={etape} />}
        {atelier && <RappelProfil a={atelier} type={doc.type} />}
        {repris && (
          <div className="carte ciel petit" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, padding: "10px 14px" }}>
            <span>Saisie en cours reprise.</span>
            <button className="lien-texte" onClick={recommencer}>Recommencer</button>
          </div>
        )}
        {etape === 1 && (
          <>
            {!idExistant && !depuisBrouillon && (
              <div className="onglets" role="tablist">
                {(["devis", "facture"] as const).map((ty) => (
                  <button key={ty} role="tab" aria-selected={doc.type === ty} className={`onglet${doc.type === ty ? " actif" : ""}`} onClick={() => maj({ type: ty })}>{NOMS_TYPE[ty]}</button>
                ))}
              </div>
            )}
            <h2 className="section-titre">Client</h2>
            <Champ label="Nom du client">
              <input className="input" value={doc.client.nom} onChange={(e) => maj({ client: { ...doc.client, nom: e.target.value } })} placeholder="Ex. : M. Amegnran" autoComplete="off" />
            </Champ>
            {suggestionsClients.length > 0 && (
              <div className="puces">
                {suggestionsClients.map((c) => <button key={c.id} className="puce" onClick={() => maj({ client: { nom: c.nom, telephone: c.telephone } })}>{c.nom}</button>)}
              </div>
            )}
            <Champ label="Téléphone du client" erreur={telOk ? undefined : "Numéro incomplet : vérifiez le pays et le nombre de chiffres"}>
              <ChampTel value={doc.client.telephone} onChange={(v) => maj({ client: { ...doc.client, telephone: v } })} />
            </Champ>
            <Champ label="Travaux ou objet">
              <input className="input" value={doc.objet} onChange={(e) => maj({ objet: e.target.value })} placeholder="Ex. : Peinture extérieure de la maison" />
            </Champ>
            <button className="btn btn-principal mt-auto" disabled={!telOk} onClick={() => (q.get("etape") ? valider() : setEtape(2))}>{q.get("etape") ? "Valider" : "Continuer"}</button>
          </>
        )}
        {etape === 2 && (
          <>
            <h2 className="section-titre">Articles et main-d&apos;œuvre</h2>
            <EditeurLignes lignes={doc.lignes} onChange={(lignes) => maj({ lignes })} catalogue={catalogue} surligner={depuisBrouillon} />
            <div className="total-bandeau"><span>Total</span><span>{fcfa(t.total)} F CFA</span></div>
            <button className="btn btn-principal" disabled={doc.lignes.length === 0} onClick={() => (q.get("etape") ? valider() : setEtape(3))}>{q.get("etape") ? "Valider" : "Continuer"}</button>
          </>
        )}
        {etape === 3 && (
          <>
            <h2 className="section-titre">Paiement</h2>
            <div className="grille-2">
              <Champ label="Remise (F CFA)"><input className="input" inputMode="numeric" value={doc.remise ? fcfa(doc.remise) : ""} onChange={(e) => maj({ remise: lireNombre(e.target.value) })} placeholder="0" /></Champ>
              <Champ label="Avance demandée (%)"><input className="input" inputMode="numeric" value={doc.avancePct || ""} onChange={(e) => maj({ avancePct: Math.min(100, lireNombre(e.target.value)) })} placeholder="Ex. : 60" /></Champ>
              <Champ label="Délai"><input className="input" value={doc.delai} onChange={(e) => maj({ delai: e.target.value })} placeholder="Ex. : 1 mois" /></Champ>
              <Champ label="Valable (jours)"><input className="input" inputMode="numeric" value={doc.validiteJours || ""} onChange={(e) => maj({ validiteJours: lireNombre(e.target.value) })} /></Champ>
            </div>
            <Champ label="Comment payer">
              <select className="select" value={doc.moyenPaiement} onChange={(e) => maj({ moyenPaiement: e.target.value })}>
                <option value="">À préciser</option>
                {MOYENS.filter((m) => m !== "Autre").map((m) => <option key={m}>{m}</option>)}
                {doc.moyenPaiement && !MOYENS.includes(doc.moyenPaiement as never) && <option>{doc.moyenPaiement}</option>}
              </select>
            </Champ>
            {donnees().atelier?.tvaActive && (
              <label className="ligne-lien" style={{ cursor: "pointer" }}>
                <span className="txt"><span className="titre">TVA 18 %</span><br /><span className="sous">Ajoutée au total</span></span>
                <input type="checkbox" checked={doc.tva} onChange={(e) => maj({ tva: e.target.checked })} style={{ width: 24, height: 24 }} />
              </label>
            )}
            <div className="carte ciel">
              <div className="flex-entre"><span>Sous-total</span><b>{fcfa(t.sousTotal)} F</b></div>
              {t.remise > 0 && <div className="flex-entre"><span>Remise</span><b>− {fcfa(t.remise)} F</b></div>}
              {t.tva > 0 && <div className="flex-entre"><span>TVA 18 %</span><b>{fcfa(t.tva)} F</b></div>}
              <div className="flex-entre bleu" style={{ fontSize: 18, marginTop: 6 }}><span className="gras">Total</span><b>{fcfa(t.total)} F CFA</b></div>
              {t.avance > 0 && <div className="flex-entre petit"><span>Avance</span><span>{fcfa(t.avance)} F</span></div>}
            </div>
            <button className="btn btn-action mt-auto" onClick={valider}>{depuisBrouillon || q.get("etape") ? "Valider" : idExistant ? "Enregistrer" : `Créer ${LE[doc.type]}`}</button>
          </>
        )}
      </main>
    </>
  );
}
