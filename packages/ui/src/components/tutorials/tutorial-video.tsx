import {
  createDialogController,
  Dialog,
  DialogBackdrop,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@ui-sdk/react/dialog";
import { ArrowUpRightIcon, PlayIcon, XIcon } from "lucide-react";

import { useLocale, useTranslation } from "../../i18n";
import { useApp } from "../../state/app";
import {
  tutorialDuration,
  tutorialPlayerUrl,
  tutorialPoster,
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

/** Whether the videos are spoken in the reader's language yet. */
const useSpokenInLocale = (): boolean => useLocale() === "en";

/** The player itself, mounted once by the app. */
export const TutorialPlayer = () => {
  const { t } = useTranslation("welcome");
  const locale = useLocale();
  const host = useApp((state) => state.platform?.kind ?? "web");
  const spoken = useSpokenInLocale();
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
                    {spoken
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
                href={tutorialWatchUrl(payload)}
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

/** A small poster with its title beside it: a row in a short list of videos. */
export const TutorialRow = ({ id }: { id: TutorialId }) => {
  const { t } = useTranslation("welcome");
  const title = t(`videos.items.${id}`);
  return (
    <button
      aria-label={`${t("videos.play")} ${title}`}
      className="group flex w-full min-w-0 items-center gap-3 rounded-lg text-left"
      data-slot="tutorial-row"
      onClick={() => {
        openTutorial(id);
      }}
      type="button"
    >
      <span className="bg-muted relative block aspect-video w-[4.5rem] shrink-0 overflow-hidden rounded-md">
        <img
          alt=""
          className="size-full object-cover transition-transform duration-300 group-hover:scale-[1.04]"
          decoding="async"
          height={45}
          loading="lazy"
          src={tutorialPoster(id)}
          width={80}
        />
        <span
          aria-hidden="true"
          className="absolute inset-0 flex items-center justify-center"
        >
          <span className="flex size-6 items-center justify-center rounded-full bg-black/60 text-white">
            <PlayIcon className="ms-px size-3 fill-current" />
          </span>
        </span>
      </span>
      <span className="flex min-w-0 flex-col">
        <span className="line-clamp-3 text-[0.8125rem] leading-snug font-medium">
          {title}
        </span>
        <span
          aria-hidden="true"
          className="text-muted-foreground text-xs tabular-nums"
        >
          {tutorialDuration(id)}
        </span>
      </span>
    </button>
  );
};

/** A poster as small as a line of text: beside a step that it explains. */
export const TutorialLink = ({ id }: { id: TutorialId }) => {
  const { t } = useTranslation("welcome");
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
        src={tutorialPoster(id)}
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
