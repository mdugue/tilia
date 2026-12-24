/** What a page collects, laid out of paper (`scripts/paper`). */
type Motif =
  | "checked"
  | "families"
  | "kinship"
  | "media"
  | "numbers"
  | "persons"
  | "places"
  | "poster"
  | "sources"
  | "tree";

interface EmptyPictureProps {
  className?: string;
  motif: Motif;
}

/**
 * The picture of a page that has nothing yet, in place of `EmptyMedia`: it
 * shows what will be found here. A search or a filter without a hit keeps the
 * quiet icon, because there the page is not empty.
 */
export const EmptyPicture = ({ className, motif }: EmptyPictureProps) => (
  <img
    alt=""
    className={className}
    data-slot="empty-picture"
    height={480}
    src={new URL(`../assets/paper/paper-${motif}.webp`, import.meta.url).href}
    width={640}
  />
);
