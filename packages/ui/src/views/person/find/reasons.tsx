import type { LucideIcon } from "lucide-react";

/** Reasons of one kind under a spoken label, each with the sign of its kind; none, no list. */
export const Reasons = ({
  icon: Icon,
  label,
  reasons,
  tone,
}: {
  icon: LucideIcon;
  label: string;
  reasons: readonly string[];
  tone: string;
}) =>
  reasons.length > 0 ? (
    <ul
      aria-label={label}
      className="m-0 flex list-none flex-col gap-1 p-0 text-sm"
    >
      {reasons.map((reason) => (
        <li className="flex items-start gap-2" key={reason}>
          <Icon
            aria-hidden="true"
            className={`mt-0.5 size-4 shrink-0 ${tone}`}
          />
          {reason}
        </li>
      ))}
    </ul>
  ) : null;
