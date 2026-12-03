import { createListState } from "../../state/lists";
import { navigate } from "../../state/router";
import { EMPTY_MEDIA_FILTER } from "./logic";
import type { MediaFilter } from "./logic";

/** Search and filters outlive the gallery, for the way back. */
export const useMediaList = createListState<MediaFilter>(EMPTY_MEDIA_FILTER);

/** Opens the register on the items whose file is not in the project. */
export const showMissingMedia = (): void => {
  useMediaList.setState({ ...EMPTY_MEDIA_FILTER, link: "missing" });
  navigate({ view: "media" });
};
