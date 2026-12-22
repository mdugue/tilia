import type { ReactNode } from "react";

/*
 * The poster framed on a wall above a sideboard, in millimetres like the
 * poster itself: how big a size is only shows beside things of known size.
 * Only the preview shows it; every file and print is the poster alone.
 */

/** Where the middle of a picture usually hangs, above the floor. */
const EYE_HEIGHT = 1500;
const SIDEBOARD = { height: 750, width: 1600 } as const;
/** Room between the sideboard and the frame's foot. */
const ABOVE_SIDEBOARD = 200;
const FRAME = 18;
/** Wall shown around the frame, and floor below the sideboard. */
const AROUND = 700;
const FLOOR = 120;
const TOP_LEDGE = 30;
const LEG = { height: 110, inset: 120, width: 40 } as const;

const WALL_COLOUR = "#e8e2d8";
const FLOOR_COLOUR = "#c9b79c";
const WOOD = "#b39374";
const WOOD_TOP = "#a5845f";
const FRAME_COLOUR = "#2a2623";

export interface WallScene {
  width: number;
  height: number;
  /** Where the poster's top left corner sits in the scene. */
  x: number;
  y: number;
  floor: number;
  sideboard: { x: number; y: number };
}

/** The scene around a poster of `width` × `height` mm. */
export const wallScene = (width: number, height: number): WallScene => {
  const framed = { height: height + 2 * FRAME, width: width + 2 * FRAME };
  // Hung at eye height, unless that brings it down onto the sideboard.
  const lowest = SIDEBOARD.height + ABOVE_SIDEBOARD;
  const foot = Math.max(EYE_HEIGHT - framed.height / 2, lowest);
  const sceneWidth = Math.max(framed.width, SIDEBOARD.width) + 2 * AROUND;
  const top = AROUND / 2;
  const floor = top + framed.height + foot;
  return {
    floor,
    height: floor + FLOOR,
    sideboard: {
      x: (sceneWidth - SIDEBOARD.width) / 2,
      y: floor - SIDEBOARD.height,
    },
    width: sceneWidth,
    x: (sceneWidth - width) / 2,
    y: top + FRAME,
  };
};

const Backdrop = ({ scene }: { scene: WallScene }) => {
  const { sideboard } = scene;
  const body = SIDEBOARD.height - LEG.height;
  return (
    <svg
      aria-hidden="true"
      className="absolute inset-0"
      style={{ height: scene.height, width: scene.width }}
      viewBox={`0 0 ${scene.width} ${scene.height}`}
    >
      <rect fill={WALL_COLOUR} height={scene.floor} width={scene.width} />
      <rect
        fill={FLOOR_COLOUR}
        height={scene.height - scene.floor}
        width={scene.width}
        y={scene.floor}
      />
      <rect
        fill={WOOD}
        height={body}
        rx={6}
        width={SIDEBOARD.width}
        x={sideboard.x}
        y={sideboard.y}
      />
      <rect
        fill={WOOD_TOP}
        height={TOP_LEDGE}
        rx={4}
        width={SIDEBOARD.width + TOP_LEDGE}
        x={sideboard.x - TOP_LEDGE / 2}
        y={sideboard.y - TOP_LEDGE / 2}
      />
      {[LEG.inset, SIDEBOARD.width - LEG.inset - LEG.width].map((x) => (
        <rect
          fill={WOOD}
          height={LEG.height}
          key={x}
          width={LEG.width}
          x={sideboard.x + x}
          y={sideboard.y + body}
        />
      ))}
    </svg>
  );
};

/** The poster in a thin dark frame on a wall, above a sideboard 1.60 m wide. */
export const OnTheWall = ({
  scene,
  children,
}: {
  scene: WallScene;
  /** The poster's own drawing, as large as the sheet. */
  children: ReactNode;
}) => (
  <div
    className="relative [--canvas-zoom:inherit]"
    style={{ height: scene.height, width: scene.width }}
  >
    <Backdrop scene={scene} />
    <div
      className="absolute shadow-2xl [--canvas-zoom:inherit]"
      style={{
        border: `${FRAME}px solid ${FRAME_COLOUR}`,
        left: scene.x - FRAME,
        top: scene.y - FRAME,
      }}
    >
      {children}
    </div>
  </div>
);
