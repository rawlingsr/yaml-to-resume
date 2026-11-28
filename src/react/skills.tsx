import type { Skill } from "../types";

/**
 * A list of skill names renders as a grid. If any entry has keywords, the list renders as groups,
 * each name followed by its keywords.
 */
export function Skills({ skills }: { skills: Skill[] }) {
  if (skills.length === 0) {
    return null;
  }
  const grouped = skills.some((skill) => skill.keywords.length > 0);
  return (
    <article className="resume-skills">
      <h2>Skills</h2>
      {grouped
        ? (
          <ul className="resume-skill-list-keywords">
            {skills.map((skill, index) => (
              <li key={index}>
                {skill.name}
                <Keywords keywords={skill.keywords} />
              </li>
            ))}
          </ul>
        )
        : (
          <ul className="resume-skill-list">
            {skills.map((skill, index) => <li key={index}>{skill.name}</li>)}
          </ul>
        )}
    </article>
  );
}

function Keywords({ keywords }: { keywords: string[] }) {
  if (keywords.length === 0) {
    return null;
  }
  return (
    <ul className="resume-skill-keywords">
      {keywords.map((keyword, index) => <li key={index}>{keyword}</li>)}
    </ul>
  );
}
