"use client";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import Link from "next/link";
import { CircleCheck, Mic, Pencil, User, Wrench, Wallet, TriangleAlert } from "lucide-react";
import { Entete } from "@/components/ui";
import { Garde } from "@/components/garde";
import { Guide } from "@/components/guide";
import { apprendreArticles, ecrireBrouillon, enregistrerDocument, lireBrouillon, type Brouillon } from "@/lib/store";
import { fcfa, formatTel, totaux } from "@/lib/calcul";
import { questionsRestantes } from "@/lib/conversion";
import { LE } from "@/components/statut";
import { RappelProfil } from "@/components/saisie-en-cours";
import { useDonnees } from "@/lib/store";

export default function Verifier() {
  return <Garde><Ecran /></Garde>;
}

function Ecran() {
  const router = useRouter();
  const [b, setB] = useState<Brouillon | null>(null);
  const [pret, setPret] = useState(false);
  const { atelier } = useDonnees();

  useEffect(() => { setB(lireBrouillon()); setPret(true); }, []);
  useEffect(() => { if (pret && !b) router.replace("/"); }, [pret, b, router]);
  if (!b) return null;

  const { doc } = b;
  const t = totaux(doc);
  const questions = questionsRestantes(doc, b.questions ?? []);
  const manqueBloquant = doc.lignes.length === 0 || !doc.client.nom.trim() || doc.lignes.some((l) => !l.prixUnitaire || !l.quantite);

  function creer() {
    const final = enregistrerDocument({ ...doc });
    apprendreArticles(final);
    ecrireBrouillon(null);
    router.replace(`/documents/${final.id}/apercu`);
  }

  return (
    <>
      <Entete titre={`Vérifier ${LE[doc.type]}`} />
      <main className="page sans-nav">
        {questions.length === 0 && !manqueBloquant ? (
          <div className="carte verte" style={{ display: "flex", gap: 12, alignItems: "center" }}>
            <CircleCheck size={36} color="var(--vert)" />
            <div><b>Tout est correct ?</b><br /><span className="petit">Vous pouvez maintenant créer {{ devis: "votre devis", facture: "votre facture", recu: "votre reçu" }[doc.type]}.</span></div>
          </div>
        ) : (
          <div className="carte orange colonne" style={{ gap: 10 }} data-guide="manque">
            <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
              <TriangleAlert size={28} color="var(--orange)" />
              <b>{questions.length > 1 ? `${questions.length} informations sont manquantes :` : "Une information est manquante :"}</b>
            </div>
            {(questions.length ? questions : [{ champ: "x", question: doc.lignes.length ? "Il manque un prix ou une quantité." : "Aucun article compris." }]).map((q, i) => (
              <div key={i} className="question"><span style={{ width: 8, height: 8, borderRadius: 4, background: "var(--orange)", flex: "none" }} />{q.question}</div>
            ))}
            <Link href="/dicter?complement=1" className="btn btn-principal"><Mic size={20} /> Parler à nouveau</Link>
          </div>
        )}

        <Link href="/nouveau?brouillon=1&etape=1" className="ligne-lien">
          <span className="pastille"><User size={20} /></span>
          <span className="txt"><span className="sous">Client</span><br /><span className="titre">{doc.client.nom || <i style={{ color: "var(--orange)" }}>Nom à préciser</i>}</span><br /><span className="sous">{doc.client.telephone ? formatTel(doc.client.telephone) : "Téléphone à préciser"}</span></span>
          <Pencil size={18} color="var(--bleu)" />
        </Link>

        <Link href="/nouveau?brouillon=1&etape=2" className="ligne-lien" style={{ alignItems: "flex-start" }} data-guide="corriger">
          <span className="pastille"><Wrench size={20} /></span>
          <span className="txt">
            <span className="sous">Travaux</span><br />
            {doc.objet && <><span className="titre">{doc.objet}</span><br /></>}
            {doc.lignes.map((l) => (
              <span key={l.id} className="sous" style={{ display: "block" }}>
                • {l.designation} : {l.quantite ? `${fcfa(l.quantite)} ${l.unite}` : <b style={{ color: "var(--orange)" }}>quantité ?</b>} × {l.prixUnitaire ? `${fcfa(l.prixUnitaire)}\u00a0F` : <b style={{ color: "var(--orange)" }}>prix ?</b>}
              </span>
            ))}
          </span>
          <Pencil size={18} color="var(--bleu)" />
        </Link>

        <Link href="/nouveau?brouillon=1&etape=3" className="ligne-lien">
          <span className="pastille"><Wallet size={20} /></span>
          <span className="txt">
            <span className="sous">Paiement</span><br />
            <span className="titre">{doc.avancePct ? `Avance : ${doc.avancePct} % (${fcfa(t.avance)}\u00a0F)` : "Pas d'avance"}</span>
            {(doc.delai || doc.moyenPaiement) && <><br /><span className="sous">{[doc.delai && `Délai : ${doc.delai}`, doc.moyenPaiement].filter(Boolean).join(" · ")}</span></>}
          </span>
          <Pencil size={18} color="var(--bleu)" />
        </Link>

        <div className="carte ciel txt-centre">
          <span className="petit">Total{doc.tva ? " TTC" : ""}</span>
          <div className="gros-montant" style={{ color: "var(--bleu)" }}>{fcfa(t.total)} F CFA</div>
          {t.remise > 0 && <span className="petit">Remise de {fcfa(t.remise)} F déduite</span>}
        </div>

        {atelier && <RappelProfil a={atelier} type={doc.type} />}
        {b.texte && (
          <details className="petit">
            <summary>Ce que vous avez dit</summary>
            <p style={{ whiteSpace: "pre-wrap" }}>{b.texte}</p>
          </details>
        )}

        <button className="btn btn-action mt-auto" onClick={creer} disabled={doc.lignes.length === 0} data-guide="creer">Créer {LE[doc.type]}</button>
        {manqueBloquant && doc.lignes.length > 0 && <p className="aide txt-centre">Vous pouvez créer le document maintenant et compléter plus tard.</p>}
      </main>
      <Guide id="verifier" etapes={[
        { cible: "manque", titre: "En orange : ce qui manque", texte: "Touchez « Parler à nouveau » et dites seulement l'information demandée. Le reste du devis est gardé." },
        { cible: "corriger", titre: "Corrigez d'un toucher", texte: "Touchez une carte (client, travaux, paiement) pour modifier un nom, une quantité ou un prix." },
        { cible: "creer", titre: "Tout est bon ?", texte: "Créez le document : vous verrez l'aperçu avant de l'envoyer." },
      ]} />
    </>
  );
}
