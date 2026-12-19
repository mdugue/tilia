import { primaryName } from "@urahn/core";
import type { TreeSnapshot } from "@urahn/core";
import type { ReactNode } from "react";

import { faceFrame, personCrop } from "../lib/face-frame";
import type { FaceFrame } from "../lib/face-frame";
import { useSnapshot } from "../state/app";
import { Morph } from "./morph";

export type AvatarSize = "xs" | "sm" | "md" | "lg" | "xl";

const SIZE_CLASS: Record<AvatarSize, string> = {
  lg: "size-14 text-lg",
  md: "size-8 text-xs",
  sm: "size-6 text-[0.625rem]",
  xl: "size-24 text-3xl",
  xs: "size-5 text-[0.5625rem]",
};

const initialOf = (text: string | null | undefined): string => {
  const first = text?.trim().codePointAt(0);
  return first === undefined ? "" : String.fromCodePoint(first).toUpperCase();
};

/**
 * What stands for a person's face: the portrait, else their initials.
 * Where the person has a region on the portrait ("here is the face"),
 * `frame` lays the picture so that this part is seen.
 */
export const faceOf = (
  snapshot: TreeSnapshot,
  personId: string
): { portrait: string | null; frame: FaceFrame | null; initials: string } => {
  const person = snapshot.persons.get(personId);
  const item = person?.primaryMediaId
    ? snapshot.media.get(person.primaryMediaId)
    : undefined;
  const portrait = item?.thumbnailDataUrl ?? null;
  const frame =
    item && portrait
      ? faceFrame(personCrop(snapshot, personId, item.id), item)
      : null;
  const name = primaryName(snapshot, personId);
  const initials =
    initialOf(name?.callName ?? name?.given) + initialOf(name?.surname);
  return { frame, initials: initials || "?", portrait };
};

const PERCENT = 100;
const percent = (share: number): string => `${share * PERCENT}%`;

/**
 * A picture in a frame that cuts it off: whole and cut about its middle,
 * or laid so that the frame shows one part of it.
 */
export const FaceImage = ({
  source,
  frame,
}: {
  source: string;
  frame: FaceFrame | null;
}) =>
  frame ? (
    <img
      alt=""
      className="absolute max-w-none"
      draggable={false}
      src={source}
      style={{
        height: percent(frame.height),
        left: percent(frame.left),
        top: percent(frame.top),
        width: percent(frame.width),
      }}
    />
  ) : (
    <img
      alt=""
      className="size-full object-cover"
      draggable={false}
      src={source}
    />
  );

interface PersonAvatarProps {
  personId: string;
  size?: AvatarSize;
  className?: string;
  /** Makes the portrait glide to and from the person's page (`Morph`). */
  morph?: { slot?: string; hero?: boolean };
}

const Face = ({
  personId,
  size,
  className,
}: {
  personId: string;
  size: AvatarSize;
  className: string;
}): ReactNode => {
  const snapshot = useSnapshot();
  if (!snapshot.persons.has(personId)) {
    return null;
  }
  const { portrait, frame, initials } = faceOf(snapshot, personId);
  const shape = `relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full ${SIZE_CLASS[size]} ${className}`;
  if (portrait) {
    return (
      <span aria-hidden="true" className={shape}>
        {/* A data URL from the project database, not a remote image. */}
        <FaceImage frame={frame} source={portrait} />
      </span>
    );
  }
  return (
    <span
      aria-hidden="true"
      className={`${shape} bg-muted text-muted-foreground font-semibold`}
    >
      {initials}
    </span>
  );
};

/**
 * A person's face: the portrait when one is set (`primaryMediaId`), else
 * their initials. Decorative: the name is always shown next to it.
 */
export const PersonAvatar = ({
  personId,
  size = "md",
  className = "",
  morph,
}: PersonAvatarProps): ReactNode => {
  const face = <Face className={className} personId={personId} size={size} />;
  if (!morph) {
    return face;
  }
  return (
    <Morph at={{ id: personId, section: "persons", ...morph }} part="figure">
      {face}
    </Morph>
  );
};

/**
 * The place of a portrait for a name that no person stands for yet: an
 * empty dashed ring, like an empty place on a tree.
 */
export const NameMark = ({
  size = "md",
  children,
}: {
  size?: AvatarSize;
  children?: ReactNode;
}) => (
  <span
    aria-hidden="true"
    className={`border-input inline-flex shrink-0 items-center justify-center rounded-full border border-dashed ${SIZE_CLASS[size]}`}
  >
    {children}
  </span>
);
