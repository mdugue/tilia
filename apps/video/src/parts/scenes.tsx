// The scenes every tutorial shares after its opening shot (`opener.tsx`):
// the question it answers, the gains that check off one by one, and the
// logo at the end. Times inside a scene that follow the music are given in
// beats.
import {
  AbsoluteFill,
  Interactive,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";

import { COLOR, DISPLAY, ON_TONE, SANS, toneGround } from "./brand";
import type { Tone } from "./brand";
import { Logo } from "./logo";
import { progress, rise } from "./motion";
import { CLAIM_BEAT } from "./timing";

/**
 * The colours of a scene: on the colour of its topic, or, without one, on
 * the light page of the site.
 */
const paletteOf = (tone?: Tone) =>
  tone
    ? {
        chip: "rgba(243, 241, 236, 0.1)",
        chipEdge: "rgba(243, 241, 236, 0.24)",
        ground: toneGround(tone),
        logo: "light" as const,
        muted: ON_TONE.muted,
        onText: tone.mid,
        text: ON_TONE.text,
      }
    : {
        chip: COLOR.raised,
        chipEdge: COLOR.line,
        ground: COLOR.page,
        logo: "dark" as const,
        muted: COLOR.muted,
        onText: COLOR.raised,
        text: COLOR.text,
      };

/** The scenes around the recording stand on the colour of their topic. */
const Page = ({
  children,
  tone,
}: {
  children: React.ReactNode;
  tone?: Tone;
}) => (
  <AbsoluteFill
    style={{
      alignItems: "center",
      background: paletteOf(tone).ground,
      justifyContent: "center",
    }}
  >
    {children}
  </AbsoluteFill>
);

interface QuestionProps {
  question: readonly [string, string];
  /** A line under the question, and the names it leads to, as chips. */
  lead?: string;
  chips?: readonly string[];
  tone?: Tone;
}

export const Question = ({ question, lead, chips, tone }: QuestionProps) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const c = paletteOf(tone);
  return (
    <Page tone={tone}>
      <Interactive.Div
        name="Question"
        style={{
          ...rise(frame, 0, 0.7 * fps),
          color: c.text,
          fontFamily: DISPLAY,
          fontSize: 92,
          fontWeight: 700,
          letterSpacing: -2,
          textAlign: "center",
        }}
      >
        {question[0]}
        <br />
        {question[1]}
      </Interactive.Div>
      {lead ? (
        <div
          style={{
            ...rise(frame, 0.6 * fps, 0.7 * fps),
            color: c.muted,
            fontFamily: SANS,
            fontSize: 40,
            marginTop: 56,
          }}
        >
          {lead}
        </div>
      ) : null}
      {chips && chips.length > 0 ? (
        <div style={{ display: "flex", gap: 18, marginTop: 30 }}>
          {chips.map((name, index) => (
            <div
              key={name}
              style={{
                ...rise(frame, (1 + index * 0.18) * fps, 0.6 * fps),
                background: c.chip,
                border: `1px solid ${c.chipEdge}`,
                borderRadius: 999,
                color: c.text,
                fontFamily: SANS,
                fontSize: 36,
                fontWeight: 500,
                padding: "14px 32px",
              }}
            >
              {name}
            </div>
          ))}
        </div>
      ) : null}
    </Page>
  );
};

/** About how far apart the gains check off, in seconds; rounded to whole beats. */
const GAIN_EVERY_S = 1.6;

interface GainsProps {
  gains: readonly string[];
  /** Seconds per beat of the music. */
  beat: number;
  /** Seconds the scene fades in before it is fully in view. */
  fadeIn: number;
  tone?: Tone;
}

/** Each gain checks off on a beat, the first one beat after the scene is in view. */
export const Gains = ({ gains, beat, fadeIn, tone }: GainsProps) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const every = Math.max(1, Math.round(GAIN_EVERY_S / beat));
  const c = paletteOf(tone);
  return (
    <Page tone={tone}>
      <div style={{ display: "flex", flexDirection: "column", gap: 40 }}>
        {gains.map((text, index) => {
          const shown = progress(
            frame,
            (fadeIn + (1 + index * every) * beat) * fps,
            0.5 * fps
          );
          return (
            <div
              key={text}
              style={{
                alignItems: "center",
                display: "flex",
                gap: 34,
                opacity: shown,
                translate: `${(1 - shown) * -30}px 0px`,
              }}
            >
              <svg height={64} viewBox="0 0 24 24" width={64}>
                <circle cx="12" cy="12" fill={c.text} r="11" />
                <path
                  d="M7 12.5l3.2 3.2L17 9"
                  fill="none"
                  stroke={c.onText}
                  strokeDasharray="16"
                  strokeDashoffset={16 * (1 - shown)}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="2.2"
                />
              </svg>
              <div
                style={{
                  color: c.text,
                  fontFamily: DISPLAY,
                  fontSize: 72,
                  fontWeight: 600,
                  letterSpacing: -1.4,
                }}
              >
                {text}
              </div>
            </div>
          );
        })}
      </div>
    </Page>
  );
};

/** The address shows once the claim is said. */
const ADDRESS_BEATS_AFTER_CLAIM = 6;

interface ClosingProps {
  claim: string;
  /** Seconds per beat of the music. */
  beat: number;
  tone?: Tone;
}

export const Closing = ({ claim, beat, tone }: ClosingProps) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const c = paletteOf(tone);
  return (
    <Page tone={tone}>
      {/* The logo comes in on the hit, so it is there at once. */}
      <div
        style={{
          ...rise(frame, 0, 0.25 * fps),
          alignItems: "center",
          display: "flex",
          gap: 36,
        }}
      >
        <Logo size={120} tone={c.logo} />
        <div
          style={{
            color: c.text,
            fontFamily: DISPLAY,
            fontSize: 150,
            fontWeight: 700,
            letterSpacing: -4,
          }}
        >
          Urahn
        </div>
      </div>
      <Interactive.Div
        name="Claim"
        style={{
          ...rise(frame, CLAIM_BEAT * beat * fps, 0.6 * fps),
          color: c.muted,
          fontFamily: SANS,
          fontSize: 50,
          marginTop: 26,
        }}
      >
        {claim}
      </Interactive.Div>
      <Interactive.Div
        name="Address"
        style={{
          ...rise(
            frame,
            (CLAIM_BEAT + ADDRESS_BEATS_AFTER_CLAIM) * beat * fps,
            0.6 * fps
          ),
          background: c.text,
          borderRadius: 999,
          color: c.onText,
          fontFamily: SANS,
          fontSize: 48,
          fontWeight: 600,
          marginTop: 60,
          padding: "20px 52px",
        }}
      >
        urahn.app
      </Interactive.Div>
    </Page>
  );
};
