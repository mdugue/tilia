import { signInTexts } from "../../src/account/texts.ts";
import type { SignInMail } from "./auth.ts";

const GREETING: Record<string, string> = {
  de: "Hallo,",
  es: "Hola:",
  fr: "Bonjour,",
  pt: "Olá,",
};

/** The mail with the link, as text and as a plain page. */
export const composeSignInMail = ({
  language,
  link,
  minutes,
}: Pick<SignInMail, "language" | "link" | "minutes">): {
  html: string;
  subject: string;
  text: string;
} => {
  const texts = signInTexts(language);
  const greeting = GREETING[language] ?? "Hello,";
  const note = texts.mailNote.replace("{minutes}", String(minutes));
  return {
    // Nothing in it comes from outside: the token has letters only.
    html: `<p>${greeting}</p><p>${texts.mailLead}</p><p><a href="${link}">${texts.mailAction}</a></p><p>${note}</p>`,
    subject: texts.mailSubject,
    text: `${greeting}\n\n${texts.mailLead}\n\n${link}\n\n${note}\n`,
  };
};

/** Sends through Resend. */
export const resendMailer =
  (
    { apiKey, from }: { apiKey: string; from: string },
    request: (url: string, init: RequestInit) => Promise<Response> = fetch
  ) =>
  async (mail: SignInMail): Promise<void> => {
    const response = await request("https://api.resend.com/emails", {
      body: JSON.stringify({
        ...composeSignInMail(mail),
        from,
        to: [mail.email],
      }),
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      method: "POST",
    });
    if (!response.ok) {
      throw new Error(`The mail was not sent: status ${response.status}.`);
    }
  };
