"use client";
import Link from "next/link";
import { Bell, ChevronRight, FileText, Mic, PenLine, TrendingUp } from "lucide-react";
import { BarreNav, Logo } from "@/components/ui";
import { Garde } from "@/components/garde";
import { PuceStatut, NOMS_TYPE, aSuivre } from "@/components/statut";
import { estPremium, useDonnees } from "@/lib/store";
import { Couronne } from "@/components/decor";
import { Carrousel } from "@/components/carrousel";
import { Guide } from "@/components/guide";
import { totaux, fcfa, dateFr, aujourdhui } from "@/lib/calcul";

export default function Accueil() {
  return <Garde><Contenu /></Garde>;
}

function Contenu() {
  const { atelier, documents } = useDonnees();
  const mois = aujourdhui().slice(0, 7);
  const devisMois = documents.filter((d) => d.type === "devis" && d.date.startsWith(mois)).length;
  const aEncaisser = aSuivre(documents).reduce((s, d) => s + totaux(d).reste, 0);
  const derniers = documents.slice(0, 3);

  return (
    <>
      <div className="entete-accueil">
        <Logo />
        <Link href="/paiements" className="icone-btn" aria-label="Paiements à suivre" style={{ color: "var(--bleu)" }}><Bell size={24} /></Link>
      </div>
      <main className="page">
        <Carrousel />
        <div>
          <p className="bonjour">Bonjour, {atelier!.nom} 👋</p>
          <p className="petit" style={{ margin: "2px 0 0" }}>Prêt à préparer votre devis ?</p>
        </div>
        <Link href="/dicter" className="btn btn-action btn-dicter" data-guide="dicter"><Mic size={24} /> Dicter un devis</Link>
        <Link href="/nouveau" className="btn btn-lien" style={{ marginTop: -6 }} data-guide="main"><PenLine size={18} /> Remplir à la main</Link>

        <Link href="/documents" className="ligne-lien" data-guide="documents">
          <span className="pastille"><FileText size={22} /></span>
          <span className="txt"><span className="titre">Mes documents</span><br /><span className="sous">{devisMois} devis ce mois</span></span>
          <ChevronRight size={20} color="var(--texte-2)" />
        </Link>
        <Link href="/paiements" className="ligne-lien" data-guide="encaisser">
          <span className="pastille verte"><TrendingUp size={22} /></span>
          <span className="txt"><span className="sous">À encaisser</span><br /><span className="titre" style={{ fontSize: 20 }}>{fcfa(aEncaisser)} F CFA</span></span>
          <ChevronRight size={20} color="var(--texte-2)" />
        </Link>

        {!estPremium(atelier) && (
          <Link href="/premium" className="bandeau-premium" data-guide="premium">
            <Couronne taille={34} />
            <span className="txt"><b style={{ fontSize: 17 }}>ServiLink <span className="or">Premium</span></b><br /><span style={{ fontSize: 13, opacity: 0.9 }}>Logo, export Excel, dictées illimitées</span></span>
            <ChevronRight size={22} style={{ position: "relative", zIndex: 1 }} />
          </Link>
        )}

        {derniers.length > 0 && (
          <section className="carte">
            <h2>Derniers documents</h2>
            {derniers.map((d) => (
              <Link key={d.id} href={`/documents/${d.id}`} className="ligne-devis">
                <span className="txt">
                  <span className="des">{NOMS_TYPE[d.type]} {d.numero}</span><br />
                  <span className="det">{d.client.nom || "Client à préciser"} · {dateFr(d.date)}</span>
                </span>
                <PuceStatut d={d} />
              </Link>
            ))}
          </section>
        )}
      </main>
      <BarreNav />
      <Guide id="accueil" etapes={[
        { titre: "Bienvenue sur ServiLink 👋", texte: "En une minute, voici comment faire vos devis, vos factures et suivre vos paiements." },
        { cible: "dicter", titre: "1. Dictez votre devis", texte: "Touchez ce bouton et parlez comme à votre client : son nom, les travaux, les quantités, les prix, l'avance et le délai. ServiLink écrit le devis pour vous." },
        { cible: "main", titre: "Ou remplissez à la main", texte: "Si vous préférez écrire, le devis se fait aussi en 3 petites étapes : client, articles, paiement." },
        { cible: "documents", titre: "2. Vos documents", texte: "Tous vos devis, factures et reçus sont ici. Un devis accepté devient une facture en un toucher, puis un reçu." },
        { cible: "encaisser", titre: "3. L'argent à encaisser", texte: "Le total que vos clients vous doivent encore. Touchez pour voir les avances, les soldes et les retards." },
        { cible: "nav-paiements", titre: "Paiements", texte: "Notez chaque paiement reçu (Mixx by Yas, Flooz, espèces) et relancez un client sur WhatsApp en un toucher." },
        { cible: "nav-profil", titre: "Votre profil", texte: "Ajoutez votre signature, votre cachet et votre NIF : ils apparaîtront sur tous vos documents." },
        { cible: "dicter", titre: "À vous de jouer !", texte: "Faites votre premier devis maintenant : touchez « Dicter un devis »." },
      ]} />
    </>
  );
}
