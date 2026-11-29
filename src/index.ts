export type {
  Certification,
  Company,
  ContactInfo,
  DateRange,
  DatesWorked,
  Intro,
  Position,
  Project,
  RawResume,
  ResumeData,
  School,
  Skill,
} from "./types";
export {
  deepMerge,
  getCertifications,
  getCompanies,
  getContactInfo,
  getProjects,
  getSchools,
  getSkills,
  normalizeResume,
} from "./normalize";
export { parseResumeYaml } from "./parse";
export { contactLinks, formatDateRange, monthYear } from "./format";
export type { ContactLink, ContactType } from "./format";
