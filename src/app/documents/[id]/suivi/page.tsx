"use client";
import { useState } from "react";
import { Camera, Check, MessageCircle, Plus } from "lucide-react";
import { Entete, Champ, lireImage, useToast } from "@/components/ui";
import { Garde } from "@/components/garde";
import { useDoc } from "@/components/useDoc";
import { enregistrerDocument, uid } from "@/lib/store";
import { lienWhatsApp } from "@/lib/partage";

const ETAPES_TRAVAUX = ["Préparation", "En cours", "Terminé"];
const ETAPES_LIVRAISON = ["Préparé", "En route", "Livré"];

function quand(iso: string) {
  const d = new Date(iso);
  return `${d.toLocaleDateString("fr-FR")} · ${d.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })}`;
}

export default function Suivi() {
  return <Garde><Ecran /></Garde>;
}

function Ecran() {
  const { doc, atelier } = useDoc();
  const [ajout, setAjout] = useState(false);
  const [mode, setMode] = useState<"travaux" | "livraison">("travaux");
  const [etape, setEtape] = useState("");
  const [note, setNote] = useState("");
  const [photo, setPhoto] = useState<string>();
  const [toast, montrer] = useToast();
  if (!doc) return null;
  const etapes = mode === "travaux" ? ETAPES_TRAVAUX : ETAPES_LIVRAISON;

  function ajouter() {
    if (!doc || !etape) return;
    try {
      enregistrerDocument({ ...doc, suivi: [...doc.suivi, { id: uid(), etape, le: new Date().toISOString(), note: note.trim() || undefined, photo }] });
      setAjout(false); setEtape(""); setNote(""); setPhoto(undefined);
    } catch (e) { montrer((e as Error).message); }
  }

  const dernier = doc.suivi[doc.suivi.length - 1];
  const message = dernier ? `Bonjour ${doc.client.nom}, point sur vos travaux (${doc.objet || doc.numero}) : ${dernier.etape}${dernier.note ? `. ${dernier.note}` : ""}.\n${atelier.nom}` : "";

  return (
    <>
      <Entete titre="Suivi des travaux" />
      <main className="page sans-nav">
        {doc.suivi.length === 0 && !ajout && <div className="vide"><b>Aucune mise à jour</b><span>Ajoutez une étape avec une photo pour rassurer votre client.</span></div>}
        <div className="suivi carte">
          {doc.suivi.map((s) => (
            <div key={s.id} className="pas">
              <span className="rond"><Check size={16} /></span>
              <div style={{ flex: 1 }}><b>{s.etape}</b><br /><span className="petit">{quand(s.le)}</span>{s.note && <p style={{ margin: "4px 0 0", fontSize: 14 }}>{s.note}</p>}</div>
              {s.photo && <img src={s.photo} alt={`Photo : ${s.etape}`} />}
            </div>
          ))}
          {doc.suivi.length === 0 && etapes.map((e) => <div key={e} className="pas"><span className="rond vide" /><div><b style={{ color: "var(--texte-2)" }}>{e}</b></div></div>)}
        </div>

        {ajout ? (
          <div className="carte colonne">
            <div className="onglets">{(["travaux", "livraison"] as const).map((m) => <button key={m} className={`onglet${mode === m ? " actif" : ""}`} onClick={() => { setMode(m); setEtape(""); }}>{m === "travaux" ? "Travaux" : "Livraison"}</button>)}</div>
            <div className="puces">{etapes.map((e) => <button key={e} className="puce" aria-pressed={etape === e} style={etape === e ? { borderColor: "var(--bleu)", background: "var(--bleu-ciel)", color: "var(--bleu)", fontWeight: 600 } : undefined} onClick={() => setEtape(e)}>{e}</button>)}</div>
            <Champ label="Ou une autre étape"><input className="input" value={etapes.includes(etape) ? "" : etape} onChange={(e) => setEtape(e.target.value)} placeholder="Ex. : Première couche terminée" /></Champ>
            <Champ label="Note (facultatif)"><textarea className="textarea" value={note} onChange={(e) => setNote(e.target.value)} /></Champ>
            <label className="zone-image" style={{ cursor: "pointer", minHeight: 110 }}>
              {photo ? <img src={photo} alt="Photo de l'étape" /> : <span><Camera size={26} /><br />Ajouter une photo</span>}
              <input type="file" accept="image/*" capture="environment" className="sr" onChange={async (e) => { const f = e.target.files?.[0]; if (f) setPhoto(await lireImage(f, 800, 0.72)); }} />
            </label>
            <button className="btn btn-principal" onClick={ajouter} disabled={!etape}>Enregistrer l&apos;étape</button>
          </div>
        ) : (
          <button className="btn btn-secondaire" onClick={() => setAjout(true)}><Plus size={18} /> Ajouter une étape</button>
        )}
        {dernier && !ajout && <a className="btn btn-principal mt-auto" href={lienWhatsApp(doc.client.telephone, message)} target="_blank" rel="noopener noreferrer"><MessageCircle size={20} /> Partager la mise à jour</a>}
      </main>
      {toast}
    </>
  );
}
