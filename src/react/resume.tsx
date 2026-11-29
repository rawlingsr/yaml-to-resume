import type { ReactNode } from "react";
import type { ResumeData } from "../types";
import { Certifications } from "./certifications";
import { Education } from "./education";
import { Experience } from "./experience";
import { Introduction } from "./introduction";
import { Projects } from "./projects";
import { Skills } from "./skills";

export type ResumeSection = "intro" | "education" | "experience" | "projects" | "skills" | "certifications";

// Every section renders nothing when its list is empty, so all of them are safe in the defaults.
const defaultSections: ResumeSection[] = ["intro", "education", "experience", "projects", "skills", "certifications"];

/** The resume body, with sections in the given order. */
export function Resume({
  resume,
  sections = defaultSections,
  introHeadingClassName,
  className,
}: {
  resume: ResumeData;
  sections?: ResumeSection[];
  introHeadingClassName?: string;
  className?: string;
}) {
  const render = {
    intro: () => <Introduction key="intro" intro={resume.intro} headingClassName={introHeadingClassName} />,
    education: () => <Education key="education" schools={resume.schools} />,
    experience: () => <Experience key="experience" companies={resume.companies} />,
    projects: () => <Projects key="projects" projects={resume.projects} />,
    skills: () => <Skills key="skills" skills={resume.skills} />,
    certifications: () => <Certifications key="certifications" certifications={resume.certifications} />,
  } satisfies Record<ResumeSection, () => ReactNode>;
  return (
    <div className={className ? `resume ${className}` : "resume"}>
      {sections.map((section) => render[section]())}
    </div>
  );
}
