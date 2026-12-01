import { Page } from "../../../components/page";
import { RecordLayout } from "../../../components/record-page";
import { useLabels } from "../../../lib/labels";
import { PersonsCrumb } from "../breadcrumb";
import { DetailActions } from "./actions";
import { FamilyOverview } from "./family";
import { MediaGallery } from "./gallery";
import { PersonHero } from "./hero";
import { PlausibilityHints } from "./hints";
import { NamesOverview } from "./names";
import { PlacesSection } from "./places-section";
import { RecordTabs } from "./record-tabs";
import { TimelineSection } from "./timeline-section";

/**
 * The person for reading, on a wide screen: identity, pictures and the
 * life timeline in the main column; family, names and records beside it.
 */
export const DesktopDetail = ({ personId }: { personId: string }) => {
  const labels = useLabels();
  return (
    <Page
      actions={<DetailActions personId={personId} />}
      breadcrumb={<PersonsCrumb />}
      subtitle={labels.lifespan(personId)}
      title={labels.person(personId)}
      variant="flush"
    >
      <RecordLayout
        aside={
          <>
            <FamilyOverview personId={personId} />
            <NamesOverview personId={personId} />
            <RecordTabs personId={personId} />
          </>
        }
      >
        <PersonHero personId={personId} />
        <MediaGallery personId={personId} />
        <PlausibilityHints personId={personId} />
        <TimelineSection personId={personId} />
        <PlacesSection personId={personId} />
      </RecordLayout>
    </Page>
  );
};
