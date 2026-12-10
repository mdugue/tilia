import { ExternalLinkIcon } from "lucide-react";

/** A link to another website; it opens beside the app. */
export const ExternalLink = ({
  href,
  label,
}: {
  href: string;
  label: string;
}) => (
  <a
    className="text-primary inline-flex items-center gap-1 text-xs no-underline hover:underline"
    href={href}
    rel="noopener noreferrer"
    target="_blank"
  >
    <ExternalLinkIcon aria-hidden="true" className="size-3.5" />
    {label}
  </a>
);
