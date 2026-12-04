// The YouTube thumbnail of "Open a GEDCOM file": few words, large enough
// for a phone, and the family tree from the recording beside them.
//   bunx remotion still src/index.ts open-gedcom-thumb-en out/open-gedcom.en.png
import { Video } from "@remotion/media";
import { AbsoluteFill, staticFile } from "remotion";

import { COLOR, DISPLAY, SANS } from "../parts/brand";
import type { Lang } from "../parts/lang";
import { Logo } from "../parts/logo";
import { FPS } from "../parts/timing";
import { ID, script } from "./script";

/** Seconds after the branch opened: the tree has settled by then. */
const SETTLED_S = 1.5;
/** The part of the recorded page that shows the tree, in page pixels. */
const TREE = { scale: 1.45, x: 596, y: 290 };
const WINDOW = { height: 560, width: 600 };

const THUMB_TEXT: Record<Lang, { lines: [string, string]; tag: string }> = {
  de: { lines: ["GEDCOM-Datei", "öffnen"], tag: "Kostenlos · ohne Konto" },
  en: { lines: ["Open a", "GEDCOM file"], tag: "Free · no account" },
};

export const OpenGedcomThumbnail = ({ lang }: { lang: Lang }) => {
  const { at, marks } = script(lang);
  const text = THUMB_TEXT[lang];
  const page = marks.viewport;
  return (
    <AbsoluteFill style={{ background: COLOR.page }}>
      <div
        style={{
          background: COLOR.raised,
          border: `1px solid ${COLOR.line}`,
          borderRadius: 22,
          boxShadow: "0 30px 80px rgba(29, 28, 26, 0.18)",
          height: WINDOW.height,
          left: 700,
          overflow: "hidden",
          position: "absolute",
          top: 80,
          width: WINDOW.width,
        }}
      >
        <div
          style={{
            height: page.height,
            left: 0,
            position: "absolute",
            scale: String(TREE.scale),
            top: 0,
            transformOrigin: "0 0",
            translate: `${WINDOW.width / 2 - TREE.x * TREE.scale}px ${WINDOW.height / 2 - TREE.y * TREE.scale}px`,
            width: page.width,
          }}
        >
          <Video
            muted
            src={staticFile(`recordings/${ID}.${lang}.mp4`)}
            style={{ height: page.height, width: page.width }}
            trimBefore={Math.round((at("opened") + SETTLED_S) * FPS)}
          />
        </div>
      </div>
      <div
        style={{
          left: 72,
          position: "absolute",
          top: 150,
          width: 560,
        }}
      >
        <div
          style={{
            color: COLOR.text,
            fontFamily: DISPLAY,
            fontSize: 96,
            fontWeight: 700,
            letterSpacing: -3,
            lineHeight: 1,
          }}
        >
          {text.lines[0]}
          <br />
          {text.lines[1]}
        </div>
        <div
          style={{
            background: COLOR.text,
            borderRadius: 999,
            color: COLOR.raised,
            display: "inline-block",
            fontFamily: SANS,
            fontSize: 38,
            fontWeight: 600,
            marginTop: 40,
            padding: "14px 34px",
          }}
        >
          {text.tag}
        </div>
      </div>
      <div
        style={{
          alignItems: "center",
          bottom: 56,
          display: "flex",
          gap: 16,
          left: 72,
          position: "absolute",
        }}
      >
        <Logo size={52} />
        <div
          style={{
            color: COLOR.text,
            fontFamily: DISPLAY,
            fontSize: 52,
            fontWeight: 700,
            letterSpacing: -1.5,
          }}
        >
          Urahn
        </div>
      </div>
    </AbsoluteFill>
  );
};
