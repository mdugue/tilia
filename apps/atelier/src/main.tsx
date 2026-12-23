import "./index.css";
import { App, rootOptions } from "@urahn/ui";
import { detectLocale } from "@urahn/ui/i18n";
import { createWebPlatform } from "@urahn/web/platform";
import { StrictMode } from "react";
import type { ReactNode } from "react";
import { createRoot } from "react-dom/client";

import { createTreesApi } from "./account/api";
import { createAccountPlatform } from "./account/platform";
import { readSession, signOut, tokenIn } from "./account/session";
import type { Session } from "./account/session";
import { SignIn, Unreachable } from "./account/sign-in";
import { signInTexts } from "./account/texts";
import { createResearch } from "./research";

const container = document.querySelector("#root");
if (!container) {
  throw new Error("Missing #root element.");
}

const language = detectLocale();
const texts = signInTexts(language);

/**
 * The app of Urahn as it is, with a search the server of Atelier runs (ADR
 * 019) and, where the deployment has accounts, projects in the account of
 * whoever is signed in (ADR 020).
 */
const pageFor = (current: Session): ReactNode => {
  if (current.kind === "signed-out") {
    document.documentElement.lang = language;
    return <SignIn language={language} texts={texts} />;
  }
  if (tokenIn(location.hash)) {
    // A link from a mail, opened once more by someone signed in already.
    history.replaceState(null, "", "/");
  }
  const web = createWebPlatform({ research: createResearch() });
  if (current.kind === "unavailable") {
    return <App platform={web} />;
  }
  const platform = createAccountPlatform(web, createTreesApi(), {
    email: current.email,
    signOut: async () => {
      await signOut();
      location.assign("/");
    },
  });
  return <App platform={platform} />;
};

const session = await readSession().catch(() => null);

createRoot(container, rootOptions).render(
  <StrictMode>
    {session ? pageFor(session) : <Unreachable texts={texts} />}
  </StrictMode>
);
