import { Button } from "@ui-sdk/react/button";
import { run, Section, useTranslation } from "@urahn/ui/extension";

export interface Account {
  email: string;
  /** Ends the session on this device; the page starts anew. */
  signOut: () => Promise<void>;
}

/** Who is signed in, on Urahn's page of settings. */
export const AccountSettings = ({ account }: { account: Account }) => {
  const { t } = useTranslation("atelier");
  return (
    <Section title={t("account.section")}>
      <div className="flex flex-col items-start gap-1.5">
        <p className="m-0">{t("account.as", { email: account.email })}</p>
        <Button
          onClick={() => {
            void run(account.signOut);
          }}
        >
          {t("account.signOut")}
        </Button>
      </div>
    </Section>
  );
};
