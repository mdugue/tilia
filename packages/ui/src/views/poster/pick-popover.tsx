import { Button } from "@ui-sdk/react/button";
import {
  Popover,
  PopoverClose,
  PopoverContent,
  PopoverTitle,
} from "@ui-sdk/react/popover";
import type { PopoverController } from "@ui-sdk/react/popover";
import {
  FileTextIcon,
  FrameIcon,
  GitForkIcon,
  RainbowIcon,
  RotateCcwIcon,
  UserMinusIcon,
  XIcon,
} from "lucide-react";
import { useEffect } from "react";
import type { MouseEvent, ReactNode } from "react";

import { TextField } from "../../components/editors/form-parts";
import { PersonText } from "../../components/person-text";
import { useTranslation } from "../../i18n";
import { useLabels } from "../../lib/labels";
import { formatRoute } from "../../state/router";
import { ColourChooser } from "./colour-choice";
import type { GroupHues } from "./colour-choice";
import { hueOf } from "./colours";
import type { LegendEntry } from "./colours";
import { useLeaveWays } from "./families-choice";
import type { KinScope, LeaveWay } from "./families-choice";
import type { PosterKind, PosterPart } from "./layout";
import type { Pick } from "./pick";

/*
 * What a press on the poster opens, beside the place pressed: the colour
 * of a group (a legend entry, a stem, a person's field), the title, or a
 * person with the ways on from them. On a phone it comes up as a sheet.
 */

interface PickContext {
  kind: PosterKind;
  part: PosterPart;
  rootId: string;
  /** Every group with a colour, to name a picked one. */
  legend: readonly LegendEntry[];
  groups: GroupHues;
  title: string;
  ownTitle: boolean;
  onTitle: (title: string | null) => void;
  /** Stems: whose descendants stand out, and how that changes. */
  markId: string | null;
  onMark: (personId: string | null) => void;
  /** The families that married in, and who of them is left out. */
  kin: KinScope;
  /** Everyone the poster shows now. */
  drawn: ReadonlySet<string>;
  onLeave: (way: LeaveWay) => void;
  /** Shows who a choice would take off, while it is pointed at. */
  onPreview: (personIds: ReadonlySet<string> | null) => void;
  /** The address of the poster shown otherwise. */
  hrefOf: (next: {
    id?: string;
    kind?: PosterKind;
    part?: PosterPart;
  }) => string;
}

/** A group's colour, chosen in place, and the way back to the set's. */
const GroupColour = ({
  item,
  groups,
}: {
  item: LegendEntry;
  groups: GroupHues;
}) => {
  const { t } = useTranslation("poster");
  return (
    <div className="flex flex-col gap-2">
      <ColourChooser
        hue={hueOf(item.group, groups.hues)}
        label={item.label}
        onChange={(hue) => {
          groups.setHue(item.label, hue);
        }}
      />
      {groups.isOwn(item.label) ? (
        <Button
          className="self-start"
          data-variant="ghost"
          onClick={() => {
            groups.resetOne(item.label);
          }}
        >
          <RotateCcwIcon aria-hidden="true" />
          {t("pick.setColour")}
        </Button>
      ) : null}
    </div>
  );
};

const GroupPick = ({
  item,
  groups,
}: {
  item: LegendEntry;
  groups: GroupHues;
}) => {
  const { t } = useTranslation("poster");
  return (
    <>
      <PopoverTitle>{item.label}</PopoverTitle>
      <p className="m-0 text-xs">{t("subtitle", { count: item.persons })}</p>
      <GroupColour groups={groups} item={item} />
    </>
  );
};

const TitlePick = ({ context }: { context: PickContext }) => {
  const { t } = useTranslation("poster");
  return (
    <>
      <PopoverTitle>{t("titleField")}</PopoverTitle>
      <TextField
        label={t("titleField")}
        onChange={(next) => {
          context.onTitle(next);
        }}
        value={context.title}
      />
      {context.ownTitle ? (
        <Button
          className="self-start"
          data-variant="ghost"
          onClick={() => {
            context.onTitle(null);
          }}
        >
          <RotateCcwIcon aria-hidden="true" />
          {t("pick.defaultTitle")}
        </Button>
      ) : null}
    </>
  );
};

/** A click that the browser sends to another tab or window. */
const elsewhere = (event: MouseEvent) =>
  event.metaKey || event.ctrlKey || event.shiftKey || event.altKey;

/** A line of the popover: as wide as its words need, over two lines if they must. */
const WAY = "h-auto min-h-9 justify-start py-1.5 text-start whitespace-normal";

/**
 * A way on from a person: a real link, so Cmd/Ctrl-click opens it in a
 * new tab and leaves the popover open; a plain click closes it behind.
 */
const Way = ({
  icon,
  children,
  href,
  close,
}: {
  icon: ReactNode;
  children: ReactNode;
  href: string;
  close: () => void;
}) => (
  <Button
    className={WAY}
    data-variant="ghost"
    onClick={(event: MouseEvent) => {
      if (!elsewhere(event)) {
        close();
      }
    }}
    render={(props) => (
      <a {...props} href={href}>
        {icon}
        {children}
      </a>
    )}
  />
);

/** Stems: marks a person's descendants on the poster, or takes the mark off. */
const MarkWay = ({
  personId,
  name,
  context,
  close,
}: {
  personId: string;
  name: string;
  context: PickContext;
  close: () => void;
}) => {
  const { t } = useTranslation("poster");
  const marking = context.markId === personId;
  return (
    <Button
      className={WAY}
      data-variant="ghost"
      onClick={() => {
        close();
        context.onMark(marking ? null : personId);
      }}
    >
      <GitForkIcon aria-hidden="true" />
      {marking ? t("mark.clear") : t("pick.descendants", { name })}
    </Button>
  );
};

/**
 * Leaves the family of the person pressed out, or who came before or
 * after them, each with how many that is: pointed at, it shows on the
 * poster who would go.
 */
const LeaveWays = ({
  personId,
  context,
  close,
}: {
  personId: string;
  context: PickContext;
  close: () => void;
}) => {
  const { t } = useTranslation("poster");
  const { drawn, kin, onLeave, onPreview } = context;
  const ways = useLeaveWays(personId, kin, drawn);
  const clear = () => {
    onPreview(null);
  };
  // Closed under a resting pointer, the line says no goodbye of its own.
  useEffect(
    () => () => {
      onPreview(null);
    },
    [onPreview]
  );
  if (ways.length === 0) {
    return null;
  }
  return (
    <div className="flex flex-col">
      {ways.map((way) => {
        const show = () => {
          onPreview(way.personIds);
        };
        return (
          <Button
            className={WAY}
            data-variant="ghost"
            key={way.key}
            onBlur={clear}
            onClick={() => {
              close();
              onLeave(way);
            }}
            onFocus={show}
            onPointerEnter={show}
            onPointerLeave={clear}
          >
            <UserMinusIcon aria-hidden="true" />
            <span className="min-w-0 flex-1">{way.label}</span>
            <span className="text-muted-foreground text-xs font-normal whitespace-nowrap">
              {t("subtitle", { count: way.personIds.size })}
            </span>
          </Button>
        );
      })}
    </div>
  );
};

const PersonPick = ({
  personId,
  group,
  context,
  close,
}: {
  personId: string;
  group: number | null;
  context: PickContext;
  close: () => void;
}) => {
  const { t } = useTranslation("poster");
  const labels = useLabels();
  const name = labels.person(personId, "short");
  const item =
    group === null
      ? undefined
      : context.legend.find((entry) => entry.group === group);
  const { kind, part } = context;
  const around =
    kind === "stems"
      ? t("pick.highlight", { name })
      : t("pick.around", { name });
  return (
    <>
      <PopoverTitle>
        <PersonText personId={personId} />
      </PopoverTitle>
      <LeaveWays close={close} context={context} personId={personId} />
      {item ? (
        <>
          <p className="m-0 text-xs">
            {t("pick.colourOf", { name: item.label })}
          </p>
          <GroupColour groups={context.groups} item={item} />
        </>
      ) : null}
      <div className="flex flex-col">
        {kind === "stems" ? (
          <MarkWay
            close={close}
            context={context}
            name={name}
            personId={personId}
          />
        ) : null}
        {personId === context.rootId ? null : (
          <Way
            close={close}
            href={context.hrefOf({
              id: personId,
              // Everyone is no one's poster: show their ancestors.
              part:
                part === "everyone" && kind !== "stems" ? "ancestors" : part,
            })}
            icon={<FrameIcon aria-hidden="true" />}
          >
            {around}
          </Way>
        )}
        {kind === "fan" ? null : (
          <Way
            close={close}
            href={context.hrefOf({ id: personId, kind: "fan", part: "both" })}
            icon={<RainbowIcon aria-hidden="true" />}
          >
            {t("pick.asFan")}
          </Way>
        )}
        <Way
          close={close}
          href={formatRoute({ id: personId, view: "person" })}
          icon={<FileTextIcon aria-hidden="true" />}
        >
          {t("persons:detail.showProfile")}
        </Way>
      </div>
    </>
  );
};

const PickBody = ({
  pick,
  context,
  close,
}: {
  pick: Pick;
  context: PickContext;
  close: () => void;
}) => {
  if (pick.kind === "title") {
    return <TitlePick context={context} />;
  }
  if (pick.kind === "person") {
    return (
      <PersonPick
        close={close}
        context={context}
        group={pick.group}
        personId={pick.personId}
      />
    );
  }
  const item = context.legend.find((entry) => entry.group === pick.group);
  return item ? <GroupPick groups={context.groups} item={item} /> : null;
};

/** The popover a press on the poster opens; `controller.open` places it. */
export const PickPopover = ({
  controller,
  context,
}: {
  controller: PopoverController<Pick>;
  context: PickContext;
}) => {
  const { t } = useTranslation("common");
  return (
    <Popover controller={controller} presentation="auto">
      <PopoverContent<Pick> data-kind="poster-panel" sideOffset={8}>
        {(state) =>
          state.payload ? (
            <>
              <PopoverClose
                aria-label={t("actions.close")}
                data-kind="poster-panel-close"
                data-variant="ghost"
              >
                <XIcon aria-hidden="true" />
              </PopoverClose>
              <PickBody
                close={() => {
                  controller.close();
                }}
                context={context}
                pick={state.payload}
              />
            </>
          ) : null
        }
      </PopoverContent>
    </Popover>
  );
};
