"use client";
// Connexion au compte en ligne. Sans NEXT_PUBLIC_SUPABASE_URL / _ANON_KEY, l'appli reste 100 % sur le téléphone.
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { international } from "./telephone";

const URL_SB = process.env.NEXT_PUBLIC_SUPABASE_URL;
const CLE_SB = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

export const compteBranche = !!(URL_SB && CLE_SB);

let instance: SupabaseClient | null = null;

export function sb(): SupabaseClient | null {
  if (!compteBranche || typeof window === "undefined") return null;
  instance ??= createClient(URL_SB!, CLE_SB!, {
    auth: { persistSession: true, autoRefreshToken: true, storageKey: "servilink-facture-compte" },
  });
  return instance;
}

/** Jeton de session à joindre aux appels serveur (dictée). */
export async function jetonSession(): Promise<string | null> {
  const c = sb();
  if (!c) return null;
  const { data } = await c.auth.getSession();
  return data.session?.access_token ?? null;
}

export type Canal = "whatsapp" | "email";

export function telInternational(tel: string) {
  return "+" + international(tel);
}

/** Envoie un code à 6 chiffres par WhatsApp (numéro togolais) ou par e-mail. */
export async function envoyerCode(canal: Canal, valeur: string): Promise<string | null> {
  const c = sb();
  if (!c) return "Compte en ligne non branché.";
  const { error } =
    canal === "whatsapp"
      ? await c.auth.signInWithOtp({ phone: telInternational(valeur), options: { channel: "whatsapp" } })
      : await c.auth.signInWithOtp({ email: valeur.trim(), options: { shouldCreateUser: true } });
  return error ? messageErreur(error.message, error.status) : null;
}

export async function verifierCode(canal: Canal, valeur: string, code: string): Promise<string | null> {
  const c = sb();
  if (!c) return "Compte en ligne non branché.";
  const { error } =
    canal === "whatsapp"
      ? await c.auth.verifyOtp({ phone: telInternational(valeur), token: code, type: "sms" })
      : await c.auth.verifyOtp({ email: valeur.trim(), token: code, type: "email" });
  return error ? "Code incorrect ou expiré. Vérifiez-le ou demandez-en un nouveau." : null;
}

function messageErreur(m: string, status?: number) {
  if (status === 429 || /rate|seconds/i.test(m)) return "Trop de demandes de code. Attendez une minute puis réessayez.";
  if (/phone|sms|whatsapp|provider/i.test(m)) return "L'envoi par WhatsApp n'a pas marché. Essayez par e-mail.";
  return "Le code n'a pas pu être envoyé. Vérifiez le réseau et réessayez.";
}

export async function seDeconnecter() {
  await sb()?.auth.signOut();
}
