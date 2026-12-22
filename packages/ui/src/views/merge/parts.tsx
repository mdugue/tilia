import { Button } from "@ui-sdk/react/button";
import { UserRoundXIcon, Undo2Icon } from "lucide-react";
import type { ReactNode } from "react";

import { useTranslation } from "../../i18n";
import { forgetAnswer, setApart } from "../../state/merging";

/** What a tab is about, above its list, with what acts on all of it. */
export const Lead = ({
  children,
  action,
}: {
  children: ReactNode;
  action?: ReactNode;
}) => (
  <div className="flex flex-wrap items-center gap-x-4 gap-y-2 pt-4 pb-1">
    <p className="text-muted-foreground m-0 min-w-0 flex-1 basis-80 text-sm text-pretty">
      {children}
    </p>
    {action}
  </div>
);

/**
 * Says that a pair found by the app is two persons, or takes that back.
 * `slim`: only its sign on a phone, where the row is the person's name.
 */
export const ApartButton = ({
  isApart,
  xref,
  slim = false,
}: {
  isApart: boolean;
  slim?: boolean;
  xref: string | null;
}) => {
  const { t } = useTranslation("transfer");
  const Sign = isApart ? Undo2Icon : UserRoundXIcon;
  return xref ? (
    <Button
      data-variant="ghost"
      onClick={() => {
        if (isApart) {
          forgetAnswer(xref);
        } else {
          setApart(xref);
        }
      }}
    >
      {slim ? <Sign aria-hidden="true" className="md:hidden" /> : null}
      <span className={slim ? "max-md:sr-only" : undefined}>
        {isApart ? t("merge.gains.same") : t("merge.gains.apart")}
      </span>
    </Button>
  ) : null;
};
