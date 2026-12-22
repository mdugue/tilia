import { Button } from "@ui-sdk/react/button";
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

/** Says that a pair found by the app is two persons, or takes that back. */
export const ApartButton = ({
  isApart,
  xref,
}: {
  isApart: boolean;
  xref: string | null;
}) => {
  const { t } = useTranslation("transfer");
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
      {isApart ? t("merge.gains.same") : t("merge.gains.apart")}
    </Button>
  ) : null;
};
