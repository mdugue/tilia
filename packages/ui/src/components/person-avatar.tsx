import { primaryName } from "@tilia/core";
import type { Sex } from "@tilia/core";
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

/** Initials sit on a soft tint of the sex colour, so lists stay scannable. */
const TINT_CLASS: Record<Sex, string> = {
  F: "bg-sex-f/15 text-sex-f",
  M: "bg-sex-m/15 text-sex-m",
  U: "bg-sex-u/15 text-sex-u",
  X: "bg-sex-x/15 text-sex-x",
};

const initialOf = (text: string | null | undefined): string => {
  const first = text?.trim().codePointAt(0);
  return first === undefined ? "" : String.fromCodePoint(first).toUpperCase();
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
  const person = snapshot.persons.get(personId);
  if (!person) {
    return null;
  }
  const portrait = person.primaryMediaId
    ? snapshot.media.get(person.primaryMediaId)?.thumbnailDataUrl
    : null;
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
  const name = primaryName(snapshot, personId);
  const initials =
    initialOf(name?.callName ?? name?.given) + initialOf(name?.surname);
  return (
    <span
      aria-hidden="true"
      className={`${shape} font-semibold ${TINT_CLASS[person.sex]}`}
    >
      {initials || "?"}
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
    <Morph kind="person" id={personId} part="avatar" {...morph}>
      {face}
    </Morph>
  );
};
