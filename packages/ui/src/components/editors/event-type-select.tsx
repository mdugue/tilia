import { Field, FieldLabel } from "@ui-sdk/react/field";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectGroupLabel,
  SelectItem,
  SelectItemIndicator,
  SelectList,
  SelectScrollDownArrow,
  SelectScrollUpArrow,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
} from "@ui-sdk/react/select";
import type { ListData } from "@ui-sdk/react/select";
import { EVENT_TYPES } from "@urahn/core";
import type { EventType, FamilyType } from "@urahn/core";
import { ChevronDownIcon, ChevronUpIcon } from "lucide-react";
import { useMemo } from "react";

import { useTranslation } from "../../i18n";
import { eventTitle } from "../../lib/labels";
import { EVENT_TYPE_GROUPS, FAMILY_EVENT_TYPES } from "./event-draft";

interface EventTypeSelectProps {
  value: EventType;
  onChange: (type: EventType) => void;
  /** Offer only the types that make sense for a union. */
  family: boolean;
  /** Types to leave out, unless one of them is the current value. */
  omit?: readonly EventType[];
  /** The kind of the union, whose words some types take (D-113). */
  familyType?: FamilyType;
}

const NO_TYPES: readonly EventType[] = [];

const isEventType = (value: unknown): value is EventType =>
  EVENT_TYPES.some((type) => type === value);

export const EventTypeSelect = ({
  value,
  onChange,
  family,
  omit = NO_TYPES,
  familyType,
}: EventTypeSelectProps) => {
  const { t } = useTranslation("persons");
  const groups = useMemo(() => {
    const allowed = (type: EventType) =>
      type === value ||
      ((!family || FAMILY_EVENT_TYPES.includes(type)) && !omit.includes(type));
    return EVENT_TYPE_GROUPS.map((group) => ({
      id: group.id,
      items: group.types.filter(allowed).map((type) => ({
        label: eventTitle({ customLabel: null, type }, t, familyType),
        value: type,
      })),
      label: t(`eventEditor.group.${group.id}`),
    })).filter((group) => group.items.length > 0);
  }, [family, familyType, omit, value, t]);
  const custom = { label: t("domain:eventType.custom"), value: "custom" };
  const offersCustom = value === "custom" || !omit.includes("custom");
  const items: ListData = [
    ...groups.map((group) => ({
      items: group.items,
      label: group.label,
      type: "group" as const,
    })),
    ...(offersCustom ? [{ type: "separator" as const }, custom] : []),
  ];

  return (
    <Field>
      <FieldLabel>{t("eventEditor.type")}</FieldLabel>
      <Select
        items={items}
        onValueChange={(next: string | string[] | null) => {
          if (isEventType(next)) {
            onChange(next);
          }
        }}
        value={value}
      >
        <SelectTrigger className="w-full">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {/* The list is long: a resting pointer scrolls it, as in a system menu. */}
          <SelectScrollUpArrow>
            <ChevronUpIcon aria-hidden />
          </SelectScrollUpArrow>
          <SelectList>
            {groups.map((group) => (
              <SelectGroup key={group.id}>
                <SelectGroupLabel>{group.label}</SelectGroupLabel>
                {group.items.map((item) => (
                  <SelectItem key={item.value} value={item.value}>
                    {item.label}
                    <SelectItemIndicator />
                  </SelectItem>
                ))}
              </SelectGroup>
            ))}
            {offersCustom ? (
              <>
                <SelectSeparator />
                <SelectItem value={custom.value}>
                  {custom.label}
                  <SelectItemIndicator />
                </SelectItem>
              </>
            ) : null}
          </SelectList>
          <SelectScrollDownArrow>
            <ChevronDownIcon aria-hidden />
          </SelectScrollDownArrow>
        </SelectContent>
      </Select>
    </Field>
  );
};
