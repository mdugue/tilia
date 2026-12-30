import type { Locale } from "@urahn/ui";

/**
 * The words of signing in, for the page and for the mail. They stand here
 * and not in Urahn's texts, because Urahn has no accounts.
 */
export interface SignInTexts {
  title: string;
  lead: string;
  email: string;
  send: string;
  /** Said of every address, so it tells nobody who has an account. */
  sent: string;
  again: string;
  failed: string;
  confirmTitle: string;
  confirm: string;
  linkExpired: string;
  unreachable: string;
  retry: string;
  mailSubject: string;
  mailLead: string;
  mailAction: string;
  /** `{minutes}` stands for how long the link holds. */
  mailNote: string;
}

export const SIGN_IN_TEXTS: Record<Locale, SignInTexts> = {
  de: {
    again: "Andere Adresse verwenden",
    confirm: "Anmelden",
    confirmTitle: "Willkommen zurück",
    email: "E-Mail-Adresse",
    failed: "Das hat nicht geklappt. Versuch es gleich noch einmal.",
    lead: "Wir schicken dir einen Link, mit dem du dich anmeldest. Ein Passwort gibt es nicht.",
    linkExpired:
      "Dieser Link gilt nicht mehr. Lass dir einfach einen neuen schicken.",
    mailAction: "Bei Urahn Atelier anmelden",
    mailLead: "mit diesem Link meldest du dich bei Urahn Atelier an:",
    mailNote:
      "Der Link gilt {minutes} Minuten und nur einmal. Wenn du dich nicht anmelden wolltest, kannst du diese Mail ignorieren.",
    mailSubject: "Dein Link für Urahn Atelier",
    retry: "Noch einmal versuchen",
    send: "Link schicken",
    sent: "Wenn es zu dieser Adresse ein Konto gibt, ist der Link unterwegs. Schau in dein Postfach.",
    title: "Bei Urahn Atelier anmelden",
    unreachable: "Urahn Atelier ist gerade nicht erreichbar",
  },
  en: {
    again: "Use another address",
    confirm: "Sign in",
    confirmTitle: "Welcome back",
    email: "Email address",
    failed: "That didn’t work. Please try again in a moment.",
    lead: "We’ll send you a link to sign in with. There is no password.",
    linkExpired: "This link is no longer valid. Just ask for a new one.",
    mailAction: "Sign in to Urahn Atelier",
    mailLead: "use this link to sign in to Urahn Atelier:",
    mailNote:
      "The link works once, for {minutes} minutes. If you didn’t ask for it, you can ignore this email.",
    mailSubject: "Your link for Urahn Atelier",
    retry: "Try again",
    send: "Send link",
    sent: "If there is an account for this address, the link is on its way. Check your inbox.",
    title: "Sign in to Urahn Atelier",
    unreachable: "Urahn Atelier can’t be reached right now",
  },
  es: {
    again: "Usar otra dirección",
    confirm: "Iniciar sesión",
    confirmTitle: "Hola de nuevo",
    email: "Correo electrónico",
    failed: "No ha funcionado. Inténtalo de nuevo en un momento.",
    lead: "Te enviaremos un enlace para iniciar sesión. No hay contraseña.",
    linkExpired: "Este enlace ya no es válido. Pide uno nuevo.",
    mailAction: "Iniciar sesión en Urahn Atelier",
    mailLead: "con este enlace inicias sesión en Urahn Atelier:",
    mailNote:
      "El enlace funciona una sola vez, durante {minutes} minutos. Si no lo has pedido, puedes ignorar este correo.",
    mailSubject: "Tu enlace para Urahn Atelier",
    retry: "Intentar de nuevo",
    send: "Enviar enlace",
    sent: "Si hay una cuenta con esta dirección, el enlace está en camino. Revisa tu correo.",
    title: "Inicia sesión en Urahn Atelier",
    unreachable: "Ahora mismo no se puede acceder a Urahn Atelier",
  },
  fr: {
    again: "Utiliser une autre adresse",
    confirm: "Se connecter",
    confirmTitle: "Bon retour",
    email: "Adresse e-mail",
    failed: "Cela n’a pas fonctionné. Réessayez dans un instant.",
    lead: "Nous vous envoyons un lien pour vous connecter. Il n’y a pas de mot de passe.",
    linkExpired: "Ce lien n’est plus valable. Demandez-en un nouveau.",
    mailAction: "Se connecter à Urahn Atelier",
    mailLead: "ce lien vous connecte à Urahn Atelier\u00A0:",
    mailNote:
      "Le lien fonctionne une seule fois, pendant {minutes} minutes. Si vous ne l’avez pas demandé, vous pouvez ignorer cet e-mail.",
    mailSubject: "Votre lien pour Urahn Atelier",
    retry: "Réessayer",
    send: "Envoyer le lien",
    sent: "S’il existe un compte pour cette adresse, le lien est en route. Consultez votre boîte de réception.",
    title: "Se connecter à Urahn Atelier",
    unreachable: "Urahn Atelier est injoignable pour le moment",
  },
  pt: {
    again: "Usar outro endereço",
    confirm: "Entrar",
    confirmTitle: "Que bom ter você de volta",
    email: "E-mail",
    failed: "Não deu certo. Tente de novo daqui a pouco.",
    lead: "Enviamos um link para você entrar. Não há senha.",
    linkExpired: "Este link não vale mais. Peça um novo.",
    mailAction: "Entrar no Urahn Atelier",
    mailLead: "com este link você entra no Urahn Atelier:",
    mailNote:
      "O link funciona uma única vez, por {minutes} minutos. Se você não o pediu, pode ignorar este e-mail.",
    mailSubject: "Seu link para o Urahn Atelier",
    retry: "Tentar de novo",
    send: "Enviar link",
    sent: "Se houver uma conta com este endereço, o link está a caminho. Confira sua caixa de entrada.",
    title: "Entrar no Urahn Atelier",
    unreachable: "Não é possível acessar o Urahn Atelier no momento",
  },
};

const isLocale = (value: string): value is Locale =>
  Object.hasOwn(SIGN_IN_TEXTS, value);

export const signInTexts = (language: string): SignInTexts =>
  SIGN_IN_TEXTS[isLocale(language) ? language : "en"];
