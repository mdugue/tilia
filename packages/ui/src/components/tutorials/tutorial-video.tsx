import {
  createDialogController,
  Dialog,
  DialogBackdrop,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@ui-sdk/react/dialog";
import { Tooltip, TooltipContent, TooltipTrigger } from "@ui-sdk/react/tooltip";
import { ArrowUpRightIcon, PlayIcon, XIcon } from "lucide-react";

import { useLocale, useTranslation } from "../../i18n";
import { useApp } from "../../state/app";
import {
  tutorialDuration,
  tutorialPlayerUrl,
  tutorialPoster,
  tutorialSpokenIn,
  tutorialWatchUrl,
} from "./tutorials";
import type { TutorialId } from "./tutorials";

const player = createDialogController<TutorialId>();

/**
 * Plays a tutorial in the app. The click that calls this is the consent to
 * load YouTube's player; nothing comes from YouTube before it.
 */
export const openTutorial = (id: TutorialId): void => {
  void player.open({ payload: id });
};

/** The player itself, mounted once by the app. */
export const TutorialPlayer = () => {
  const { t } = useTranslation("welcome");
  const locale = useLocale();
  const host = useApp((state) => state.platform?.kind ?? "web");
  return (
    <Dialog controller={player}>
      <DialogBackdrop />
      <DialogContent<TutorialId> data-size="video">
        {({ payload }) =>
          payload ? (
            <>
              <div className="flex items-start gap-3">
                <div className="flex min-w-0 flex-1 flex-col">
                  <DialogTitle>{t(`videos.items.${payload}`)}</DialogTitle>
                  <DialogDescription>
                    {tutorialSpokenIn(payload, locale)
                      ? tutorialDuration(payload)
                      : `${tutorialDuration(payload)} · ${t("videos.language")}`}
                  </DialogDescription>
                </div>
                <DialogClose
                  aria-label={t("common:actions.close")}
                  data-variant="ghost"
                >
                  <XIcon aria-hidden="true" />
                </DialogClose>
              </div>
              {/* oxlint-disable-next-line react/iframe-missing-sandbox -- a sandbox would need allow-scripts with allow-same-origin for YouTube's player, which is no sandbox; the frame is youtube-nocookie.com or urahn.app, another origin than this page */}
              <iframe
                allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
                allowFullScreen
                className="aspect-video w-full rounded-lg border-0 bg-black"
                referrerPolicy="strict-origin-when-cross-origin"
                src={tutorialPlayerUrl(payload, locale, host)}
                title={t(`videos.items.${payload}`)}
              />
              <a
                className="text-muted-foreground hover:text-foreground flex items-center gap-1 self-start text-xs"
                href={tutorialWatchUrl(payload, locale)}
                rel="noopener noreferrer"
                target="_blank"
              >
                {t("videos.watchOnYoutube")}
                <ArrowUpRightIcon aria-hidden="true" className="size-3.5" />
              </a>
            </>
          ) : null
        }
      </DialogContent>
    </Dialog>
  );
};

/**
 * A poster large enough to read: the picture carries the video's own
 * title, so the name in the user's language comes with a pointer's rest.
 */
export const TutorialTile = ({ id }: { id: TutorialId }) => {
  const { t } = useTranslation("welcome");
  const locale = useLocale();
  const title = t(`videos.items.${id}`);
  const duration = tutorialDuration(id);
  return (
    <Tooltip>
      <TooltipTrigger
        aria-label={`${t("videos.play")} ${title}, ${duration}`}
        className="urahn-tutorial group relative block aspect-video w-full overflow-hidden rounded-lg"
        onClick={() => {
          openTutorial(id);
        }}
      >
        <img
          alt=""
          className="size-full object-cover transition-transform duration-(--urahn-glide) group-hover:scale-[1.03]"
          decoding="async"
          height={90}
          src={tutorialPoster(id, locale)}
          width={160}
        />
        <span
          aria-hidden="true"
          className="absolute inset-0 flex items-center justify-center"
        >
          <span data-slot="tutorial-play">
            <PlayIcon className="ms-px size-3.5 fill-current" />
          </span>
        </span>
        <span aria-hidden="true" data-slot="tutorial-duration">
          <PlayIcon className="size-2 fill-current" />
          {duration}
        </span>
      </TooltipTrigger>
      <TooltipContent>{title}</TooltipContent>
    </Tooltip>
  );
};

/** A poster as small as a line of text: beside a step that it explains. */
export const TutorialLink = ({ id }: { id: TutorialId }) => {
  const { t } = useTranslation("welcome");
  const locale = useLocale();
  return (
    <button
      className="text-muted-foreground hover:text-foreground flex shrink-0 items-center gap-2 text-xs"
      data-slot="tutorial-link"
      onClick={() => {
        openTutorial(id);
      }}
      type="button"
    >
      <img
        alt=""
        className="aspect-video w-16 rounded object-cover"
        decoding="async"
        height={36}
        loading="lazy"
        src={tutorialPoster(id, locale)}
        width={64}
      />
      <span className="flex items-center gap-1 tabular-nums">
        <PlayIcon aria-hidden="true" className="size-3 fill-current" />
        <span className="sr-only">
          {t("videos.play")} {t(`videos.items.${id}`)},
        </span>
        {tutorialDuration(id)}
      </span>
    </button>
  );
};
