import { primaryName } from "@urahn/core";
import type { TreeSnapshot } from "@urahn/core";
import type { ReactNode } from "react";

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

/** What stands for a person's face: the portrait, else their initials. */
export const faceOf = (
  snapshot: TreeSnapshot,
  personId: string
): { portrait: string | null; initials: string } => {
  const person = snapshot.persons.get(personId);
  const portrait = person?.primaryMediaId
    ? (snapshot.media.get(person.primaryMediaId)?.thumbnailDataUrl ?? null)
    : null;
  const name = primaryName(snapshot, personId);
  const initials =
    initialOf(name?.callName ?? name?.given) + initialOf(name?.surname);
  return { initials: initials || "?", portrait };
};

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
  const { portrait, initials } = faceOf(snapshot, personId);
  const shape = `inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full ${SIZE_CLASS[size]} ${className}`;
  if (portrait) {
    return (
      <span aria-hidden="true" className={shape}>
        {/* A data URL from the project database, not a remote image. */}
        <img
          alt=""
          className="size-full object-cover"
          draggable={false}
          src={portrait}
        />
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
