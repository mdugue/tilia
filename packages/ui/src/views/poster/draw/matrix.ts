/* A 2D affine transform as SVG and a canvas write it: [a, b, c, d, e, f]. */
export type Matrix = readonly [number, number, number, number, number, number];

export const IDENTITY: Matrix = [1, 0, 0, 1, 0, 0];

/** First `inner`, then `outer`: what a nested group does to its content. */
export const multiply = (outer: Matrix, inner: Matrix): Matrix => [
  outer[0] * inner[0] + outer[2] * inner[1],
  outer[1] * inner[0] + outer[3] * inner[1],
  outer[0] * inner[2] + outer[2] * inner[3],
  outer[1] * inner[2] + outer[3] * inner[3],
  outer[0] * inner[4] + outer[2] * inner[5] + outer[4],
  outer[1] * inner[4] + outer[3] * inner[5] + outer[5],
];

export const apply = (
  matrix: Matrix,
  x: number,
  y: number
): { x: number; y: number } => ({
  x: matrix[0] * x + matrix[2] * y + matrix[4],
  y: matrix[1] * x + matrix[3] * y + matrix[5],
});

/** Where a point of the sheet lies in the coordinates `matrix` leads from. */
export const applyInverse = (
  matrix: Matrix,
  x: number,
  y: number
): { x: number; y: number } | null => {
  const [a, b, c, d, e, f] = matrix;
  const det = a * d - b * c;
  if (det === 0) {
    return null;
  }
  const dx = x - e;
  const dy = y - f;
  return { x: (d * dx - c * dy) / det, y: (a * dy - b * dx) / det };
};

const NUMBER = /-?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?/giu;

/** The numbers in a piece of SVG text: a path or a `transform`. */
export const numbersIn = (text: string | undefined): number[] =>
  (text?.match(NUMBER) ?? []).map(Number);

const STEP = /(?<name>[a-z]+)\s*\((?<numbers>[^)]*)\)/giu;
const HALF_TURN = 180;

const stepOf = (name: string, n: number[]): Matrix => {
  const [a = 0, b, c = 0, d = 0, e = 0, f = 0] = n;
  switch (name) {
    case "translate": {
      return [1, 0, 0, 1, a, b ?? 0];
    }
    case "scale": {
      return [a, 0, 0, b ?? a, 0, 0];
    }
    case "rotate": {
      const angle = (a * Math.PI) / HALF_TURN;
      const cos = Math.cos(angle);
      const sin = Math.sin(angle);
      const cx = b ?? 0;
      // Around (cx, cy): there, turned, and back.
      return [
        cos,
        sin,
        -sin,
        cos,
        cx - cos * cx + sin * c,
        c - sin * cx - cos * c,
      ];
    }
    case "matrix": {
      return [a, b ?? 0, c, d, e, f];
    }
    default: {
      return IDENTITY;
    }
  }
};

/** An SVG `transform` attribute as one matrix. */
export const matrixOf = (transform: string | undefined): Matrix => {
  if (!transform) {
    return IDENTITY;
  }
  let matrix = IDENTITY;
  for (const { groups } of transform.matchAll(STEP)) {
    const step = stepOf(groups?.name ?? "", numbersIn(groups?.numbers));
    matrix = multiply(matrix, step);
  }
  return matrix;
};

export interface Box {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

/** A box around nothing yet, to take points into (`grow`). */
export const emptyBox = (): Box => ({
  bottom: Number.NEGATIVE_INFINITY,
  left: Number.POSITIVE_INFINITY,
  right: Number.NEGATIVE_INFINITY,
  top: Number.POSITIVE_INFINITY,
});

/** Takes the point `x`, `y` into `box`. */
export const grow = (box: Box, x: number, y: number): void => {
  box.left = Math.min(box.left, x);
  box.right = Math.max(box.right, x);
  box.top = Math.min(box.top, y);
  box.bottom = Math.max(box.bottom, y);
};

/** The upright box around a box that `matrix` moved and turned. */
export const boxUnder = (matrix: Matrix, box: Box): Box => {
  const corners = [
    apply(matrix, box.left, box.top),
    apply(matrix, box.right, box.top),
    apply(matrix, box.left, box.bottom),
    apply(matrix, box.right, box.bottom),
  ];
  return {
    bottom: Math.max(...corners.map((corner) => corner.y)),
    left: Math.min(...corners.map((corner) => corner.x)),
    right: Math.max(...corners.map((corner) => corner.x)),
    top: Math.min(...corners.map((corner) => corner.y)),
  };
};
