import { Input } from "@ui-sdk/react/input";
import {
  Menu,
  MenuContent,
  MenuItem,
  MenuSeparator,
  MenuTrigger,
} from "@ui-sdk/react/menu";
import {
  CopyIcon,
  EllipsisIcon,
  FrameIcon,
  PencilIcon,
  Trash2Icon,
} from "lucide-react";
import { useState } from "react";

import { useTranslation } from "../../i18n";
import { KeyTip } from "../../keys/key-tip";
import { announceDeleted } from "../../lib/undo-keys";
import { formatRoute } from "../../state/router";
import { POSTER_THEMES } from "./art";
import { useDesigns, usePreviews } from "./designs";
import type { ListedDesign } from "./designs";

/** The name of a design as a field, in its own place. */
const NameField = ({
  name,
  onDone,
}: {
  name: string;
  /** The name written, or `null` when it stays. */
  onDone: (name: string | null) => void;
}) => {
  const { t } = useTranslation("poster");
  const [written, setWritten] = useState(name);
  return (
    <form
      className="min-w-0 flex-1"
      onSubmit={(event) => {
        event.preventDefault();
        onDone(written);
      }}
    >
      <Input
        aria-label={t("designs.name")}
        autoFocus
        onBlur={() => {
          onDone(written);
        }}
        onFocus={(event) => {
          event.currentTarget.select();
        }}
        onKeyDown={(event) => {
          if (event.key === "Escape") {
            event.stopPropagation();
            onDone(null);
          }
        }}
        onValueChange={(value: string) => {
          setWritten(value);
        }}
        value={written}
      />
    </form>
  );
};

const DesignCard = ({
  listed: { design, name, open, route },
  preview,
  onDuplicate,
  onRemove,
  onRename,
}: {
  listed: ListedDesign;
  /** Its picture: `undefined` while it is read, `null` without one. */
  preview: string | null | undefined;
  onDuplicate: () => void;
  onRemove: () => void;
  onRename: (name: string) => void;
}) => {
  const { t } = useTranslation("poster");
  const [naming, setNaming] = useState(false);
  const more = t("designs.more", { name });
  return (
    <li className="border-border bg-elevated has-[a:hover]:bg-muted relative flex flex-col overflow-hidden rounded-xl border transition-colors">
      <span
        className="border-border relative grid aspect-[3/2] place-items-center border-b"
        style={{ background: POSTER_THEMES[design.look.theme].background }}
      >
        {preview ? (
          <img
            alt=""
            className="absolute inset-1.5 size-[calc(100%-0.75rem)] object-contain"
            src={preview}
          />
        ) : null}
        {preview === null ? (
          <FrameIcon
            aria-hidden="true"
            className="size-8"
            style={{ color: POSTER_THEMES[design.look.theme].line }}
          />
        ) : null}
      </span>
      <span className="flex min-h-14 items-center gap-1 py-2 ps-3 pe-1">
        {naming ? (
          <NameField
            name={name}
            onDone={(next) => {
              setNaming(false);
              if (next !== null && next.trim() !== name) {
                onRename(next);
              }
            }}
          />
        ) : (
          <span className="flex min-w-0 flex-1 flex-col">
            {/* The link covers the card; the menu lies over it. */}
            <a
              className="line-clamp-2 text-sm font-medium text-inherit no-underline after:absolute after:inset-0"
              href={formatRoute(route)}
            >
              {name}
            </a>
            {open ? (
              <span className="text-muted-foreground text-xs">
                {t("designs.open")}
              </span>
            ) : null}
          </span>
        )}
        <Menu>
          <KeyTip iconOnly label={more}>
            <MenuTrigger
              aria-label={more}
              className="relative"
              data-variant="ghost"
            >
              <EllipsisIcon aria-hidden="true" />
            </MenuTrigger>
          </KeyTip>
          <MenuContent>
            <MenuItem
              onSelect={() => {
                setNaming(true);
              }}
              value="rename"
            >
              <PencilIcon aria-hidden="true" />
              {t("designs.rename")}
            </MenuItem>
            <MenuItem onSelect={onDuplicate} value="duplicate">
              <CopyIcon aria-hidden="true" />
              {t("designs.duplicate")}
            </MenuItem>
            <MenuSeparator />
            <MenuItem onSelect={onRemove} value="delete">
              <Trash2Icon aria-hidden="true" className="text-destructive" />
              <span className="text-destructive">
                {t("common:actions.delete")}
              </span>
            </MenuItem>
          </MenuContent>
        </Menu>
      </span>
    </li>
  );
};

/** The kept designs at the start of Gestalten; nothing while there is none. */
export const DesignList = () => {
  const { t } = useTranslation("poster");
  const { add, designs, remove, rename } = useDesigns();
  const previews = usePreviews();
  if (designs.length === 0) {
    return null;
  }
  return (
    <section aria-labelledby="kept-designs" className="flex flex-col gap-3">
      <h2 className="m-0 text-base font-semibold" id="kept-designs">
        {t("designs.title")}
      </h2>
      <ul className="m-0 grid list-none grid-cols-2 gap-3 p-0 sm:grid-cols-3">
        {designs.map((listed) => (
          <DesignCard
            key={listed.row.id}
            listed={listed}
            preview={previews.get(listed.row.id)}
            onDuplicate={() => {
              void add(
                listed.design,
                previews.get(listed.row.id) ?? null,
                listed.name
              );
            }}
            onRemove={() => {
              void (async () => {
                if (await remove(listed.row.id)) {
                  announceDeleted(listed.name);
                }
              })();
            }}
            onRename={(name) => {
              void rename(listed.row.id, name);
            }}
          />
        ))}
      </ul>
      {/* What follows on the page are the kinds to begin with. */}
      <h2 className="m-0 mt-3 -mb-3 text-base font-semibold">
        {t("designs.fresh")}
      </h2>
    </section>
  );
};
