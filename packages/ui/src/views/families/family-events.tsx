import type { EventType, LifeEvent } from "@tilia/core";
import { Menu, MenuContent, MenuItem, MenuTrigger } from "@ui-sdk/react/menu";
import { MapPinIcon, PlusIcon } from "lucide-react";
import { useMemo, useState } from "react";

import { EventDialog } from "../../components/editors/event-dialog";
import { Section } from "../../components/page";
import { useTranslation } from "../../i18n";
import { useLabels } from "../../lib/labels";
import { useSnapshot } from "../../state/app";
import { sortFamilyEvents } from "./register";

const QUICK_TYPES: readonly EventType[] = [
  "marriage",
  "marriage_banns",
  "engagement",
  "divorce",
  "custom",
];

interface Editor {
  eventId?: string;
  type?: EventType;
}

interface EventRowProps {
  event: LifeEvent;
  onEdit: (eventId: string) => void;
}

const EventRow = ({ event, onEdit }: EventRowProps) => {
  const labels = useLabels();
  const place = labels.place(event.placeId, 2);
  return (
    <li>
      <button
        className="hover:bg-muted flex w-full flex-wrap items-baseline gap-x-3 rounded-md px-2 py-1.5 text-start"
        onClick={() => {
          onEdit(event.id);
        }}
        type="button"
      >
        <span className="text-muted-foreground w-24 shrink-0 text-xs tabular-nums">
          {labels.date(event.dateValue, "short") || "–"}
        </span>
        <span className="font-medium">{labels.event(event)}</span>
        {place ? (
          <span className="text-muted-foreground flex min-w-0 items-center gap-1 text-xs">
            <MapPinIcon aria-hidden="true" className="size-3 shrink-0" />
            <span className="truncate">{place}</span>
          </span>
        ) : null}
      </button>
    </li>
  );
};

/** Marriage, banns, engagement, divorce and other events of a union. */
export const FamilyEvents = ({ familyId }: { familyId: string }) => {
  const { t } = useTranslation("families");
  const snapshot = useSnapshot();
  const [editor, setEditor] = useState<Editor | null>(null);
  const events = useMemo(
    () => sortFamilyEvents(snapshot.eventsByFamily.get(familyId) ?? []),
    [snapshot, familyId]
  );
  const defaults = useMemo(
    () => ({ familyId, type: editor?.type }),
    [familyId, editor?.type]
  );

  return (
    <Section
      actions={
        <Menu>
          <MenuTrigger data-variant="ghost">
            <PlusIcon aria-hidden="true" />
            {t("detail.addEvent")}
          </MenuTrigger>
          <MenuContent>
            {QUICK_TYPES.map((type) => (
              <MenuItem
                key={type}
                onSelect={() => {
                  setEditor({ type });
                }}
                value={type}
              >
                {t(`domain:eventType.${type}`)}
              </MenuItem>
            ))}
          </MenuContent>
        </Menu>
      }
      title={t("detail.events")}
    >
      {events.length === 0 ? (
        <p className="text-muted-foreground px-2 text-sm">
          {t("detail.noEvents")}
        </p>
      ) : (
        <ol className="border-border bg-elevated flex flex-col rounded-lg border p-1">
          {events.map((event) => (
            <EventRow
              event={event}
              key={event.id}
              onEdit={(eventId) => {
                setEditor({ eventId });
              }}
            />
          ))}
        </ol>
      )}
      <EventDialog
        defaults={defaults}
        eventId={editor?.eventId}
        onOpenChange={(open) => {
          if (!open) {
            setEditor(null);
          }
        }}
        open={editor !== null}
      />
    </Section>
  );
};
