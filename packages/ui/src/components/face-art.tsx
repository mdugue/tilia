import type { FaceFrame } from "../lib/face-frame";

/**
 * `FaceImage` inside a drawing: the picture in a square of `size` at `x`,
 * `y`, laid by `frame` or cut about its middle. The caller clips it round.
 */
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
}) => (
  <image
    clipPath={clipPath}
    height={size * (frame?.height ?? 1)}
    href={href}
    preserveAspectRatio={frame ? "none" : "xMidYMid slice"}
    width={size * (frame?.width ?? 1)}
    x={x + size * (frame?.left ?? 0)}
    y={y + size * (frame?.top ?? 0)}
  />
);
