import { Button } from "@ui-sdk/react/button";
import {
  Collapsible,
  CollapsiblePanel,
  CollapsibleTrigger,
} from "@ui-sdk/react/collapsible";
import { ChevronRightIcon } from "lucide-react";
import { Component, useEffect } from "react";
import type { ReactNode } from "react";

import { useTranslation } from "../i18n";
import { reportError } from "../lib/error-reports";
import { knownProblemOf, problemText, technicalText } from "../lib/problem";
import { Logo } from "./logo";

const reload = (): void => {
  globalThis.location.reload();
};

interface ProblemPageProps {
  title: string;
  text: string;
  /** What ends the wait, where the page carries on by itself. */
  waiting?: string;
  /** The technical text, folded away; for a question to support. */
  details?: string;
  /** Without it the page has no button: there is nothing to press. */
  onReload?: () => void;
  /** Ways out beside reloading, where the problem has its own. */
  children?: ReactNode;
}

/**
 * The whole window when Urahn cannot go on: what is the matter, what it
 * means, and the one way out. Laid out like the welcome, so it reads
 * as a page of the app and not as a breakdown.
 */
const ProblemPage = ({
  title,
  text,
  waiting,
  details,
  onReload,
  children,
}: ProblemPageProps) => {
  const { t } = useTranslation();
  return (
    <main
      className="urahn-scroll bg-background h-full"
      data-drag-region
      data-slot="problem-page"
    >
      <div className="mx-auto flex min-h-full max-w-2xl flex-col gap-8 px-5 py-12 sm:px-6 md:py-20">
        <Logo className="size-14" detailed />
        <div className="flex flex-col gap-3" role="alert">
          <h1 className="font-display text-3xl leading-tight sm:text-4xl">
            {title}
          </h1>
          <p className="text-muted-foreground text-lg text-pretty">{text}</p>
        </div>
        {waiting ? (
          <p className="flex items-baseline gap-3 text-pretty">
            <span
              aria-hidden="true"
              className="bg-muted-foreground size-2 shrink-0 animate-pulse rounded-full"
            />
            {waiting}
          </p>
        ) : null}
        {onReload ? (
          <div className="flex flex-wrap gap-2">
            {children}
            <Button
              data-variant={children ? undefined : "solid"}
              onClick={onReload}
            >
              {t("problems.reload")}
            </Button>
          </div>
        ) : null}
        {details ? (
          <Collapsible className="text-muted-foreground mt-auto text-sm">
            <CollapsibleTrigger
              className="group -mx-2 gap-1.5 px-2"
              data-variant="ghost"
            >
              <ChevronRightIcon
                aria-hidden="true"
                className="size-3.5 transition-transform group-aria-expanded:rotate-90"
              />
              {t("problems.details")}
            </CollapsibleTrigger>
            <CollapsiblePanel>
              <p className="pt-2 font-mono text-xs break-words whitespace-pre-wrap select-text">
                {details}
              </p>
            </CollapsiblePanel>
          </Collapsible>
        ) : null}
      </div>
    </main>
  );
};

/** Reloads once whatever kept the app from starting is gone. */
const useRestartAfter = (until: (() => Promise<void>) | undefined): void => {
  useEffect(() => {
    let waiting = until !== undefined;
    const wait = async (): Promise<void> => {
      await until?.();
      if (waiting) {
        reload();
      }
    };
    void wait();
    return () => {
      waiting = false;
    };
  }, [until]);
};

/** A failure the app has no words for: what happened, and its details. */
const Unknown = ({ error, at }: { error: unknown; at: "start" | "crash" }) => {
  const { t } = useTranslation();
  return (
    <ProblemPage
      details={technicalText(error)}
      onReload={reload}
      text={t(`problems.${at}.text`)}
      title={t(`problems.${at}.title`)}
    />
  );
};

/** Shown instead of the app when it could not start. */
export const StartProblem = ({
  error,
  onFolder,
}: {
  error: unknown;
  /**
   * Opens or makes a project folder elsewhere: the way out where the place
   * for new projects cannot be used.
   */
  onFolder?: (mode: "open" | "create") => void;
}) => {
  const { t } = useTranslation();
  const known = knownProblemOf(error);
  const until = known?.until;
  useRestartAfter(until);
  if (!known) {
    return <Unknown at="start" error={error} />;
  }
  const { text, title } = problemText(known);
  // A page that carries on by itself needs no button.
  return until ? (
    <ProblemPage text={text} title={title} waiting={t("problems.waiting")} />
  ) : (
    <ProblemPage onReload={reload} text={text} title={title}>
      {onFolder && known.code === "library-denied" ? (
        <>
          <Button
            data-variant="solid"
            onClick={() => {
              onFolder("create");
            }}
          >
            {t("start:folder.create")}
          </Button>
          <Button
            onClick={() => {
              onFolder("open");
            }}
          >
            {t("start:folder.open")}
          </Button>
        </>
      ) : null}
    </ProblemPage>
  );
};

interface BoundaryState {
  failure: { error: unknown } | null;
}

/**
 * Catches what goes wrong while a view is drawn, so the window shows a
 * way out instead of going blank. A class, because React offers error
 * boundaries in no other form.
 */
// oxlint-disable-next-line react/prefer-function-component -- see above
export class CrashBoundary extends Component<
  { children: ReactNode },
  BoundaryState
> {
  constructor(props: { children: ReactNode }) {
    super(props);
    this.state = { failure: null };
  }

  static getDerivedStateFromError(error: unknown): BoundaryState {
    return { failure: { error } };
  }

  // oxlint-disable-next-line class-methods-use-this -- React calls it on the instance
  override componentDidCatch(error: unknown): void {
    reportError(error);
  }

  override render(): ReactNode {
    const { failure } = this.state;
    return failure ? (
      <Unknown at="crash" error={failure.error} />
    ) : (
      this.props.children
    );
  }
}
