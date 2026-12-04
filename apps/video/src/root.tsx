import { Composition, Still } from "remotion";

import { OpenGedcomThumbnail } from "./open-gedcom/thumbnail";
import { OpenGedcom, openGedcomFrames } from "./open-gedcom/video";
import { loadBrandFonts } from "./parts/brand";
import { LANGS } from "./parts/lang";
import { FPS } from "./parts/timing";

// Remotion waits for the fonts before it draws a frame.
void loadBrandFonts();

/**
 * One composition per video and language, such as `open-gedcom-en`, and
 * its YouTube thumbnail, such as `open-gedcom-thumb-en`.
 */
export const RemotionRoot = () => (
  <>
    {LANGS.map((lang) => (
      <Composition
        component={OpenGedcom}
        defaultProps={{ lang }}
        durationInFrames={openGedcomFrames(lang, FPS)}
        fps={FPS}
        height={1080}
        id={`open-gedcom-${lang}`}
        key={lang}
        width={1920}
      />
    ))}
    {LANGS.map((lang) => (
      <Still
        component={OpenGedcomThumbnail}
        defaultProps={{ lang }}
        height={720}
        id={`open-gedcom-thumb-${lang}`}
        key={lang}
        width={1280}
      />
    ))}
  </>
);
