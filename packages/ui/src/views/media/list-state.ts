import { updateRegisterFilter } from "../../components/filters/store";
import { navigate } from "../../state/router";
import { MEDIA_REGISTER, MISSING_FILTERS } from "./filters";

/** Opens the register on the items whose file is not in the project. */
export const showMissingMedia = (): void => {
  updateRegisterFilter(MEDIA_REGISTER, {
    filters: [...MISSING_FILTERS],
    query: "",
  });
  navigate({ view: "media" });
};
