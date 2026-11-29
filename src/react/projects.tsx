import type { Project } from "../types";
import { TimeSpan } from "./time-span";

/** Side projects, open-source work, and similar. Renders nothing when there are none. */
export function Projects({ projects }: { projects: Project[] }) {
  if (projects.length === 0) {
    return null;
  }
  return (
    <article className="resume-projects">
      <h2>Projects</h2>
      {projects.map((project, index) => <ProjectEntry key={index} project={project} />)}
    </article>
  );
}

function ProjectEntry({ project }: { project: Project }) {
  return (
    <section className="resume-project">
      <h3 className="resume-project-header">
        {project.url ? <a href={project.url}>{project.name}</a> : <span>{project.name}</span>}
        <TimeSpan dates={project.dates} />
      </h3>
      {project.description ? <p className="resume-description">{project.description}</p> : null}
      {project.technologies.length > 0
        ? (
          <ul className="resume-project-technologies">
            {project.technologies.map((technology, index) => <li key={index}>{technology}</li>)}
          </ul>
        )
        : null}
      {project.achievements.length > 0
        ? (
          <ul>
            {project.achievements.map((achievement, index) => <li key={index}>{achievement}</li>)}
          </ul>
        )
        : null}
    </section>
  );
}
