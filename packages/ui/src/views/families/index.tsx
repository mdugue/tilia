import { UsersRoundIcon } from "lucide-react";

import { RecordMissing, useRecordRoute } from "../../components/record-page";
import { useSnapshot } from "../../state/app";
import { FamilyRecord } from "./family-record";

/** One family for reading, and its edit page; the list is a lens of "Familie". */
export const FamiliesView = () => {
  const snapshot = useSnapshot();
  const open = useRecordRoute("families");
  if (!(open && snapshot.families.has(open.id))) {
    return <RecordMissing icon={<UsersRoundIcon />} section="families" />;
  }
  return <FamilyRecord editing={open.edit} familyId={open.id} key={open.id} />;
};
