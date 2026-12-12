import type { Activity } from "./logic";

const HEIGHT = 18;

/**
 * What happened over the years, under the slider: a bar for the births of
 * each year and a mark for every year someone set out on a journey, so the
 * busy and the quiet times can be found before dragging there.
 */
export const ActivityStrip = ({
  activity,
  first,
  label,
}: {
  activity: Activity;
  first: number;
  label: string;
}) => {
  const years = activity.births.length;
  const most = Math.max(1, ...activity.births);
  if (years < 2) {
    return null;
  }
  return (
    <svg
      aria-label={label}
      className="text-muted-foreground block h-[18px] w-full"
      preserveAspectRatio="none"
      role="img"
      viewBox={`0 0 ${years} ${HEIGHT}`}
    >
      {activity.births.map((count, index) =>
        count === 0 ? null : (
          <rect
            fill="currentColor"
            height={(count / most) * (HEIGHT - 5)}
            // oxlint-disable-next-line react/no-array-index-key -- one bar per year, in order
            key={index}
            opacity={0.45}
            width={1}
            x={index}
            y={HEIGHT - (count / most) * (HEIGHT - 5)}
          />
        )
      )}
      {activity.journeys.map((year) => (
        <rect
          fill="var(--urahn-accent)"
          height={4}
          key={year}
          width={1.2}
          x={year - first - 0.1}
          y={0}
        />
      ))}
    </svg>
  );
};
