import { monthYear } from "../format";
import type { School } from "../types";

export function Education({ schools }: { schools: School[] }) {
  if (schools.length === 0) {
    return null;
  }
  return (
    <article className="resume-education">
      <h2>Education</h2>
      {schools.map((school, index) => <Institution key={index} school={school} />)}
    </article>
  );
}

function Institution({ school }: { school: School }) {
  return (
    <section>
      <h3 className="resume-school-header">
        {school.website ? <a href={school.website}>{school.name}</a> : school.name}
        <span>
          {school.still_attending ? "(Expected) " : null}
          <time dateTime={school.graduation_date.toISOString()}>
            {monthYear(school.graduation_date)}
          </time>
        </span>
      </h3>
      <h4>{school.degree}</h4>
      <p className="resume-description">{school.description}</p>
    </section>
  );
}
