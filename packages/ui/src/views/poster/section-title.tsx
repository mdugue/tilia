import { Switch, SwitchThumb } from "@ui-sdk/react/switch";
import type { ReactNode } from "react";

import { PlusMark } from "../../components/plus-mark";
/** The heading of a block in the poster's side panel. */
export const SectionTitle = ({ children }: { children: string }) => (
  <h2 className="text-muted-foreground m-0 text-xs font-medium">{children}</h2>
);

/** A switch with its label, the whole row pressable. */
export const SwitchRow = ({
  checked,
  onChange,
  children,
  plus = false,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  children: ReactNode;
  /** Marks the switch as part of Urahn Plus (`state/plus.ts`). */
  plus?: boolean;
}) => (
  <label className="flex items-center gap-3 text-sm">
    <Switch
      checked={checked}
      onCheckedChange={(next: boolean) => {
        onChange(next);
      }}
    >
      <SwitchThumb />
    </Switch>
    {children}
    {plus ? <PlusMark /> : null}
  </label>
);
