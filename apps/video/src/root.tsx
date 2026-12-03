import { Composition } from "remotion";

import { GedcomOeffnen, gedcomOeffnenFrames } from "./gedcom-oeffnen/video";
import { loadBrandFonts } from "./parts/brand";

// Remotion waits for the fonts before it draws a frame.
void loadBrandFonts();

const FPS = 30;

export const RemotionRoot = () => (
  <Composition
    component={GedcomOeffnen}
    durationInFrames={gedcomOeffnenFrames(FPS)}
    fps={FPS}
    height={1080}
    id="gedcom-oeffnen"
    width={1920}
  />
);
