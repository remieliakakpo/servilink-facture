"use client";
// Synchronisation téléphone <-> compte en ligne. Le téléphone reste la source de travail :
// on envoie ce qui a changé, on récupère ce qui a changé ailleurs, et le plus récent gagne.
// Les photos (preuves de paiement, suivi) restent sur le téléphone pour ne pas consommer de données.
import type { Atelier, Document, Donnees, TypeDoc } from "./types";
import { donnees, remplacerDonnees } from "./store";
import { totaux } from "./calcul";
import { sb } from "./supabase";

const CLE = "servilink-synchro";
interface EtatSynchro {
  compte?: string; // id du compte de la dernière synchronisation
  envoyeJusqua?: string; // modifieLe le plus récent déjà envoyé
  atelierEnvoye?: string;
  recuJusqua?: string; // synchro_le serveur le plus récent déjà récupéré
  derniere?: string;
}

function lireEtat(): EtatSynchro {
  try {
    return JSON.parse(localStorage.getItem(CLE) || "{}");
  } catch {
    return {};
  }
}
function ecrireEtat(e: EtatSynchro) {
  localStorage.setItem(CLE, JSON.stringify(e));
}

export function derniereSynchro(): string | undefined {
  return lireEtat().derniere;
}

/** Document sans les photos, pour l'envoi. */
export function allege(d: Document): Document {
  return {
    ...d,
    paiements: d.paiements.map(({ photo: _p, ...p }) => p),
    suivi: d.suivi.map(({ photo: _p, ...s }) => s),
  };
}

/** Remet les photos gardées sur ce téléphone dans un document reçu du serveur. */
function remettrePhotos(recu: Document, local?: Document): Document {
  if (!local) return recu;
  const photo = new Map<string, string>();
  [...local.paiements, ...local.suivi].forEach((x) => x.photo && photo.set(x.id, x.photo));
  return {
    ...recu,
    paiements: recu.paiements.map((p) => (photo.has(p.id) ? { ...p, photo: photo.get(p.id) } : p)),
    suivi: recu.suivi.map((s) => (photo.has(s.id) ? { ...s, photo: photo.get(s.id) } : s)),
  };
}

function numeroMax(docs: Document[], type: TypeDoc) {
  return docs.filter((x) => x.type === type).reduce((m, x) => Math.max(m, parseInt(x.numero.split("-")[1] || "0", 10) || 0), 0);
}

let enCours: Promise<string | null> | null = null;

/** Lance une synchronisation (une seule à la fois). Renvoie un message d'erreur ou null. */
export function synchroniser(): Promise<string | null> {
  enCours ??= faire().finally(() => (enCours = null));
  return enCours;
}

async function faire(): Promise<string | null> {
  const c = sb();
  if (!c || !navigator.onLine) return null;
  const { data: s } = await c.auth.getSession();
  const compte = s.session?.user.id;
  if (!compte) return null;
  let etat = lireEtat();
  if (etat.compte !== compte) etat = { compte }; // autre compte sur ce téléphone : tout renvoyer et tout récupérer

  try {
    // 1. Envoi
    const d = donnees();
    const aEnvoyer = d.documents.filter((x) => !etat.envoyeJusqua || x.modifieLe > etat.envoyeJusqua);
    const supprimes = Object.entries(d.supprimes ?? {});
    const lots = [
      ...aEnvoyer.map((x) => ({ id: x.id, type: x.type, numero: x.numero, client_nom: x.client.nom, total: totaux(x).total, donnees: allege(x), modifie_le: x.modifieLe, supprime: false })),
      ...supprimes.map(([id, le]) => ({ id, type: "devis", numero: "", client_nom: "", total: 0, donnees: {}, modifie_le: le, supprime: true })),
    ];
    for (let i = 0; i < lots.length; i += 50) {
      const { error } = await c.rpc("pousser_documents", { p_docs: lots.slice(i, i + 50) });
      if (error) throw error;
    }
    if (d.atelier && d.atelierModifieLe && d.atelierModifieLe !== etat.atelierEnvoye) {
      const { premiumJusquau: _a, premiumDemande: _b, ...fiche } = d.atelier;
      const { error } = await c.rpc("pousser_atelier", { p_donnees: fiche, p_catalogue: d.catalogue, p_modifie_le: d.atelierModifieLe });
      if (error) throw error;
      etat.atelierEnvoye = d.atelierModifieLe;
    }
    const plusRecent = aEnvoyer.reduce((m, x) => (x.modifieLe > m ? x.modifieLe : m), etat.envoyeJusqua ?? "");
    if (plusRecent) etat.envoyeJusqua = plusRecent;

    // 2. Récupération
    let q = c.from("documents").select("id, donnees, modifie_le, synchro_le, supprime").order("synchro_le").limit(1000);
    if (etat.recuJusqua) q = q.gt("synchro_le", etat.recuJusqua);
    const [docs, atelier, abo, demande] = await Promise.all([
      q,
      c.from("ateliers").select("donnees, catalogue, modifie_le").maybeSingle(),
      c.from("abonnements").select("premium_jusquau").maybeSingle(),
      c.from("demandes_premium").select("statut, reference, transaction, formule, cree_le, motif").order("cree_le", { ascending: false }).limit(1).maybeSingle(),
    ]);
    for (const r of [docs, atelier, abo, demande]) if (r.error) throw r.error;

    // 3. Fusion (on relit : l'utilisateur a pu modifier pendant l'envoi)
    const n: Donnees = { ...donnees() };
    const supprimesRestants = { ...n.supprimes };
    supprimes.forEach(([id, le]) => supprimesRestants[id] === le && delete supprimesRestants[id]);
    n.supprimes = supprimesRestants;

    let liste = [...n.documents];
    for (const r of docs.data ?? []) {
      const i = liste.findIndex((x) => x.id === r.id);
      if (r.supprime) {
        if (i >= 0 && liste[i].modifieLe <= r.modifie_le) liste.splice(i, 1);
      } else {
        const recu = { ...(r.donnees as Document), modifieLe: (r.donnees as Document).modifieLe ?? r.modifie_le };
        const local = i >= 0 ? liste[i] : undefined;
        const serveurPlusRecent = !local || new Date(r.modifie_le) > new Date(local.modifieLe);
        const accepteAilleurs = local && recu.statut === "accepte" && local.statut !== "accepte";
        if (serveurPlusRecent) {
          const fusion = remettrePhotos({ ...recu, modifieLe: new Date(r.modifie_le).toISOString() }, local);
          if (i >= 0) liste[i] = fusion;
          else liste.push(fusion);
        } else if (accepteAilleurs) {
          liste[i] = { ...local, statut: "accepte" };
        }
      }
      etat.recuJusqua = r.synchro_le;
    }
    liste = liste.sort((a, b) => (a.creeLe < b.creeLe ? 1 : -1));
    n.documents = liste;
    n.compteurs = {
      devis: Math.max(n.compteurs.devis, numeroMax(liste, "devis")),
      facture: Math.max(n.compteurs.facture, numeroMax(liste, "facture")),
      recu: Math.max(n.compteurs.recu, numeroMax(liste, "recu")),
    };
    n.clients = fusionnerClients(n.clients, liste);

    if (atelier.data && (!n.atelierModifieLe || new Date(atelier.data.modifie_le) > new Date(n.atelierModifieLe))) {
      n.atelier = { ...(n.atelier ?? {}), ...(atelier.data.donnees as Atelier) };
      n.catalogue = atelier.data.catalogue ?? n.catalogue;
      n.atelierModifieLe = new Date(atelier.data.modifie_le).toISOString();
      etat.atelierEnvoye = n.atelierModifieLe;
    }
    if (n.atelier) {
      const a: Atelier = { ...n.atelier, premiumJusquau: abo.data?.premium_jusquau ?? undefined };
      const dem = demande.data;
      a.premiumDemande =
        dem && dem.statut !== "validee"
          ? { reference: dem.reference, transaction: dem.transaction, formule: dem.formule, le: dem.cree_le, statut: dem.statut === "refusee" ? "refuse" : "en_verification", motif: dem.motif ?? undefined }
          : undefined;
      n.atelier = a;
    }
    etat.derniere = new Date().toISOString();
    ecrireEtat(etat);
    remplacerDonnees(n);
    return null;
  } catch (e) {
    ecrireEtat(etat);
    console.error("synchronisation", e);
    return "La synchronisation n'a pas abouti. Elle reprendra toute seule.";
  }
}

function fusionnerClients(clients: Donnees["clients"], docs: Document[]) {
  const res = [...clients];
  for (const d of docs) {
    const nom = d.client.nom.trim();
    if (!nom) continue;
    const tel = d.client.telephone.replace(/\D/g, "");
    if (!res.some((x) => (tel && x.telephone.replace(/\D/g, "") === tel) || x.nom.toLowerCase() === nom.toLowerCase())) {
      res.push({ id: d.id + "-c", nom, telephone: d.client.telephone });
    }
  }
  return res;
}

/** Lien public « Voir et accepter le devis » (null si pas de compte ou pas de réseau). */
const liens = new Map<string, string>();
export function lienEnCache(docId: string) {
  return liens.get(docId) ?? null;
}

export async function lienClient(docId: string): Promise<string | null> {
  const c = sb();
  if (!c || !navigator.onLine) return null;
  if (liens.has(docId)) return liens.get(docId)!;
  try {
    await synchroniser();
    const { data, error } = await c.rpc("partager_document", { p_id: docId });
    if (error || !data) return null;
    liens.set(docId, `${location.origin}/d/${data}`);
    return liens.get(docId)!;
  } catch {
    return null;
  }
}
