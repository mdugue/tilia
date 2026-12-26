import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { Page } from "../../components/page";
import { CircleSource } from "../circle";
import { EveryoneSource } from "../everyone";
import type { LensChrome } from "../family/chrome";
import { PictureTop } from "../family/picture-top";
import { ChartSource } from "../fan";
import { RelativesSource } from "../graph";
import { startTree } from "../graph/view/state";
import { ViewOptions } from "../graph/view/toolbar";
import { TreeLifeCard } from "../graph/view/tree-life-card";
import { TreeCanvas } from "./picture/canvas";
import { clearPointed } from "./picture/pointed";
import { isPerson } from "./picture/types";
import type { PictureKind, TreePicture } from "./picture/types";
import type { PictureSource } from "./picture/use-picture";
import { useTreeAhead } from "./root";
import { useViewMenu } from "./view-menu";

/** The one who works out this kind of picture. */
const Source = ({
  kind,
  onPicture,
  rootId,
}: PictureSource<string | null> & { kind: PictureKind }) => {
  if (kind === "all" || rootId === null) {
    return <EveryoneSource onPicture={onPicture} rootId={rootId} />;
  }
  if (kind === "graph") {
    return <RelativesSource onPicture={onPicture} rootId={rootId} />;
  }
  return kind === "circle" ? (
    <CircleSource onPicture={onPicture} rootId={rootId} />
  ) : (
    <ChartSource mode={kind} onPicture={onPicture} rootId={rootId} />
  );
};

interface Drawn {
  late: boolean;
  picture: TreePicture | null;
}

const NOTHING_YET: Drawn = { late: false, picture: null };

/**
 * The tree, whoever of it is shown and however they are arranged (ADR 021).
 * The page and its canvas stay while that changes; only who works out the
 * picture is another one.
 */
export const TreePage = ({
  chrome,
  kind,
  rootId,
}: {
  chrome: LensChrome;
  kind: PictureKind;
  rootId: string | null;
}) => {
  const [drawn, setDrawn] = useState(NOTHING_YET);
  const { late, picture } = drawn;
  // Whether the page stood there before its first picture did.
  const painted = useRef(false);
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      painted.current = true;
    });
    return () => {
      cancelAnimationFrame(frame);
    };
  }, []);
  const onPicture = useCallback((next: TreePicture) => {
    const isLate = painted.current;
    setDrawn((before) => ({
      late: before.picture ? before.late : isLate,
      picture: next,
    }));
  }, []);
  useEffect(() => {
    clearPointed();
    startTree(rootId);
  }, [rootId]);
  // The relatives are one press away: they are laid out by then.
  useTreeAhead(rootId);
  const shown = useMemo(
    () =>
      new Set(
        (picture?.parts ?? []).filter(isPerson).map(({ personId }) => personId)
      ),
    [picture]
  );
  const own = picture?.kind === kind ? picture.options : null;
  const { actions, floating } = useViewMenu(
    kind === "graph" ? <ViewOptions /> : own,
    chrome.actions
  );
  return (
    <Page {...chrome} actions={actions} variant="flush">
      <div className="absolute inset-0">
        {picture ? (
          // A picture that arrives after the page fades in, it does not pop.
          // One that is known stands there with the page (ADR 009).
          <div className={`absolute inset-0 ${late ? "urahn-appear" : ""}`}>
            <TreeCanvas picture={picture} />
          </div>
        ) : null}
        {kind === "all" ? null : <PictureTop shown={shown} />}
        {floating}
        <Source kind={kind} onPicture={onPicture} rootId={rootId} />
        <TreeLifeCard
          hasUnions={kind === "graph" || kind === "pedigree"}
          rootId={rootId}
        />
      </div>
    </Page>
  );
};
