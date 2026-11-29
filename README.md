# yaml-to-resume

Write your resume once in YAML, and render it as a web page you can print to PDF.

`yaml-to-resume` reads a YAML file and gives you either typed data or ready-made React components. The components have no hooks and no client-side JavaScript, so they work as React Server Components and in any React setup. An optional stylesheet handles layout and print page breaks.

- **One source of truth:** your resume lives in a readable YAML file you can keep in git.
- **Overrides:** merge a second file on top for private details (phone, email) or a different job title per application.
- **Bring your own site:** drop `<Resume>` into an existing Next.js (or other React) site, or use only the data.

## Install

`yaml-to-resume` isn't on npm yet. Install it from GitHub, pinned to a release:

```sh
npm install github:rawlingsr/yaml-to-resume#semver:^0.3.0
# or: pnpm add github:rawlingsr/yaml-to-resume#semver:^0.3.0
# React is only needed for the components:
npm install react
```

Requires Node.js 22 or later. A GitHub install contains the TypeScript source, not compiled JavaScript, so it needs a bundler that compiles TypeScript from your dependencies. In Next.js that means one line of config (see [Use it in Next.js](#use-it-in-nextjs-app-router)).

## Write your resume

The package ships a complete, fictional example: [`examples/resume.yaml`](examples/resume.yaml). It is never loaded for you; `loadResume` always reads the file you point it at. Copy the example into your own project and edit the copy:

```sh
mkdir -p content
cp node_modules/yaml-to-resume/examples/resume.yaml content/resume.yaml
# Optional: an override file for private details. Add it to .gitignore if it holds your phone or email.
cp node_modules/yaml-to-resume/examples/resume.override.yaml content/resume.override.yaml
```

Then point `loadResume` at `content/resume.yaml`, as in the Next.js example below. The example is tested against every release, so it always matches the version you installed.

The fields:

| Field | Notes |
| --- | --- |
| `name` | Your name. |
| `target_position` | Optional. The job title shown under your name. |
| `summary` or `objective` | Optional intro paragraph. If both are present, `summary` wins. |
| `contact_info` | Optional. `github`, `linkedin`, `email`, `phone`, `location`, `website`. |
| `companies` | List of jobs: `name`, `location`, `website`, `description`, `dates_worked` (required), `positions`. |
| `companies[].positions` | `title`, `description`, `achievements` (list), optional `dates_worked`. |
| `schools` | `name`, `degree`, `description`, `website`, `graduation_date`, optional `still_attending: true` (Graduation date shown as "(Expected)"). |
| `skills` | A list of skill names, or a list of groups with `name` and `keywords` (list). See **Skills** below. |
| `projects` | Optional list: `name`, plus optional `url` (full URL or bare domain; makes the name a link), `dates` (like `dates_worked`), `description`, `technologies` (list), and `achievements` (list). |
| `certifications` | Optional list: `name`, plus optional `issuer`, `date` (written like other dates, e.g. `2017-05-18`, `2017-05`, or `2017`; only the year is shown) and `url` (a full `http` or `https` link, such as a verification page, which makes the name a link). |

**Dates** are written `YYYY-MM`, e.g. `2023-11`. A year on its own (`2016`) or a full date (`2023-11-15`) also works. Other formats, like `June 2016` or `11/2023`, are errors rather than guesses.

- `dates_worked: [2021-03, 2023-11]` second date is interpreted as the end of a date range.
- `dates_worked: [2021-03]` or `[2021-03, null]` means "from specified date to Present".

**Hiding entries:** add `hidden: true` to leave an entry out without deleting it. It works on companies, positions, schools, projects, skill groups, and certifications. A hidden entry isn't checked further, so it can be unfinished. Plain text items, such as achievements, keywords, and skill names in a flat list, can't be hidden; delete them or comment them out.

```yaml
companies:
  - name: Old Internship Co
    hidden: true
    dates_worked: [2016-06, 2016-08]
```

**Skills** come in two forms. A list of names renders as a grid:

```yaml
skills: [TypeScript, React, Node.js, Git, Docker]
```

Groups render each name followed by its keywords:

```yaml
skills:
  - name: Languages
    keywords: [TypeScript, JavaScript, SQL]
  - name: Tools
    keywords: [Git, Docker]
```

Pick one form per resume. In a list that mixes the two, a plain name renders as a group with no keywords.

**Lists** (`companies`, `positions`, `achievements`, `schools`, `projects`, `technologies`, `skills`, `keywords`, `certifications`) must be YAML lists, written as `- item` lines or `[a, b]`. A single string where a list belongs is an error, so a forgotten `-` fails when the resume loads instead of breaking the page. Text fields can be written as numbers (handy for a phone number), but not as nested `key: value` pairs.

**Websites** for companies and schools take a full `http`/`https` URL or a bare domain (`example.com` becomes `https://example.com`). Other kinds of links, such as `mailto:` or `data:`, are errors.

**Contact links:**

- `github` and `linkedin` take a username or a full URL on that site. Anything else (say, a GitLab URL under `github`) is an error, so a link is never labeled "GitHub" when it points somewhere else.
- `website` takes a bare domain (`example.com` becomes `https://example.com/`) or a full URL.
- `email`, `phone` and `location` become `mailto:`, `tel:` and map links.

## Overrides

Pass one optional override file as `overrideFile` (any name, any location) and it is deep-merged on top of the first. If the file doesn't exist, it's skipped. See [`examples/resume.override.yaml`](examples/resume.override.yaml).

- Objects merge key by key, so you can add `contact_info.email` and keep `contact_info.github`.
- Scalars, lists and `null` **replace** the base value, so overriding `skills` replaces the whole list.

Only one override is merged at a time. Two ways to use it:

- **Private details:** keep your phone and email in an override file listed in `.gitignore`, so the main resume can be public.
- **Tailoring for an application:** keep one override per application (for example `content/overrides/acme.yaml` with a different `target_position` or `summary`) and pass the path of the one you want when you load the resume. Since only one is merged, an application's file should also include any private details it needs.

For example, to choose the override with an environment variable:

```tsx
// RESUME_FOR=acme npm run build   →   uses content/overrides/acme.yaml
// With RESUME_FOR unset, no override is used.
const application = process.env.RESUME_FOR;
const resume = await loadResume({
  file: join(process.cwd(), "content", "resume.yaml"),
  overrideFile: application
    ? join(process.cwd(), "content", "overrides", `${application}.yaml`)
    : undefined,
});
```

## Use it in Next.js (App Router)

Tell Next to compile the package, since the GitHub install is TypeScript source:

```ts
// next.config.ts
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: ["yaml-to-resume"],
};

export default nextConfig;
```

Load the resume in a server component and render it:

```tsx
// app/resume/page.tsx
import { join } from "node:path";
import { loadResume } from "yaml-to-resume/node";
import { Resume, ResumeHeader } from "yaml-to-resume/react";

export default async function ResumePage() {
  const resume = await loadResume({
    // Literal path segments keep Turbopack's file tracing scoped to this folder.
    file: join(process.cwd(), "content", "resume.yaml"),
    overrideFile: join(process.cwd(), "content", "resume.override.yaml"),
  });

  return (
    <>
      <ResumeHeader
        name={resume.name}
        target_position={resume.target_position}
        contact_info={resume.contact_info}
      />
      <main>
        <Resume resume={resume} sections={["intro", "skills", "experience", "education"]} />
      </main>
    </>
  );
}
```

Import the default styles once, before your own CSS so your rules win:

```tsx
// app/layout.tsx
import "yaml-to-resume/styles.css";
// ...your own CSS imports go after this line, so your rules win
```

### Components

From `yaml-to-resume/react`:

- **`<Resume resume sections? className? introHeadingClassName?>`** renders the body. `sections` sets the order and which sections appear: any of `"intro"`, `"education"`, `"experience"`, `"projects"`, `"skills"`, `"certifications"` (default: all six, in that order). A section whose list is empty (and the intro, when there's no summary or objective) renders nothing.
- **`<ResumeHeader name target_position? contact_info? logo? homeHref? renderIcon?>`** shows your name, title and contact links. `logo` is any React node (e.g. your `<Image>`); `homeHref` is where the name links (default `/`); pass `homeHref={null}` for no link, e.g. on a cover letter.
- **`<ContactLinks info renderIcon?>`** shows just the contact links, e.g. for a contact page.
- **`<CoverLetter header? className?>`** lays out a cover letter: the header, then the letter you pass as children. See [Cover letters](#cover-letters).
- The sections on their own: `Introduction`, `Experience`, `Education`, `Projects`, `Skills` and `Certifications`.

**Icons:** the package ships no icon set. Pass `renderIcon` to `<ResumeHeader>` or `<ContactLinks>` to add your own:

```tsx
<ContactLinks info={resume.contact_info} renderIcon={(link) => <MyIcon name={link.type} />} />
```

`link.type` is one of `"linkedin"`, `"github"`, `"email"`, `"location"`, `"website"`, `"phone"`.

### Styling

`yaml-to-resume/styles.css` is optional. Every class name starts with `resume-`, so it won't clash with your site's CSS. To change the look, override classes like these:

- `.resume`: the root of `<Resume>`
- `.resume-header`, `.resume-header-home`, `.resume-header-links`
- `.resume-company`, `.resume-company-header`, `.resume-position`, `.resume-position-header`
- `.resume-education`, `.resume-school-header`
- `.resume-skills`, `.resume-skill-list` (names), `.resume-skill-list-keywords`, `.resume-skill-keywords` (groups)
- `.resume-projects`, `.resume-project`, `.resume-project-header`, `.resume-project-technologies`
- `.resume-certifications`, `.resume-certification-list`
- `.resume-cover-letter`, `.resume-cover-letter-body`
- `.resume-contact`, `.resume-contact-btn`, `.resume-contact-text`
- `.resume-description`

## Without React, or without Node

The main entry, `yaml-to-resume`, has no file-system access and no React, so it also works in browser and edge bundles, as long as your bundler compiles it (see [Install](#install)):

```ts
import { contactLinks, formatDateRange, normalizeResume, parseResumeYaml } from "yaml-to-resume";

const raw = parseResumeYaml(resumeYamlText, overrideYamlText); // override is optional
const resume = normalizeResume(raw); // validates; converts dates to Date objects

for (const company of resume.companies) {
  console.log(company.name, formatDateRange(company.dates_worked)); // "June 2017 - February 2021"
}
console.log(contactLinks(resume.contact_info)); // [{ type, label, value, href }, ...]
```

`normalizeResume` and `loadResume` return a `ResumeData`. That type and the others (`Company`, `Position`, `School`, `Project`, `Skill`, `Certification`, `ContactInfo`, `DateRange`) are exported from the main entry. A `DateRange` is `[start, end]`, and an `end` of `null` means "Present".

In Node, `yaml-to-resume/node` also has `readResumeYaml({ file, overrideFile })`, which reads and merges the files but doesn't validate them.

## Printing to PDF

Open the page in a browser and print it, choosing "Save as PDF". With `styles.css` loaded, each job, position and section is kept together on one page where possible.

### Cover letters

`<CoverLetter>` puts a letter before the resume. When printed with `styles.css`, the letter gets its own page and the resume starts on the next one. You load and render the letter's text yourself, so any format works. For example, a Markdown file rendered with [`react-markdown`](https://github.com/remarkjs/react-markdown):

```tsx
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import Markdown from "react-markdown";
import { CoverLetter, Resume, ResumeHeader } from "yaml-to-resume/react";

// In a server component, after loading `resume`:
const letter = await readFile(join(process.cwd(), "content", "cover-letter.md"), "utf8");
const you = { name: resume.name, target_position: resume.target_position, contact_info: resume.contact_info };

return (
  <>
    <CoverLetter header={<ResumeHeader {...you} homeHref={null} />}>
      <Markdown>{letter}</Markdown>
    </CoverLetter>
    <ResumeHeader {...you} />
    <Resume resume={resume} />
  </>
);
```

`homeHref={null}` keeps the name on the letter from being a link. A letter usually names the company, so keep it out of version control if your repository is public, or keep one per application.

Tip: the browser uses the page title as the default PDF filename, so set it to something like `"Alex Rivera - Software Engineer"`. In Next.js, return it as `title` from `generateMetadata`.

## Errors

Mistakes fail when the resume is loaded (so in Next.js, at build time), with a message naming the field:

```
Invalid dates_worked start for company "Example Labs": "2021-13" in resume data. Expected a date like 2023-11 (YYYY, YYYY-MM, or YYYY-MM-DD).
```

This covers:

- malformed dates, empty `dates_worked: []`, and a company with no `dates_worked` (the message suggests `hidden: true`)
- a `hidden` value other than `true` or `false` (`hidden: yes` is a string in YAML)
- a missing `graduation_date`
- a field that should be a list but isn't, an entry that isn't `key: value` pairs, or `key: value` pairs where text belongs
- a company or school `website` that isn't an `http`/`https` URL or a bare domain
- a `github` or `linkedin` value that isn't a username or a URL on that site
- a project without a `name`, or with a bad `url` or `dates`
- a certification without a `name`, a malformed `date`, a leftover `year` field (renamed to `date`), or a `url` that isn't a full `http`/`https` URL
- a file whose top level isn't a `key: value` mapping
- YAML syntax errors, which also name the file

## License

MIT
