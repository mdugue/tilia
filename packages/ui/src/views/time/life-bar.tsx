import { HoverCardTrigger } from "@ui-sdk/react/hover-card";
import type { CSSProperties } from "react";

import { PersonAvatar } from "../../components/person-avatar";
import { personCard } from "../../components/person-card";
import { usePersonLink } from "../../components/person-link";
import { usePale } from "../family/lit";
import type { Life } from "../family/rows";
import type { Tint } from "../family/tints";
import { useNamed } from "../tree/picture/pointed";
import { EDGE } from "./layout";
import type { Scale } from "./layout";
import { isNameBefore } from "./rows";

/** A life of a few days is still to be seen. */
export const LEAST = 4;
/** About as wide as one letter of a name, and what stands around it. */
const LETTER = 7;
const AROUND_NAME = 24;
/** A face beside the name, with the room around it. */
const FACE = 32;
/** From here on there is room for the dates as well. */
const WIDE = 640;

const tintStyle = (tint: Tint): CSSProperties =>
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- React's style type knows no custom properties
  ({ "--tint": tint }) as CSSProperties;

/**
 * One life: as long as it was, with the name beside it. Close up the bar has
 * room for the face and the name, which stay in view as long as it does.
 */
export const LifeBar = ({
  life: { personId, years },
  axis: { from, scale, width: whole },
  before,
  faced,
  isRoot,
  href,
  tint,
}: {
  life: Life;
  axis: Scale;
  /** The side the names of this generation stand on. */
  before: boolean;
  /** Close enough for a face. */
  faced: boolean;
  isRoot: boolean;
  href: string;
  tint: Tint;
}) => {
  const pale = usePale(personId);
  const named = useNamed() === personId;
  const { dates, link, name } = usePersonLink(personId, href, isRoot);
  const x = EDGE + (years.from - from) * scale;
  const width = Math.max(LEAST, (years.to - years.from) * scale);
  const shown = whole >= WIDE && dates ? dates : null;
  const room =
    (name.length + (shown?.length ?? 0)) * LETTER +
    AROUND_NAME +
    (faced ? FACE : 0);
  const isInside = faced && width >= room;
  const isBefore = !isInside && isNameBefore({ width, x }, room, whole, before);
  return (
    <HoverCardTrigger
      {...link}
      {...pale}
      className="urahn-life"
      controller={personCard}
      data-elsewhere={named ? "" : undefined}
      data-inside={isInside ? "" : undefined}
      data-name-before={isBefore ? "" : undefined}
      href={href}
      payload={personId}
      style={{
        ...tintStyle(tint),
        width: isInside ? width : undefined,
        ...(isBefore
          ? { insetInlineEnd: whole - x - width }
          : { insetInlineStart: x }),
      }}
    >
      <span
        className="urahn-life-bar"
        data-open-end={years.ends ? undefined : ""}
        data-open-start={years.born ? undefined : ""}
        style={{ width }}
      />
      {/* Another element inside than beside: it comes, and does not jump. */}
      <span className="urahn-life-name" key={isInside ? "inside" : "beside"}>
        {faced ? <PersonAvatar personId={personId} size="xs" /> : null}
        <span>{name}</span>
        {shown ? <small>{shown}</small> : null}
      </span>
    </HoverCardTrigger>
  );
};
