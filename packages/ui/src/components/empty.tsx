import type { ComponentProps } from "react";

/**
 * What a place shows while it has nothing to show, built like shadcn's
 * `Empty`: a frame with a header (picture, title, description) and, if
 * there is a way on, its content. `page` fills a page or a list that is
 * empty; `section` stands quietly inside one block of a page that has
 * more to show. The look lives in `styles.css` (`[data-slot^="empty"]`).
 */
interface EmptyProps extends ComponentProps<"div"> {
  size?: "page" | "section";
}

export const Empty = ({ size = "page", ...props }: EmptyProps) => (
  <div data-size={size} data-slot="empty" {...props} />
);

export const EmptyHeader = (props: ComponentProps<"div">) => (
  <div data-slot="empty-header" {...props} />
);

/** The picture above the title, usually one icon in a quiet circle. */
export const EmptyMedia = (props: ComponentProps<"div">) => (
  <div aria-hidden="true" data-slot="empty-media" {...props} />
);

export const EmptyTitle = (props: ComponentProps<"p">) => (
  <p data-slot="empty-title" {...props} />
);

export const EmptyDescription = (props: ComponentProps<"p">) => (
  <p data-slot="empty-description" {...props} />
);

/** The way on: a button or a link, under the header. */
export const EmptyContent = (props: ComponentProps<"div">) => (
  <div data-slot="empty-content" {...props} />
);
