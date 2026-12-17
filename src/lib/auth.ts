/**
 * Convertit un numéro saisi au format international E.164.
 * Cameroun par défaut : 6XX XX XX XX ou 2XX XX XX XX (9 chiffres) → +237…
 * Accepte aussi +237…, 00237…, 237XXXXXXXXX et tout numéro international commençant par +.
 */
export function toE164(input: string): string {
  const raw = input.replace(/[\s.\-()/]/g, "");
  if (/^\+\d{8,15}$/.test(raw)) return raw;
  if (/^00\d{8,15}$/.test(raw)) return `+${raw.slice(2)}`;
  if (/^237[26]\d{8}$/.test(raw)) return `+${raw}`;
  if (/^[26]\d{8}$/.test(raw)) return `+237${raw}`;
  if (/^0[1-9]\d{8}$/.test(raw)) return `+33${raw.slice(1)}`; // numéro français
  throw new Error("Numéro invalide. Exemple : 6 77 12 34 56 (Cameroun) ou +33 6 12 34 56 78.");
}

/** Affichage lisible : +237 6 77 12 34 56. */
export function formatPhone(input: string): string {
  const e164 = input.startsWith("+") ? input : `+${input}`;
  if (e164.startsWith("+237") && e164.length === 13) {
    const n = e164.slice(4);
    return `+237 ${n[0]} ${n.slice(1, 3)} ${n.slice(3, 5)} ${n.slice(5, 7)} ${n.slice(7, 9)}`;
  }
  if (e164.startsWith("+33") && e164.length === 12) {
    return `0${e164.slice(3)}`.replace(/(\d{2})(?=\d)/g, "$1 ");
  }
  return e164;
}

const MESSAGES: [RegExp, string][] = [
  [/invalid login credentials/i, "Email ou mot de passe incorrect."],
  [/email not confirmed/i, "Confirmez d'abord votre email : un lien vous a été envoyé."],
  [/user already registered/i, "Un compte existe déjà avec cet email. Connectez-vous."],
  [/password should be at least/i, "Le mot de passe doit contenir au moins 6 caractères."],
  [/weak.?password/i, "Mot de passe trop simple. Mélangez lettres, chiffres et symboles."],
  [/token has expired or is invalid|otp.*(expired|invalid)/i, "Code incorrect ou expiré. Demandez un nouveau code."],
  [/rate limit|too many requests|security purposes/i, "Trop de tentatives. Patientez une minute puis réessayez."],
  [/signups not allowed|signup.*disabled/i, "La création de compte est désactivée dans Supabase (Authentication > Sign In / Providers)."],
  [/provider is not enabled|unsupported provider|validation_failed.*provider/i, "Ce mode de connexion n'est pas activé dans Supabase."],
  [/redirect.*(not allowed|mismatch)|redirect_uri/i, "Adresse de retour refusée : ajoutez l'adresse du site dans Supabase > Authentication > URL Configuration, et l'URL de callback Supabase dans Google Cloud."],
  [/phone.*provider|sms.*provider|unable to get sms provider|sms_send_failed/i, "L'envoi du code n'est pas configuré dans Supabase (fournisseur SMS manquant)."],
  [/whatsapp/i, "L'envoi par WhatsApp demande Twilio avec un expéditeur WhatsApp configuré."],
  [/invalid phone/i, "Numéro de téléphone invalide."],
  [/new password should be different/i, "Choisissez un mot de passe différent de l'ancien."],
  [/access_denied/i, "Connexion annulée."],
];

export function authErrorMessage(message: string): string {
  for (const [re, fr] of MESSAGES) if (re.test(message)) return fr;
  return message;
}

/** Erreur renvoyée par Supabase dans l'adresse après un lien reçu par email. */
export function readAuthErrorFromUrl(): string | null {
  const params = new URLSearchParams(window.location.search);
  const hash = new URLSearchParams(window.location.hash.replace(/^#/, ""));
  const msg =
    params.get("error_description") ?? hash.get("error_description") ?? params.get("error") ?? hash.get("error");
  if (!msg) return null;
  window.history.replaceState(null, "", window.location.pathname);
  return authErrorMessage(msg.replace(/\+/g, " "));
}
