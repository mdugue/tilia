// "How do you say Urahn?": a short, self-mocking video about the name, for
// the channel trailer, the first post on every channel (also upright, for
// Shorts, Reels and X) and the question on the site where the name comes
// from. Not a tutorial: no recording of the app, but the same look, voice
// and music. The generated voice gets the name wrong, as it really does,
// takes the word apart, grows the rings of the logo from it, and is put
// right by Manuel, who says it himself.
import { beatInFile, TRACKS } from "../parts/music";
import type { Line } from "../parts/timing";
import { CLAIM_BEAT, lineTimes, onFrame } from "../parts/timing";

export const NAME_TRACK = TRACKS.chill;

const BAR = 4 * NAME_TRACK.beat;

/** Where each scene is fully in view, in seconds, on the first beat of a bar. */
export const SCENES = {
  /** The flyover in the dark, where the voice tries the name. */
  dark: 0,
  /** The word taken apart on paper; the drums set in here. */
  split: onFrame(3 * BAR),
  /** Every "ur" adds a ring. */
  rings: onFrame(5 * BAR),
  /** How it is said, by the one who made it. */
  say: onFrame(8 * BAR),
  /** The logo and the claim. */
  end: onFrame(10 * BAR),
} as const;

export const NAME_LENGTH = onFrame(13 * BAR);

/** The music's drums set in on beat 16, on the cut to the paper. */
export const NAME_MUSIC_FROM = SCENES.split - beatInFile(NAME_TRACK, 16);

/** "ur" as a German says it; the voice reads it as the English "er". */
const UR = "ˈuːɹ";

export const NAME_LINES: Line[] = lineTimes(
  [
    // Kokoro's own reading, "YOUR-ahn": the joke the video starts from.
    { at: 0.7, id: "welcome", text: "Welcome to Urahn." },
    { at: 2.6, id: "try1", text: "Wait. Yer-ahn?" },
    { at: 4.3, id: "try2", text: "Oo-rain?" },
    { at: 5.5, id: "try3", text: "You… ran?" },
    { at: 7, id: "apart", text: "Okay. Let's take it apart." },
    { at: 9.3, id: "ahn", text: "Ahn is German for ancestor." },
    {
      at: 11.5,
      id: "ur",
      ipa: `ænd ˈɛvɹi ${UR} tˈeɪks juː wˈʌn dʒˌɛnɚɹˈeɪʃən fˈɜːðɚ bˈæk.`,
      text: "And every ur takes you one generation further back.",
    },
    {
      at: 15.1,
      id: "rings",
      ipa: `${UR} ɑːn. ${UR} uːɹ ɑːn.`,
      text: "Ur-ahn. Ur-ur-ahn.",
    },
    { at: 17, id: "logo", text: "Yes, that's our logo." },
    {
      at: 19,
      id: "more",
      ipa: `${UR}, uːɹ, uːɹ, uːɹ, uːɹ…`,
      text: "Ur, ur, ur, ur, ur…",
    },
    { at: 20.9, id: "first", text: "…all the way back to the very first one." },
    // Wrong once more, on purpose.
    { at: 23.9, id: "the", text: "The Urahn." },
    { at: 25.3, id: "how", text: "So, how do you actually say it?" },
    // Manuel's own recording, `public/voice/name/en/manuel.wav`.
    { at: 27.25, id: "manuel", recorded: true, text: "Urahn." },
    { at: 28.35, id: "got", text: "Oo-rahn. Got it." },
    // Right at last, on the logo.
    { at: SCENES.end + 0.1, id: "brand", ipa: "ˈuːɹɑːn.", text: "Urahn." },
    {
      at: SCENES.end + CLAIM_BEAT * NAME_TRACK.beat,
      id: "claim",
      speed: 0.85,
      text: "Family history that stays with you.",
    },
  ],
  NAME_LENGTH
);

/** When a line is said, in seconds of the video. */
export const sayAt = (id: string): number => {
  const line = NAME_LINES.find((entry) => entry.id === id);
  if (!line) {
    throw new Error(`No line "${id}".`);
  }
  return line.at;
};

export const NAME_VIDEO = { id: "name", lines: NAME_LINES } as const;
