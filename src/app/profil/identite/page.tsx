"use client";
import Link from "next/link";
import { useState } from "react";
import { Building2, Crown, ImagePlus, PenLine, Pencil, Stamp } from "lucide-react";
import { Entete, Champ, lireImage, useToast } from "@/components/ui";
import { Garde } from "@/components/garde";
import { RetourSaisie } from "@/components/saisie-en-cours";
import { ZoneSignature } from "@/components/signature";
import { estPremium, modifierAtelier, useDonnees } from "@/lib/store";
import { ChampTel } from "@/components/champ-tel";
import type { Atelier } from "@/lib/types";

export default function Identite() {
  return <Garde><Ecran /></Garde>;
}

function Ecran() {
  const { atelier } = useDonnees();
  const a = atelier!;
  const premium = estPremium(a);
  const [editionInfos, setEditionInfos] = useState(false);
  const [signer, setSigner] = useState(false);
  const [infos, setInfos] = useState<Partial<Atelier>>({ nom: a.nom, metier: a.metier, quartier: a.quartier, telephone: a.telephone, nif: a.nif ?? "", rccm: a.rccm ?? "", adresse: a.adresse ?? "", email: a.email ?? "" });
  const [toast, montrer] = useToast();

  const enregistrer = (p: Partial<Atelier>, msg = "Enregistré.") => {
    try { modifierAtelier(p); montrer(msg); } catch (e) { montrer((e as Error).message); }
  };
  const choisirImage = (champ: "logo" | "cachet" | "signature") => async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (f) enregistrer({ [champ]: await lireImage(f, 500, 0.85) });
  };

  if (signer) {
    return (
      <>
        <Entete titre="Signature" onRetour={() => setSigner(false)} />
        <main className="page sans-nav"><ZoneSignature onAnnuler={() => setSigner(false)} onValider={(png) => { enregistrer({ signature: png }, "Signature enregistrée."); setSigner(false); }} /></main>
        {toast}
      </>
    );
  }

  if (editionInfos) {
    return (
      <>
        <Entete titre="Informations" onRetour={() => setEditionInfos(false)} />
        <main className="page sans-nav">
          <Champ label="Nom de l'atelier"><input className="input" value={infos.nom} onChange={(e) => setInfos({ ...infos, nom: e.target.value })} /></Champ>
          <div className="grille-2">
            <Champ label="Métier"><input className="input" value={infos.metier} onChange={(e) => setInfos({ ...infos, metier: e.target.value })} /></Champ>
            <Champ label="Téléphone / WhatsApp"><ChampTel value={infos.telephone ?? ""} onChange={(v) => setInfos({ ...infos, telephone: v })} /></Champ>
          </div>
          <Champ label="Quartier et ville"><input className="input" value={infos.quartier} onChange={(e) => setInfos({ ...infos, quartier: e.target.value })} /></Champ>
          <Champ label="Adresse (facultatif)"><input className="input" value={infos.adresse} onChange={(e) => setInfos({ ...infos, adresse: e.target.value })} /></Champ>
          <div className="grille-2">
            <Champ label="NIF (facultatif)"><input className="input" value={infos.nif} onChange={(e) => setInfos({ ...infos, nif: e.target.value })} /></Champ>
            <Champ label="RCCM (facultatif)"><input className="input" value={infos.rccm} onChange={(e) => setInfos({ ...infos, rccm: e.target.value })} /></Champ>
          </div>
          <Champ label="E-mail (facultatif)"><input className="input" type="email" value={infos.email} onChange={(e) => setInfos({ ...infos, email: e.target.value })} /></Champ>
          <button className="btn btn-principal mt-auto" disabled={!infos.nom?.trim()} onClick={() => { enregistrer({ ...infos, nom: infos.nom!.trim() }); setEditionInfos(false); }}>Enregistrer</button>
        </main>
        {toast}
      </>
    );
  }

  const details = [a.adresse && `Adresse : ${a.adresse}`, a.quartier && `Quartier : ${a.quartier}`, a.rccm && `RCCM : ${a.rccm}`, a.nif && `NIF : ${a.nif}`, a.email && `E-mail : ${a.email}`].filter(Boolean) as string[];

  return (
    <>
      <Entete titre="Identité de mon entreprise" />
      <main className="page sans-nav">
        <RetourSaisie />
        <p className="petit txt-centre" style={{ margin: 0, fontWeight: 600 }}>Personnalisez vos documents</p>

        <section className="carte colonne">
          <div className="carte-section">
            <div className="apercu">{a.logo && premium ? <img src={a.logo} alt="Logo" /> : <ImagePlus size={34} />}</div>
            <div style={{ flex: 1 }}>
              <b style={{ fontSize: 17 }}>Logo de l&apos;entreprise</b>
              <div className="petit">PNG, JPG…</div>
              <span className="badge-premium" style={{ marginTop: 6 }}><Crown size={13} /> Premium</span>
            </div>
          </div>
          {premium ? (
            <label className="btn btn-secondaire" style={{ cursor: "pointer" }}><ImagePlus size={18} /> Importer depuis la galerie<input type="file" accept="image/*" className="sr" onChange={choisirImage("logo")} /></label>
          ) : (
            <Link href="/premium" className="btn btn-secondaire"><Crown size={18} /> Débloquer avec Premium</Link>
          )}
        </section>

        <section className="carte">
          <div className="carte-section">
            <div className="apercu">{a.cachet ? <img src={a.cachet} alt="Cachet" /> : <Stamp size={34} />}</div>
            <div style={{ flex: 1 }} className="colonne">
              <div><b style={{ fontSize: 17 }}>Cachet</b><div className="petit">Tamponnez sur une feuille blanche, puis photo</div></div>
              <label className="btn btn-ciel btn-petit" style={{ cursor: "pointer", width: "100%" }}><ImagePlus size={16} /> {a.cachet ? "Changer l'image" : "Ajouter une image"}<input type="file" accept="image/*" className="sr" onChange={choisirImage("cachet")} /></label>
            </div>
          </div>
        </section>

        <section className="carte colonne">
          <div className="carte-section">
            <div className="apercu">{a.signature ? <img src={a.signature} alt="Signature" /> : <PenLine size={34} />}</div>
            <div style={{ flex: 1 }}><b style={{ fontSize: 17 }}>Signature</b><div className="petit">Signer au doigt ou importer une image</div></div>
          </div>
          <div className="rangee">
            <button className="btn btn-ciel btn-petit" onClick={() => setSigner(true)}><PenLine size={16} /> Signer au doigt</button>
            <label className="btn btn-ciel btn-petit" style={{ cursor: "pointer" }}><ImagePlus size={16} /> Importer une image<input type="file" accept="image/*" className="sr" onChange={choisirImage("signature")} /></label>
          </div>
        </section>

        <button className="carte carte-section" style={{ textAlign: "left", cursor: "pointer", font: "inherit", color: "inherit" }} onClick={() => setEditionInfos(true)}>
          <span className="pastille"><Building2 size={22} /></span>
          <span style={{ flex: 1 }}>
            <b style={{ fontSize: 17 }}>Informations</b> <span className="petit">(facultatif)</span>
            <span className="petit" style={{ display: "block", marginTop: 4 }}>{details.length ? details.map((d) => <span key={d} style={{ display: "block" }}>{d}</span>) : "Adresse, NIF, RCCM, e-mail"}</span>
          </span>
          <Pencil size={18} color="var(--bleu)" />
        </button>
      </main>
      {toast}
    </>
  );
}
