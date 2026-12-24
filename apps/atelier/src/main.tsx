import "./index.css";
import { App, rootOptions } from "@urahn/ui";
import { extendApp } from "@urahn/ui/extension";
import { detectLocale } from "@urahn/ui/i18n";
import { createWebPlatform } from "@urahn/web/platform";
import { StrictMode } from "react";
import type { ReactNode } from "react";
import { createRoot } from "react-dom/client";

import { createTreesApi } from "./account/api";
import { createAccountPlatform } from "./account/platform";
import { readSession, signOut, tokenIn } from "./account/session";
import type { Session } from "./account/session";
import type { Account } from "./account/settings";
import { SignIn, Unreachable } from "./account/sign-in";
import { signInTexts } from "./account/texts";
import { createExtension } from "./extension";
import { createResearch } from "./research/client";

const container = document.querySelector("#root");
if (!container) {
  throw new Error("Missing #root element.");
}

// Test hook for `apps/atelier/e2e`, the one of the web app (ADR 011).
const e2eFixture = new URLSearchParams(location.search).get("e2e");
const language = detectLocale();
const texts = signInTexts(language);

/**
 * The app of Urahn as it is, with a search the server of Atelier runs
 * (Atelier ADR 001) and, where the deployment has accounts, projects in the
 * account of whoever is signed in (Atelier ADR 002).
 */
const pageFor = async (current: Session): Promise<ReactNode> => {
  if (current.kind === "signed-out") {
    document.documentElement.lang = language;
    return <SignIn language={language} texts={texts} />;
  }
  if (tokenIn(location.hash)) {
    // A link from a mail, opened once more by someone signed in already.
    history.replaceState(null, "", "/");
  }
  const web = createWebPlatform();
  if (current.kind === "unavailable") {
    extendApp(createExtension({ research: createResearch() }));
    if (e2eFixture) {
      const { seedE2eProject } = await import("@urahn/web/e2e-hook");
      await seedE2eProject(web, e2eFixture);
    }
    return <App platform={web} />;
  }
  const account: Account = {
    email: current.email,
    signOut: async () => {
      await signOut();
      location.assign("/");
    },
  };
  extendApp(createExtension({ account, research: createResearch() }));
  return <App platform={createAccountPlatform(web, createTreesApi())} />;
};

const sessionNow = async (): Promise<Session | null> => {
  if (e2eFixture) {
    // Those tests are about the app, not about who is signed in.
    return { kind: "unavailable" };
  }
  return await readSession().catch(() => null);
};

const session = await sessionNow();
const page = session ? await pageFor(session) : <Unreachable texts={texts} />;

createRoot(container, rootOptions).render(<StrictMode>{page}</StrictMode>);
