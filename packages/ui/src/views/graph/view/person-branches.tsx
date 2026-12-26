import type { LayoutNode } from "../layout/types";
import type { BranchDirection, GraphPerson } from "../model/types";
import { BranchHandle, FAMILY } from "./branch-handle";
import { setBranch } from "./state";

interface PersonBranchProps {
  direction: BranchDirection;
  person: GraphPerson;
  /** The person's name as their card shows it. */
  name: string;
  /** A union with an unknown partner stands right below them. */
  hasFoot: LayoutNode["hasFoot"];
}

/** A person's parents' or children's handle. */
const PersonBranch = ({
  hasFoot,
  direction,
  person,
  name,
}: PersonBranchProps) => {
  const up = direction === "up";
  const count = up
    ? person.hiddenParents
    : person.hiddenChildren + person.hiddenPartners;
  return (
    <BranchHandle
      closed={up ? person.hasHiddenParents : undefined}
      count={count}
      direction={direction}
      name={name}
      nodeId={person.id}
      onToggle={(open) => {
        setBranch(direction, person.personId, open);
      }}
      side={!up && hasFoot ? "start" : "middle"}
      opened={up ? person.parentsOpened : person.childrenOpened}
      text={!up && person.hiddenPartners > 0 ? FAMILY : undefined}
    />
  );
};

/** Where a person's tree goes on: above their box and below it. */
export const PersonBranches = (
  person: Omit<PersonBranchProps, "direction">
) => (
  <>
    <PersonBranch direction="up" {...person} />
    <PersonBranch direction="down" {...person} />
  </>
);
