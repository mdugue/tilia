/** @jsxImportSource .. */
import { describe, expect, it } from "bun:test";

import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

import { MarkArt } from "../mark-art";
import type { Mark } from "../marks";
import { svgText } from "../svg";

const text = (art: Mark | null): string => (art ? svgText(art) : "");

describe("svgText", () => {
  it("writes marks as elements, and nothing of what only the page needs", () => {
    expect(
      text(
        <path
          d="M0 0L1 1"
          pick={{ kind: "title" }}
          pointerEvents="none"
          strokeLinecap="round"
          strokeWidth={0.5}
        />
      )
    ).toBe(
      '<g><path d="M0 0L1 1" stroke-linecap="round" stroke-width="0.5"/></g>'
    );
  });

  it("keeps names with signs of their own readable", () => {
    expect(
      text(<text fontFamily='"Book", serif'>{"Anna <Nanna> & Söhne"}</text>)
    ).toBe(
      '<g><text font-family="&quot;Book&quot;, serif">Anna &lt;Nanna&gt; &amp; Söhne</text></g>'
    );
  });

  it("leaves out signs no XML file may hold", () => {
    expect(text(<text>{"An\u0002na\uFFFE\nWolf 𠮷"}</text>)).toBe(
      "<g><text>Anna\nWolf 𠮷</text></g>"
    );
  });

  it("says as a style what SVG knows only as one", () => {
    expect(
      text(<text fontVariantCaps="all-small-caps">{["né", " ", 1900]}</text>)
    ).toBe(
      '<g><text style="font-variant-caps:all-small-caps">né 1900</text></g>'
    );
  });

  it("writes the outline two marks are cut to once", () => {
    const round = <circle cx={5} cy={5} r={5} />;
    const cut = text(
      <>
        <rect clip={round} height={9} width={9} />
        <rect clip={round} height={9} width={3} />
      </>
    );
    expect(cut.match(/<clipPath id="u1">/gu)).toHaveLength(1);
    expect(cut.match(/clip-path="url\(#u1\)"/gu)).toHaveLength(2);
  });

  it("sets a text on its path, each with an id of its own", () => {
    const along = text(
      <>
        <text along="M0 0L9 0">Anna</text>
        <text along="M0 5L9 5">Otto</text>
      </>
    );
    expect(along).toContain('<path d="M0 0L9 0" fill="none" id="u1"/>');
    expect(along).toContain('<textPath href="#u2" startOffset="50%">Otto');
  });
});

it("a page shows the elements a file has", () => {
  const art = (
    <g fill="#abc" transform="translate(1 2)">
      <image
        clip={<rect height={4} rx={1} width={4} />}
        height={4}
        href="data:,"
        preserveAspectRatio="none"
        width={4}
        x={0}
        y={0}
      />
      <text dominantBaseline="central" x={3}>
        Anna
        <tspan dy={2}>1900</tspan>
      </text>
    </g>
  );
  if (!art) {
    throw new Error("Nothing was drawn");
  }
  const page = renderToStaticMarkup(
    createElement("svg", null, createElement(MarkArt, { of: art }))
  );
  const ids = /(?<=id="|url\(#)[^")]+/gu;
  const closed = /><\/(?:image|rect)>/gu;
  expect(page.replaceAll(ids, "u1").replaceAll(closed, "/>")).toBe(
    `<svg>${text(art)}</svg>`
  );
});
