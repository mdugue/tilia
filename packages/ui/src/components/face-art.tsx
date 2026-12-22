import { faceIn } from "../lib/face-frame";
import type { FaceFrame } from "../lib/face-frame";

/** `FaceImage` inside a drawing of the page. The caller clips it round. */
export const FaceArt = ({
  href,
  frame,
  x,
  y,
  size,
  clipPath,
}: {
  href: string;
  frame: FaceFrame | null;
  x: number;
  y: number;
  size: number;
  clipPath: string;
}) => <image {...faceIn(frame, x, y, size)} clipPath={clipPath} href={href} />;
