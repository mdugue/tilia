import { describe, expect, it } from "bun:test";

import { parseMarkup, unescaped } from "../markup";

describe("parseMarkup", () => {
  it("reads elements, attributes and text", () => {
    const root = parseMarkup(
      '<svg viewBox="0 0 10 20"><g fill="#fff" data-pick="person"><path d="M0,0L1,1"/><text x="1">Anna &amp; Otto<tspan dy="2">1900</tspan></text></g><!-- note --><rect width="3"></rect></svg>'
    );
    expect(root.tag).toBe("svg");
    expect(root.attrs.viewBox).toBe("0 0 10 20");
    const [group, rect] = root.children;
    expect(typeof group === "object" && group.attrs["data-pick"]).toBe(
      "person"
    );
    expect(typeof rect === "object" && rect.tag).toBe("rect");
    const text = typeof group === "object" ? group.children[1] : undefined;
    expect(typeof text === "object" && text.children[0]).toBe("Anna & Otto");
    const span = typeof text === "object" ? text.children[1] : undefined;
    expect(typeof span === "object" && span.attrs.dy).toBe("2");
  });

  it("turns entities back into letters", () => {
    expect(unescaped("&lt;&#x27;&#39;&quot;&gt;&amp;amp;")).toBe("<''\">&amp;");
  });
});
