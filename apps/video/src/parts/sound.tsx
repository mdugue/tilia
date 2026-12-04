// Voice and music, each only when its files are there: one file per spoken
// line in `public/<voice>/<line>.wav` (made by `bun run voice` or
// spoken in yourself) and one piece of music. The music steps back while
// someone speaks.
import { Audio } from "@remotion/media";
import {
  getStaticFiles,
  interpolate,
  staticFile,
  useVideoConfig,
} from "remotion";

import type { Line } from "./timing";

const MUSIC_ALONE = 0.32;
const MUSIC_UNDER_VOICE = 0.1;
const MUSIC_FADE_S = 1.5;
const DUCK_S = 0.3;

const present = (name: string): boolean =>
  getStaticFiles().some((file) => file.name === name);

interface SoundProps {
  /** Folder of the voice files under `public`. */
  voice: string;
  lines: Line[];
  music?: string;
  /** Length of the video in seconds. */
  length: number;
}

export const Sound = ({ voice, lines, music, length }: SoundProps) => {
  const { fps } = useVideoConfig();
  const spoken = lines.filter((line) => present(`${voice}/${line.id}.wav`));
  const speaking = (t: number): number =>
    Math.max(
      0,
      ...spoken.map((line) =>
        interpolate(
          t,
          [line.at - DUCK_S, line.at, line.until - DUCK_S, line.until],
          [0, 1, 1, 0],
          {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }
        )
      )
    );
  return (
    <>
      {spoken.map((line) => (
        <Audio
          from={Math.round(line.at * fps)}
          key={line.id}
          name={`Stimme ${line.id}`}
          src={staticFile(`${voice}/${line.id}.wav`)}
        />
      ))}
      {music && present(music) ? (
        <Audio
          name="Musik"
          src={staticFile(music)}
          volume={(frame) => {
            const t = frame / fps;
            const fade = interpolate(
              t,
              [0, MUSIC_FADE_S, length - MUSIC_FADE_S * 2, length],
              [0, 1, 1, 0],
              {
                extrapolateLeft: "clamp",
                extrapolateRight: "clamp",
              }
            );
            return (
              fade *
              interpolate(speaking(t), [0, 1], [MUSIC_ALONE, MUSIC_UNDER_VOICE])
            );
          }}
        />
      ) : null}
    </>
  );
};
