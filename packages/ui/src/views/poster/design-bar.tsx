import {
  BookmarkCheckIcon,
  BookmarkIcon,
  BookmarkPlusIcon,
  RotateCcwIcon,
} from "lucide-react";
import { useEffect, useState } from "react";

import { ActionBar } from "../../components/action-bar";
import type { PageAction } from "../../components/action-bar";
import { useTranslation } from "../../i18n";
import { announceUndoable } from "../../lib/undo-keys";
import { navigate } from "../../state/router";
import type { Route } from "../../state/router";
import { previewOf, sameDesign, useDesigns } from "./designs";
import type { Design, OpenDesign } from "./designs";
import type { PosterDrawing } from "./export";

interface DesignBarProps {
  /** The poster on screen. */
  now: Design;
  opened: OpenDesign | null;
  /** The poster on its sheet, once there is one. */
  laid: { fit: { width: number; height: number } } | null;
  /** The poster on screen is not the one chosen yet. */
  waits: boolean;
  background: string;
  drawingOf: () => PosterDrawing | null;
  /** The address of the poster on screen, as one of a kept design. */
  routeOf: (design: string) => Route;
}

/**
 * Keeps the poster on screen as a design. One press is enough: the name
 * comes from what it shows. An open design stays as it was kept until its
 * changes are taken over, or kept as another one.
 */
export const DesignBar = ({
  now,
  opened,
  laid,
  waits,
  background,
  drawingOf,
  routeOf,
}: DesignBarProps) => {
  const { t } = useTranslation("poster");
  const { add, update } = useDesigns();
  const [busy, setBusy] = useState(false);
  const changed = opened !== null && !sameDesign(now, opened.design);
  useEffect(() => {
    opened?.leave(changed ? now : null);
  }, [opened, changed, now]);

  const keep = async (
    store: (preview: string | null) => Promise<void>
  ): Promise<void> => {
    if (!laid) {
      return;
    }
    setBusy(true);
    await store(await previewOf(drawingOf(), laid.fit, background));
    setBusy(false);
  };
  const keepNew = async () => {
    await keep(async (preview) => {
      const id = await add(now, preview);
      if (id === undefined) {
        return;
      }
      navigate(routeOf(id), { replace: true });
      // Its changes became a design of their own: this one is as it was.
      opened?.leave(null);
      announceUndoable(t("designs.kept"), t("designs.keptWhere"));
    });
  };
  const takeOver = async () => {
    await keep(async (preview) => {
      if (opened && (await update(opened.id, now, preview))) {
        announceUndoable(t("designs.updated"), opened.name);
      }
    });
  };

  const disabled = busy || waits || !laid;
  const actions: PageAction[] = [];
  if (!opened) {
    actions.push({
      disabled,
      icon: BookmarkIcon,
      id: "keep-design",
      label: t("designs.keep"),
      priority: "aside",
      run: () => {
        void keepNew();
      },
    });
  } else if (changed) {
    actions.push(
      {
        disabled,
        icon: BookmarkPlusIcon,
        id: "keep-design-new",
        label: t("designs.keepNew"),
        priority: "rare",
        run: () => {
          void keepNew();
        },
      },
      {
        icon: RotateCcwIcon,
        id: "revert-design",
        label: t("designs.revert"),
        priority: "rare",
        run: () => {
          opened.leave(null);
          navigate(opened.route, { replace: true });
        },
      },
      {
        disabled,
        icon: BookmarkIcon,
        id: "keep-design",
        label: t("designs.update"),
        priority: "aside",
        run: () => {
          void takeOver();
        },
      }
    );
  } else {
    actions.push({
      disabled: true,
      icon: BookmarkCheckIcon,
      id: "keep-design",
      label: t("designs.isKept"),
      priority: "aside",
      run: () => {
        // Kept as it is: nothing to do.
      },
    });
  }
  return <ActionBar actions={actions} label={t("designs.title")} />;
};
