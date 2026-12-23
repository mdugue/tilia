import { FrameIcon, MailIcon, MapIcon } from "lucide-react";
import type { ReactNode } from "react";

import { useTranslation } from "../../i18n";
import { Choice } from "./choice";
import { FORMATS } from "./look";
import type { Format } from "./look";

const FORMAT_ICONS: Record<Format, ReactNode> = {
  card: <MailIcon aria-hidden="true" />,
  plan: <MapIcon aria-hidden="true" />,
  poster: <FrameIcon aria-hidden="true" />,
};

/** What is made: a poster, a plan to fold, or a card. */
export const FormatChoice = ({
  format,
  onChange,
}: {
  format: Format;
  onChange: (format: Format) => void;
}) => {
  const { t } = useTranslation("poster");
  return (
    <Choice
      label={t("format.label")}
      nameOf={(value) => t(`format.${value}`)}
      onChange={onChange}
      pictures={FORMAT_ICONS}
      value={format}
      values={FORMATS}
    />
  );
};
