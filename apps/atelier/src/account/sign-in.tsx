import { Button } from "@ui-sdk/react/button";
import { Field, FieldLabel } from "@ui-sdk/react/field";
import { Input } from "@ui-sdk/react/input";
import { useEffect, useState } from "react";
import type { ReactNode } from "react";

import { isExpired, requestLink, tokenIn, verifyAddress } from "./session";
import type { SignInTexts } from "./texts";

const Frame = ({ children, title }: { children: ReactNode; title: string }) => (
  <main className="bg-background text-foreground flex min-h-dvh flex-col items-center justify-center p-6">
    <div className="flex w-full max-w-sm flex-col gap-5">
      <h1 className="m-0 text-2xl text-balance">{title}</h1>
      {children}
    </div>
  </main>
);

/** Reached from the mail; only the button uses the link up. */
const Confirm = ({ texts, token }: { texts: SignInTexts; token: string }) => (
  <Frame title={texts.confirmTitle}>
    <Button
      data-variant="solid"
      onClick={() => {
        location.assign(verifyAddress(token));
      }}
    >
      {texts.confirm}
    </Button>
  </Frame>
);

type Progress = "asking" | "sending" | "sent" | "failed";

const AskForLink = ({
  language,
  texts,
}: {
  language: string;
  texts: SignInTexts;
}) => {
  const [email, setEmail] = useState("");
  const [progress, setProgress] = useState<Progress>("asking");
  const send = async (): Promise<void> => {
    setProgress("sending");
    try {
      await requestLink(email.trim(), language);
      setProgress("sent");
    } catch {
      setProgress("failed");
    }
  };
  if (progress === "sent") {
    return (
      <Frame title={texts.title}>
        <output className="text-pretty">{texts.sent}</output>
        <Button
          className="self-start"
          onClick={() => {
            setProgress("asking");
          }}
        >
          {texts.again}
        </Button>
      </Frame>
    );
  }
  return (
    <Frame title={texts.title}>
      <p className="text-muted-foreground m-0 text-pretty">
        {isExpired(location.search) ? texts.linkExpired : texts.lead}
      </p>
      <form
        className="flex flex-col gap-4"
        onSubmit={(event) => {
          event.preventDefault();
          void send();
        }}
      >
        <Field>
          <FieldLabel>{texts.email}</FieldLabel>
          <Input
            autoComplete="email"
            onValueChange={(value: string) => {
              setEmail(value);
            }}
            required
            type="email"
            value={email}
          />
        </Field>
        {progress === "failed" ? (
          <p className="text-danger m-0 text-sm" role="alert">
            {texts.failed}
          </p>
        ) : null}
        <Button
          data-variant="solid"
          disabled={progress === "sending"}
          type="submit"
        >
          {texts.send}
        </Button>
      </form>
    </Frame>
  );
};

export const SignIn = ({
  language,
  texts,
}: {
  language: string;
  texts: SignInTexts;
}) => {
  const [token, setToken] = useState(() => tokenIn(location.hash));
  useEffect(() => {
    // The link may be opened in the tab that asked for it. Urahn's router
    // then rewrites an address it does not know, so the event is asked.
    const follow = ({ newURL }: HashChangeEvent): void => {
      const next = tokenIn(new URL(newURL).hash);
      if (next) {
        setToken(next);
      }
    };
    globalThis.addEventListener("hashchange", follow);
    return () => {
      globalThis.removeEventListener("hashchange", follow);
    };
  }, []);
  return token ? (
    <Confirm texts={texts} token={token} />
  ) : (
    <AskForLink language={language} texts={texts} />
  );
};

export const Unreachable = ({ texts }: { texts: SignInTexts }) => (
  <Frame title={texts.unreachable}>
    <Button
      className="self-start"
      onClick={() => {
        location.reload();
      }}
    >
      {texts.retry}
    </Button>
  </Frame>
);
