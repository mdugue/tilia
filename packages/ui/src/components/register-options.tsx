import {
  Popover,
  PopoverContent,
  PopoverTitle,
  PopoverTrigger,
} from "@ui-sdk/react/popover";
import { SlidersHorizontalIcon } from "lucide-react";
import type { ReactNode } from "react";

interface RegisterOptionsProps {
  /** The button's word, hidden on a phone. */
  label: string;
  /** The heading inside, which also names the button. */
  title: string;
  children: ReactNode;
}

/**
 * How a register is shown (grouping, a tree or a list, what counts): one
 * button at the end of the page's toolbar that opens its options.
 */
export const RegisterOptions = ({
  label,
  title,
  children,
}: RegisterOptionsProps) => (
  <Popover>
    <PopoverTrigger
      aria-label={title}
      className="w-auto shrink-0 gap-1.5 px-2.5"
    >
      <SlidersHorizontalIcon aria-hidden="true" />
      <span className="max-md:sr-only">{label}</span>
    </PopoverTrigger>
    <PopoverContent className="urahn-scroll max-h-[70dvh] w-72">
      <PopoverTitle>{title}</PopoverTitle>
      {children}
    </PopoverContent>
  </Popover>
);
