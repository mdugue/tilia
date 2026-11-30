import { Page } from "../../../components/page";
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
      <div className="absolute inset-0 [scrollbar-width:thin] overflow-auto xl:grid xl:grid-cols-[minmax(0,1fr)_minmax(20rem,25rem)] xl:overflow-hidden">
        <div className="[scrollbar-width:thin] px-8 py-10 xl:min-h-0 xl:overflow-auto">
          <div className="mx-auto flex max-w-3xl flex-col gap-9">
            <PersonHero personId={personId} />
            <MediaGallery personId={personId} />
            <PlausibilityHints personId={personId} />
            <TimelineSection personId={personId} />
            <PlacesSection personId={personId} />
          </div>
        </div>
        <aside className="border-border flex [scrollbar-width:thin] flex-col gap-9 border-t px-8 py-10 xl:min-h-0 xl:overflow-auto xl:border-s xl:border-t-0 xl:px-7">
          <FamilyOverview personId={personId} />
          <NamesOverview personId={personId} />
          <RecordTabs personId={personId} />
        </aside>
      </div>
    </Page>
  );
};
