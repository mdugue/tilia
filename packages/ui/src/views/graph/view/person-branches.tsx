import type { LayoutNode } from "../layout/types";
import type { BranchDirection, GraphPerson } from "../model/types";
import { BranchHandle, FAMILY } from "./branch-handle";
import { setBranch } from "./state";

interface PersonBranchProps {
  direction: BranchDirection;
  person: GraphPerson;
  /** The person's name as their card shows it. */
  name: string;
  /** Who stands over and under them in the block of their partners. */
  among: LayoutNode["among"];
}

/** A person's parents' or children's handle. */
const PersonBranch = ({
  among,
  direction,
  person,
  name,
}: PersonBranchProps) => {
  const up = direction === "up";
  const isAside = Boolean(among?.over) || (!up && Boolean(among?.under));
  const aside = up || among?.over ? "end" : "start";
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
      side={isAside ? aside : "middle"}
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
