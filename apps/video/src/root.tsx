import { Composition, Still } from "remotion";

import { NAME_FRAMES, NameVideo } from "./name/name-video";
import { loadBrandFonts } from "./parts/brand";
import { FPS } from "./parts/timing";
import { langsOf } from "./parts/tutorial";
import {
  TutorialThumbnail,
  TutorialVideo,
  tutorialFrames,
} from "./parts/tutorial-video";
import { TUTORIALS } from "./videos";

// Remotion waits for the fonts before it draws a frame.
void loadBrandFonts();

/**
 * One composition per tutorial and recorded language, such as
 * `open-gedcom-en`, and its YouTube thumbnail, such as `open-gedcom-thumb-en`;
 * the video about the name across (`name-en`) and upright (`name-upright-en`).
 */
export const RemotionRoot = () => (
  <>
    <Composition
      component={NameVideo}
      durationInFrames={NAME_FRAMES}
      fps={FPS}
      height={1080}
      id="name-en"
      width={1920}
    />
    <Composition
      component={NameVideo}
      durationInFrames={NAME_FRAMES}
      fps={FPS}
      height={1920}
      id="name-upright-en"
      width={1080}
    />
    {TUTORIALS.flatMap((tutorial) =>
      langsOf(tutorial).map((lang) => (
        <Composition
          component={TutorialVideo}
          defaultProps={{ lang, video: tutorial.id }}
          durationInFrames={tutorialFrames(tutorial, lang)}
          fps={FPS}
          height={1080}
          id={`${tutorial.id}-${lang}`}
          key={`${tutorial.id}-${lang}`}
          width={1920}
        />
      ))
    )}
    {TUTORIALS.flatMap((tutorial) =>
      langsOf(tutorial).map((lang) => (
        <Still
          component={TutorialThumbnail}
          defaultProps={{ lang, video: tutorial.id }}
          height={720}
          id={`${tutorial.id}-thumb-${lang}`}
          key={`${tutorial.id}-thumb-${lang}`}
          width={1280}
        />
      ))
    )}
  </>
);
