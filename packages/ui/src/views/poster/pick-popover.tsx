import { Button } from "@ui-sdk/react/button";
import { Popover, PopoverContent, PopoverTitle } from "@ui-sdk/react/popover";
import type { PopoverController } from "@ui-sdk/react/popover";
import {
  FileTextIcon,
  FrameIcon,
  RainbowIcon,
  RotateCcwIcon,
} from "lucide-react";
import type { ReactNode } from "react";

import { TextField } from "../../components/editors/form-parts";
import { PersonText } from "../../components/person-text";
import { useTranslation } from "../../i18n";
import { useLabels } from "../../lib/labels";
import { navigate } from "../../state/router";
import { ColourChooser } from "./colour-choice";
import type { GroupHues } from "./colour-choice";
import { hueOf } from "./colours";
import type { LegendItem, PosterKind, PosterPart } from "./layout";
import type { Pick } from "./pick";

/*
 * What a press on the poster opens, beside the place pressed: the colour
 * of a group (a legend entry, a stem, a person's field), the title, or a
 * person with the ways on from them. On a phone it comes up as a sheet.
 */

export interface PickContext {
  kind: PosterKind;
  part: PosterPart;
  rootId: string;
  legend: readonly LegendItem[];
  groups: GroupHues;
  title: string;
  ownTitle: boolean;
  onTitle: (title: string | null) => void;
  onShow: (next: { id?: string; kind?: PosterKind; part?: PosterPart }) => void;
}

/** A group's colour, chosen in place, and the way back to the set's. */
const GroupColour = ({
  item,
  groups,
}: {
  item: LegendItem;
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
  item: LegendItem;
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

/** A way on from a person, closing the popover behind it. */
const Way = ({
  icon,
  children,
  onPress,
}: {
  icon: ReactNode;
  children: ReactNode;
  onPress: () => void;
}) => (
  <Button
    className="h-auto min-h-9 justify-start py-1.5 text-start whitespace-normal"
    data-variant="ghost"
    onClick={onPress}
  >
    {icon}
    {children}
  </Button>
);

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
  const go = (next: Parameters<PickContext["onShow"]>[0]) => {
    close();
    context.onShow(next);
  };
  return (
    <>
      <PopoverTitle>
        <PersonText personId={personId} />
      </PopoverTitle>
      {item ? (
        <>
          <p className="m-0 text-xs">
            {t("pick.colourOf", { name: item.label })}
          </p>
          <GroupColour groups={context.groups} item={item} />
        </>
      ) : null}
      <div className="flex flex-col">
        {personId === context.rootId ? null : (
          <Way
            icon={<FrameIcon aria-hidden="true" />}
            onPress={() => {
              go({
                id: personId,
                // Everyone is no one's poster: show their ancestors.
                part:
                  part === "everyone" && kind !== "stems" ? "ancestors" : part,
              });
            }}
          >
            {around}
          </Way>
        )}
        {kind === "fan" ? null : (
          <Way
            icon={<RainbowIcon aria-hidden="true" />}
            onPress={() => {
              go({ id: personId, kind: "fan", part: "both" });
            }}
          >
            {t("pick.asFan")}
          </Way>
        )}
        <Way
          icon={<FileTextIcon aria-hidden="true" />}
          onPress={() => {
            close();
            navigate({ id: personId, view: "person" });
          }}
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
}) => (
  <Popover controller={controller} presentation="auto">
    <PopoverContent<Pick> data-kind="poster-panel" sideOffset={8}>
      {(state) =>
        state.payload ? (
          <PickBody
            close={() => {
              controller.close();
            }}
            context={context}
            pick={state.payload}
          />
        ) : null
      }
    </PopoverContent>
  </Popover>
);
