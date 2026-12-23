"use client";
// Page ouverte par le client depuis le lien WhatsApp : il voit le document et peut accepter le devis, sans compte.
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { CheckCircle2, Download, MessageCircle } from "lucide-react";
import { Logo } from "@/components/ui";
import { Feuille } from "@/components/feuille";
import { NOMS_TYPE } from "@/components/statut";
import type { Atelier, Document } from "@/lib/types";
import { dateFr, fcfa, totaux } from "@/lib/calcul";
import { lienWhatsApp, telecharger } from "@/lib/partage";
import { nomFichier } from "@/lib/rendu";
import { compteBranche, sb } from "@/lib/supabase";
import { SITE_URL } from "@/lib/site";

interface Partage {
  document: Document;
  atelier: Atelier;
  accepte_le: string | null;
  accepte_par: string | null;
}

export default function PageClient() {
  const { jeton } = useParams<{ jeton: string }>();
  const [p, setP] = useState<Partage | null | "introuvable">(null);
  const [nom, setNom] = useState("");
  const [confirmer, setConfirmer] = useState(false);
  const [occupe, setOccupe] = useState(false);
  const [erreur, setErreur] = useState("");

  useEffect(() => {
    if (!compteBranche) return setP("introuvable");
    sb()!
      .rpc("document_public", { p_jeton: jeton })
      .then(({ data, error }) => {
        if (error || !data) return setP("introuvable");
        const r = data as Partage;
        setP(r);
        setNom(r.document.client?.nom ?? "");
      });
  }, [jeton]);

  if (p === null) return <main className="page sans-nav"><div className="centre"><Logo grand /><p>Chargement…</p></div></main>;
  if (p === "introuvable")
    return (
      <main className="page sans-nav">
        <div className="centre"><Logo grand /><h2>Document introuvable</h2><p>Ce lien n&apos;est plus valable. Demandez un nouveau lien à l&apos;artisan.</p></div>
      </main>
    );

  const d = p.document;
  const a = p.atelier;
  const nomType = NOMS_TYPE[d.type].toLowerCase();
  const accepte = !!p.accepte_le;

  async function accepter() {
    if (!nom.trim()) return setErreur("Écrivez votre nom pour accepter.");
    setOccupe(true);
    const { data, error } = await sb()!.rpc("accepter_document", { p_jeton: jeton, p_nom: nom.trim() });
    setOccupe(false);
    if (error || !data) return setErreur("L'acceptation n'a pas pu être enregistrée. Réessayez.");
    setP({ ...(p as Partage), accepte_le: new Date().toISOString(), accepte_par: nom.trim(), document: { ...d, statut: "accepte" } });
    setConfirmer(false);
  }

  async function pdf() {
    const { genererPDF } = await import("@/lib/pdf");
    telecharger(genererPDF(d, a), nomFichier(d));
  }

  return (
    <>
      <header className="entete clair" style={{ justifyContent: "center", display: "flex" }}><a href={SITE_URL} target="_blank" rel="noopener" aria-label="ServiLink"><Logo /></a></header>
      <main className="page sans-nav">
        <div>
          <p className="petit" style={{ margin: 0 }}>{a.nom} vous a envoyé</p>
          <h1 style={{ margin: "2px 0 0", fontSize: 21, fontWeight: 800 }}>Votre {nomType} N° {d.numero} · {fcfa(d.type === "recu" ? totaux(d).paye : totaux(d).total)} F CFA</h1>
        </div>

        {accepte && (
          <div className="carte verte" style={{ display: "flex", gap: 10, alignItems: "center" }}>
            <CheckCircle2 size={28} color="var(--vert)" />
            <div><b>Devis accepté</b><br /><span className="petit">le {dateFr(p.accepte_le!.slice(0, 10))}{p.accepte_par ? ` par ${p.accepte_par}` : ""}</span></div>
          </div>
        )}

        <Feuille d={d} a={a} />

        {d.type === "devis" && !accepte && !confirmer && (
          <button className="btn btn-action" onClick={() => setConfirmer(true)}><CheckCircle2 size={20} /> Accepter le devis</button>
        )}
        {confirmer && (
          <div className="carte ciel colonne">
            <label className="champ">
              <span className="etiquette">Votre nom</span>
              <input className="input" value={nom} autoFocus onChange={(e) => { setNom(e.target.value); setErreur(""); }} maxLength={120} />
              {erreur && <p className="erreur-champ">{erreur}</p>}
            </label>
            <p className="petit" style={{ margin: 0 }}>En acceptant, vous donnez votre accord pour ce devis de {fcfa(totaux(d).total)} F CFA. {a.nom} est prévenu.</p>
            <button className="btn btn-action" disabled={occupe} onClick={() => void accepter()}>{occupe ? "Enregistrement…" : "Je confirme mon accord"}</button>
            <button className="btn btn-lien" onClick={() => setConfirmer(false)}>Annuler</button>
          </div>
        )}

        <button className="btn btn-secondaire" onClick={() => void pdf()}><Download size={18} /> Télécharger le PDF</button>
        {a.telephone && (
          <a className="btn btn-wa" href={lienWhatsApp(a.telephone, `Bonjour, à propos du ${nomType} N° ${d.numero}.`)} target="_blank" rel="noopener">
            <MessageCircle size={20} /> Écrire à {a.nom}
          </a>
        )}
      </main>
    </>
  );
}
