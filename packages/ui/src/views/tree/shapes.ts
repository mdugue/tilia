/*
 * How a person looks at one place on screen, whatever view that is in: the
 * ground they stand on (a box, a bar, a dot), their face, each word of their
 * name, and what else is written there. `flight.ts` takes each of these to
 * its counterpart in the next view.
 */

/** As a bar and a dot are filled with their colour, a face and a box are not. */
type Kind = "bar" | "card" | "dot" | "face" | "line";

export interface Box {
  height: number;
  left: number;
  top: number;
  width: number;
}

/** Something that is copied as it is: where it is, and its own size. */
export interface Look {
  box: Box;
  /** Its letters go by the size and the weight of the picture they were in. */
  color: string;
  element: HTMLElement;
  fontSize: string;
  fontWeight: string;
  height: number;
  width: number;
}

/** What a box and a bar are drawn with, at their own size. */
export interface Skin {
  background: string;
  border: string;
  height: number;
  mask: string;
  radius: string;
  shadow: string;
  width: number;
}

/** One word of a name, at its own size. */
export interface Word {
  box: Box;
  color: string;
  fontSize: string;
  fontWeight: string;
  height: number;
  /** The same in "Wolf, Sabine" and "Sabine Wolf". */
  key: string;
  text: string;
}

export interface Shape {
  box: Box;
  face: Look | null;
  kind: Kind;
  /** The face, the name and what else is written, as they stand together. */
  look: Look | null;
  /** The element that is this shape; none for a place out of sight. */
  part: Element | null;
  /** None for what has no ground, and for a dot, which is its colour. */
  skin: Skin | null;
  tint: string;
  words: readonly Word[];
}

/** Marks the name in whatever shows a person. */
export const NAME = "[data-name]";
export const FACE = "[data-face]";

/** The length of the stroke a dot in a crowd is; its round ends are what is seen. */
export const POINT = 0.02;

export const boxOf = (element: Element): Box => {
  const { height, left, top, width } = element.getBoundingClientRect();
  return { height, left, top, width };
};

/** The largest square in the middle of a box. */
const middleOf = ({ height, left, top, width }: Box): Box => {
  const size = Math.min(height, width);
  return {
    height: size,
    left: left + (width - size) / 2,
    top: top + (height - size) / 2,
    width: size,
  };
};

/** All reading is done before anybody moves: between two copies it would lay out the page for each. */
export const lookOf = (element: Element | null): Look | null => {
  if (!(element instanceof HTMLElement) || element.offsetWidth === 0) {
    return null;
  }
  const { color, fontSize, fontWeight } = getComputedStyle(element);
  return {
    box: boxOf(element),
    color,
    element,
    fontSize,
    fontWeight,
    height: element.offsetHeight,
    width: element.offsetWidth,
  };
};

export const skinOf = (element: Element): Skin | null => {
  if (!(element instanceof HTMLElement)) {
    return null;
  }
  const style = getComputedStyle(element);
  return {
    background: style.backgroundColor,
    border: style.border,
    height: element.offsetHeight,
    mask: style.maskImage,
    radius: style.borderRadius,
    shadow: style.boxShadow,
    width: element.offsetWidth,
  };
};

const WORD = /\S+/gu;
const AROUND_WORD = /^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu;

/** What a word is called without the comma after it. */
export const keyOfWord = (text: string): string =>
  text.replaceAll(AROUND_WORD, "").toLocaleLowerCase();

/** The words of the name in `element`, each where it is written. */
const wordsOf = (element: Element): Word[] => {
  const name = element.querySelector(NAME);
  if (!(name instanceof HTMLElement) || name.offsetHeight === 0) {
    return [];
  }
  const { color, fontSize, fontWeight } = getComputedStyle(name);
  const room = boxOf(name);
  const scale = room.height / name.offsetHeight;
  const words: Word[] = [];
  const texts = document.createTreeWalker(name, NodeFilter.SHOW_TEXT);
  const range = document.createRange();
  while (texts.nextNode()) {
    const node = texts.currentNode;
    for (const { 0: text, index } of (node.nodeValue ?? "").matchAll(WORD)) {
      range.setStart(node, index);
      range.setEnd(node, index + text.length);
      const { height, left, top, width } = range.getBoundingClientRect();
      const isCut =
        left + width > room.left + room.width + 1 ||
        top + height / 2 > room.top + room.height;
      // Not what is cut off at the end of its line.
      if (width > 0 && !isCut) {
        words.push({
          box: { height, left, top, width },
          color,
          fontSize,
          fontWeight,
          height: height / scale,
          key: keyOfWord(text),
          text,
        });
      }
    }
  }
  return words;
};

const tintOf = (element: Element): string =>
  getComputedStyle(element).getPropertyValue("--tint").trim();

const dotOf = (element: Element, box: Box, tint: string): Shape => ({
  box,
  face: null,
  kind: "dot",
  look: null,
  part: element,
  skin: null,
  tint,
  words: [],
});

/** A dot of a crowd is a point with a stroke around it. */
const strokeBox = (element: Element): Box => {
  const { height, left, top, width } = boxOf(element);
  const scale = width / POINT;
  const size =
    Number(getComputedStyle(element).strokeWidth.replace("px", "")) * scale;
  return {
    height: size,
    left: left + (width - size) / 2,
    top: top + (height - size) / 2,
    width: size,
  };
};

/** How the person of `element` looks where they stand now. */
export const shapeOf = (element: Element): Shape => {
  const tint = tintOf(element);
  if (element instanceof SVGPathElement) {
    return dotOf(element, strokeBox(element), tint);
  }
  if (element.matches('.urahn-card[data-detail="field"]')) {
    // From afar a box is the dot in its middle.
    return dotOf(element, middleOf(boxOf(element)), tint);
  }
  const face = lookOf(element.querySelector(FACE));
  const words = wordsOf(element);
  for (const kind of ["card", "line"] as const) {
    if (element.matches(`.urahn-${kind}`)) {
      return {
        box: boxOf(element),
        face,
        kind,
        look: lookOf(element),
        part: element,
        skin: kind === "card" ? skinOf(element) : null,
        tint,
        words,
      };
    }
  }
  const bar = element.querySelector(".urahn-life-bar");
  if (bar) {
    return {
      box: boxOf(bar),
      face,
      kind: "bar",
      look: lookOf(element.querySelector(".urahn-life-name")),
      part: element,
      skin: skinOf(bar),
      tint,
      words,
    };
  }
  if (face) {
    return {
      box: face.box,
      face,
      kind: "face",
      look: face,
      part: element,
      skin: null,
      tint,
      words: [],
    };
  }
  return dotOf(element, middleOf(boxOf(element)), tint);
};

/** Where the face of a person is, or would be: what a dot and a bar grow from. */
export const markOf = ({ box, face, kind }: Shape): Box => {
  if (face) {
    return face.box;
  }
  if (kind === "dot") {
    return box;
  }
  const size = Math.min(box.height, box.width);
  return {
    height: size,
    left: box.left,
    top: box.top + (box.height - size) / 2,
    width: size,
  };
};

/**
 * Where `box` lies once what it is held to went from one place to another:
 * it keeps its distance, in the size of what holds it.
 */
export const heldTo = (box: Box, from: Box, to: Box): Box => {
  const scale = from.height > 0 ? to.height / from.height : 1;
  return {
    height: box.height * scale,
    left: to.left + (box.left - from.left) * scale,
    top: to.top + (box.top - from.top) * scale,
    width: box.width * scale,
  };
};

/** The same without its size: it only keeps its distance to the middle. */
export const besideOf = (box: Box, from: Box, to: Box): Box => ({
  ...box,
  left: box.left + to.left + to.width / 2 - from.left - from.width / 2,
  top: box.top + to.top + to.height / 2 - from.top - from.height / 2,
});
