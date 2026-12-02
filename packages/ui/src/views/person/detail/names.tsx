import { formatName } from "@tilia/core";
import type { PersonName } from "@tilia/core";

import { RecordSection } from "../../../components/record-page";
import { useTranslation } from "../../../i18n";
import { useSnapshot } from "../../../state/app";

const NameLine = ({ name }: { name: PersonName }) => {
  const { t } = useTranslation("persons");
  const facts = [
    t(`domain:nameType.${name.type}`),
    name.isPrimary ? t("name.primary") : "",
    name.callName ? t("names.called", { name: name.callName }) : "",
    name.nickname ? `„${name.nickname}“` : "",
    name.language ?? "",
  ].filter(Boolean);
  return (
    <li className="flex flex-col">
      <span className="font-medium">
        {formatName(name) || t("common:unnamed")}
      </span>
      <span className="text-muted-foreground text-xs">{facts.join(" · ")}</span>
    </li>
  );
};

/** Every name the person is known by; shown once there is more to say. */
export const NamesOverview = ({ personId }: { personId: string }) => {
  const { t } = useTranslation("persons");
  const names = useSnapshot().namesByPerson.get(personId) ?? [];
  const [only] = names;
  const plain =
    names.length === 1 &&
    only?.type === "birth" &&
    !(only.callName || only.nickname || only.language);
  if (names.length === 0 || plain) {
    return null;
  }
  return (
    <RecordSection title={t("names.title")}>
      <ul className="flex flex-col gap-2">
        {names.map((name) => (
          <NameLine key={name.id} name={name} />
        ))}
      </ul>
    </RecordSection>
  );
};
