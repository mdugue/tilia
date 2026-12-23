import type { AppExtension } from "@urahn/ui/extension";
import { SearchIcon } from "lucide-react";
import { lazy } from "react";

import type { Account } from "./account/settings";
import { AccountSettings } from "./account/settings";
import type { ResearchAdapter } from "./research/types";
import { texts } from "./texts";

const FindRelatives = lazy(async () => await import("./find"));
const LeadsPage = lazy(async () => await import("./leads"));

/** What Atelier puts into Urahn, and where (D-176). */
export const createExtension = ({
  account,
  research,
}: {
  /** Who is signed in; absent where the deployment has no accounts. */
  account?: Account;
  research: ResearchAdapter;
}): AppExtension => ({
  PersonSection: ({ personId }) => (
    <FindRelatives adapter={research} personId={personId} />
  ),
  ...(account
    ? { SettingsSection: () => <AccountSettings account={account} /> }
    : {}),
  pages: [
    {
      Page: LeadsPage,
      icon: SearchIcon,
      id: "leads",
      label: "atelier:leads.title",
    },
  ],
  texts,
});
