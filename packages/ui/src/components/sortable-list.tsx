import {
  createChange,
  createReorder,
  definePrimitive,
  elements,
  reorderMessage,
} from "@ui-sdk/core";
import type { ReorderDraft, ReorderMessage } from "@ui-sdk/core";
import { createParts } from "@ui-sdk/react/primitive";
import { GripVerticalIcon } from "lucide-react";
import { useId, useMemo } from "react";
import type { ReactNode } from "react";
import { flushSync } from "react-dom";

import { useTranslation } from "../i18n";
import { cssMs, cssToken } from "../lib/css-token";
import { prefersReducedMotion } from "./canvas/canvas";

/*
 * A list whose order a person sets: an item is dragged by its handle with
 * a mouse, a finger or a pen, or picked up with Space on the handle and
 * moved with the arrow keys (ui-sdk `createReorder`). Screen readers hear
 * every step. The list tells its owner the new order once, on the drop.
 */

interface SortableOptions {
  /** The keys of the items, in their order. */
  value?: string[];
  onValueChange?: (value: string[]) => void;
  /** What an item is called when the steps are read out. */
  itemLabel?: (key: string) => string | undefined;
  /** The sentence read out for a step. */
  message?: (message: ReorderMessage) => string;
}

interface SortableState {
  value: string[];
  moving: ReorderDraft | null;
}

/**
 * The items that stay where the hand is not glide to their new places;
 * the one under the pointer follows it and glides in on the drop.
 */
const glide = (
  items: () => readonly { key: string; el: HTMLElement }[],
  commit: () => void
): void => {
  if (prefersReducedMotion()) {
    commit();
    return;
  }
  const before = new Map(
    items().map(({ key, el }) => [key, el.getBoundingClientRect()])
  );
  flushSync(commit);
  const root = getComputedStyle(document.documentElement);
  const easing = cssToken(root, "--urahn-ease", "ease-out");
  const duration = cssMs(root, "--urahn-glide");
  const moved = items().filter(
    ({ el }) => !Object.hasOwn(el.dataset, "dragging")
  );
  for (const { el } of moved) {
    el.getAnimations()
      .find(({ id }) => id === "sortable-glide")
      ?.cancel();
  }
  const after = moved.map(({ el }) => el.getBoundingClientRect());
  for (const [index, { key, el }] of moved.entries()) {
    const from = before.get(key);
    const to = after[index];
    const y = from && to ? from.top - to.top : 0;
    if (Math.abs(y) >= 1) {
      el.animate([{ translate: `0 ${y}px` }, { translate: "0 0" }], {
        duration,
        easing,
        id: "sortable-glide",
      });
    }
  }
};

const sortableList = definePrimitive({
  api: (context) => {
    const change = createChange(context);
    return {
      reorder: createReorder(context, {
        draft: "moving",
        key: "value",
        label: (key) => context.options().itemLabel?.(key),
        message: (message) =>
          context.options().message?.(message) ?? reorderMessage(message),
        set: (value, details) => change("value", value, details),
        slot: "item",
        step: (commit) => {
          glide(() => elements(context, "item"), commit);
        },
      }),
    };
  },
  controlled: ["value"],
  name: "sortable-list",
  options: {
    itemLabel: "value",
    message: "value",
    onValueChange: "callback",
    value: "value",
  },
  slots: (slot) => ({
    handle: slot<{ value: string }>({
      attrs: (state, part) => ({
        "data-moving": part.api.reorder.moving(state, part.key)
          ? ""
          : undefined,
        style: "touch-action:none",
        type: "button",
      }),
      on: {
        keydown: (event, { api, key }) => {
          api.reorder.keydown(event, key);
        },
        pointerdown: (event, { api, key }) => {
          api.reorder.pointerdown(event, key);
        },
      },
      props: { value: "string" },
    }),
    item: slot<{ value: string }>({
      attrs: (state, part) => ({
        "data-dragging": part.api.reorder.dragging(state, part.key)
          ? ""
          : undefined,
        "data-moving": part.api.reorder.moving(state, part.key)
          ? ""
          : undefined,
      }),
      bind: (el, part) => part.api.reorder.bind(el, part),
      props: { value: "string" },
    }),
    root: slot<object, { order: string[] }>({
      state: (state, { api }) => ({ order: api.reorder.order(state) }),
    }),
  }),
  state: (options: SortableOptions): SortableState => ({
    moving: null,
    value: options.value ?? [],
  }),
  sync: (options) =>
    options.value === undefined ? {} : { value: options.value },
});

const parts = createParts(sortableList, {
  handle: "button",
  item: "li",
  root: "ol",
});

interface SortableListProps {
  /** The keys of the items, in their order. */
  order: readonly string[];
  /** The new order, once, when an item is dropped somewhere else. */
  onOrderChange: (order: string[]) => void;
  /** What an item is called, for the steps that are read out. */
  itemLabel: (key: string) => string;
  /** The items, rendered in the order given (it changes while one moves). */
  children: (order: readonly string[]) => ReactNode;
  /** Rows after the items that are not moved, like removed ones. */
  after?: ReactNode;
  className?: string;
}

/**
 * An `<ol>` that holds the order while an item moves. Each item is a
 * `SortableItem`, moved by the `SortableHandle` inside it.
 */
export const SortableList = ({
  order,
  onOrderChange,
  itemLabel,
  children,
  after,
  className,
}: SortableListProps) => {
  const { t } = useTranslation("common");
  const value = useMemo(() => [...order], [order]);
  const message = (step: ReorderMessage): string =>
    t(`sortable.${step.type}`, {
      name: step.label,
      position: step.position,
      total: step.total,
    });
  return (
    <parts.Root
      className={className}
      itemLabel={itemLabel}
      message={message}
      onValueChange={onOrderChange}
      value={value}
    >
      {(state) => (
        <>
          {children(state.order)}
          {after}
        </>
      )}
    </parts.Root>
  );
};

/** An item of a `SortableList`: an `<li>` that keeps its place by `value`. */
export const SortableItem = parts.Item;

/**
 * The grip an item is moved by: dragged, or Space and the arrow keys. Its
 * name says whose it is; the way to use it is read out after the name.
 */
export const SortableHandle = ({
  value,
  label,
}: {
  /** The key of the item it moves. */
  value: string;
  label: string;
}) => {
  const { t } = useTranslation("common");
  const hint = useId();
  return (
    <>
      <parts.Handle aria-describedby={hint} aria-label={label} value={value}>
        <GripVerticalIcon aria-hidden="true" className="size-4" />
      </parts.Handle>
      <span className="sr-only" id={hint}>
        {t("sortable.hint")}
      </span>
    </>
  );
};
