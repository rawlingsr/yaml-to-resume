import { monthYear } from "../format";
import type { DateRange } from "../types";

/** "June 2016 - Present" or "June 2016 - November 2023", with <time> elements. Nothing without dates. */
export function TimeSpan({ dates }: { dates?: DateRange }) {
  if (!dates) {
    return null;
  }
  const [from, to] = dates;
  return (
    <span>
      <time dateTime={from.toISOString()}>{monthYear(from)}</time>
      {to
        ? (
          <>
            {" - "}
            <time dateTime={to.toISOString()}>{monthYear(to)}</time>
          </>
        )
        : " - Present"}
    </span>
  );
}
