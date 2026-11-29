import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { normalizeResume } from "../src/index";
import { ContactLinks, CoverLetter, Resume, ResumeHeader } from "../src/react/index";

const resume = normalizeResume({
  name: "Sample Person",
  target_position: "Developer",
  summary: "Builds things.",
  companies: [
    {
      name: "Current Co",
      location: "Remote",
      website: "https://current.example",
      dates_worked: ["2020-01"],
      positions: [{ title: "Engineer", dates_worked: ["2021-03", "2022-04"], achievements: ["Shipped it"] }],
    },
    { name: "Hidden Co", hidden: true, positions: [] },
  ],
  schools: [{ name: "Sample U", degree: "BS", graduation_date: "2015-05", still_attending: true }],
  skills: [{ name: "Languages", keywords: ["TypeScript", "Rust"] }],
  contact_info: { github: "sample", email: "sample@example.com" },
});

const html = (element: React.ReactElement) => renderToStaticMarkup(element);
const order = (markup: string, ...needles: string[]) => needles.map((n) => markup.indexOf(n));

describe("<Resume>", () => {
  it("renders the default sections in order", () => {
    const [intro, education, experience, skills] = order(
      html(<Resume resume={resume} />),
      "<h2>Summary</h2>",
      "<h2>Education</h2>",
      "<h2>Experience</h2>",
      "<h2>Skills</h2>",
    );
    expect(intro).toBeGreaterThan(-1);
    expect(intro).toBeLessThan(education);
    expect(education).toBeLessThan(experience);
    expect(experience).toBeLessThan(skills);
  });

  it("follows a custom section order and leaves out sections not listed", () => {
    const markup = html(<Resume resume={resume} sections={["skills", "experience"]} />);
    const [skills, experience] = order(markup, "<h2>Skills</h2>", "<h2>Experience</h2>");
    expect(skills).toBeLessThan(experience);
    expect(markup).not.toContain("Education");
    expect(markup).not.toContain("Summary");
  });

  it("renders no intro when there is no summary or objective", () => {
    const markup = html(<Resume resume={{ ...resume, intro: null }} sections={["intro"]} />);
    expect(markup).toBe('<div class="resume"></div>');
  });

  it("adds a caller's className next to the resume class", () => {
    expect(html(<Resume resume={resume} sections={[]} className="mine" />)).toBe('<div class="resume mine"></div>');
  });

  it("labels an objective as Objective and applies the heading class", () => {
    const markup = html(
      <Resume
        resume={{ ...resume, intro: { kind: "objective", text: "Get hired." } }}
        sections={["intro"]}
        introHeadingClassName="flush"
      />,
    );
    expect(markup).toContain('<h2 class="flush">Objective</h2>Get hired.');
  });

  it("shows dates, Present for ongoing jobs, and leaves out hidden companies", () => {
    const markup = html(<Resume resume={resume} />);
    expect(markup).toContain('<time dateTime="2020-01-01T00:00:00.000Z">January 2020</time> - Present');
    expect(markup).toContain("March 2021</time> - <time");
    expect(markup).toContain("April 2022");
    expect(markup).toContain('<a href="https://current.example">');
    expect(markup).toContain("Remote");
    expect(markup).not.toContain("Hidden Co");
  });

  it("renders nothing for empty education, experience, and skills", () => {
    const empty = { ...resume, schools: [], companies: [], skills: [] };
    expect(html(<Resume resume={empty} sections={["education", "experience", "skills"]} />))
      .toBe('<div class="resume"></div>');
  });

  it("links a school's name only when it has a website", () => {
    expect(html(<Resume resume={resume} sections={["education"]} />))
      .toContain('<h3 class="resume-school-header">Sample U<span>');
    const linked = { ...resume, schools: [{ ...resume.schools[0], website: "https://sample-u.example" }] };
    expect(html(<Resume resume={linked} sections={["education"]} />))
      .toContain('<h3 class="resume-school-header"><a href="https://sample-u.example">Sample U</a><span>');
  });

  it("marks a school still being attended as Expected", () => {
    expect(html(<Resume resume={resume} sections={["education"]} />)).toContain("(Expected) <time");
  });

  it("renders skill keywords", () => {
    const markup = html(<Resume resume={resume} sections={["skills"]} />);
    expect(markup).toContain('<ul class="resume-skill-list-keywords"><li>Languages<ul class="resume-skill-keywords">');
    expect(markup).toContain("<li>TypeScript</li><li>Rust</li>");
  });

  it("renders a list of skill names as a grid", () => {
    const flat = normalizeResume({ skills: ["TypeScript", "Git"] });
    expect(html(<Resume resume={flat} sections={["skills"]} />)).toBe(
      '<div class="resume"><article class="resume-skills"><h2>Skills</h2>' +
      '<ul class="resume-skill-list"><li>TypeScript</li><li>Git</li></ul></article></div>',
    );
  });

  it("renders a mixed list as groups, names without keywords on their own", () => {
    const mixed = normalizeResume({ skills: ["Git", { name: "Languages", keywords: ["TypeScript"] }] });
    const markup = html(<Resume resume={mixed} sections={["skills"]} />);
    expect(markup).toContain('<ul class="resume-skill-list-keywords"><li>Git</li><li>Languages<ul');
  });
});

describe("projects section", () => {
  const withProjects = {
    ...resume,
    projects: normalizeResume({
      projects: [
        {
          name: "Example Planner",
          url: "https://example.com/planner",
          dates: ["2024-01"],
          description: "A meal-planning web app.",
          technologies: ["TypeScript", "React"],
          achievements: ["Served 2,000 weekly users."],
        },
        { name: "Sample CLI" },
      ],
    }).projects,
  };

  it("comes between experience and skills in the default order", () => {
    const [experience, projects, skills] = order(
      html(<Resume resume={withProjects} />),
      "<h2>Experience</h2>",
      "<h2>Projects</h2>",
      "<h2>Skills</h2>",
    );
    expect(experience).toBeGreaterThan(-1);
    expect(experience).toBeLessThan(projects);
    expect(projects).toBeLessThan(skills);
  });

  it("links the name when there's a url and shows dates, technologies, and achievements", () => {
    const markup = html(<Resume resume={withProjects} sections={["projects"]} />);
    expect(markup).toContain(
      '<h3 class="resume-project-header"><a href="https://example.com/planner">Example Planner</a>' +
      '<span><time dateTime="2024-01-01T00:00:00.000Z">January 2024</time> - Present</span></h3>',
    );
    expect(markup).toContain('<p class="resume-description">A meal-planning web app.</p>');
    expect(markup).toContain('<ul class="resume-project-technologies"><li>TypeScript</li><li>React</li></ul>');
    expect(markup).toContain("<ul><li>Served 2,000 weekly users.</li></ul>");
  });

  it("leaves out the link, dates, and empty lists when a project doesn't have them", () => {
    const markup = html(<Resume resume={withProjects} sections={["projects"]} />);
    expect(markup).toContain('<section class="resume-project"><h3 class="resume-project-header"><span>Sample CLI</span></h3></section>');
  });

  it("renders nothing when there are no projects", () => {
    expect(html(<Resume resume={resume} sections={["projects"]} />)).toBe('<div class="resume"></div>');
  });
});

describe("certifications section", () => {
  const withCerts = {
    ...resume,
    certifications: [
      { name: "Example Test Analyst", issuer: "Example Testing Board", date: new Date(Date.UTC(2019, 2, 14)), url: "https://example.org/verify" },
      { name: "Sample Cloud Basics" },
    ],
  };

  it("comes last in the default order", () => {
    const [skills, certifications] = order(html(<Resume resume={withCerts} />), "<h2>Skills</h2>", "<h2>Certifications</h2>");
    expect(skills).toBeGreaterThan(-1);
    expect(skills).toBeLessThan(certifications);
  });

  it("links the name when there's a url and joins issuer and the year of the date", () => {
    const markup = html(<Resume resume={withCerts} sections={["certifications"]} />);
    expect(markup).toContain('<li><a href="https://example.org/verify">Example Test Analyst</a>, Example Testing Board, 2019</li>');
    expect(markup).toContain("<li>Sample Cloud Basics</li>");
  });

  it("follows a custom order, e.g. right after education", () => {
    const markup = html(<Resume resume={withCerts} sections={["education", "certifications", "skills"]} />);
    const [education, certifications, skills] = order(
      markup,
      "<h2>Education</h2>",
      "<h2>Certifications</h2>",
      "<h2>Skills</h2>",
    );
    expect(education).toBeLessThan(certifications);
    expect(certifications).toBeLessThan(skills);
  });

  it("renders nothing when there are no certifications", () => {
    expect(html(<Resume resume={resume} sections={["certifications"]} />)).toBe('<div class="resume"></div>');
  });
});

describe("<ContactLinks>", () => {
  it("renders one link per contact field, without icons by default", () => {
    const markup = html(<ContactLinks info={resume.contact_info} />);
    expect(markup).toContain('href="https://github.com/sample/"');
    expect(markup).toContain('href="mailto:sample@example.com"');
    expect(markup).toContain("GitHub Profile: sample");
    expect(markup).not.toContain("<i");
  });

  it("uses renderIcon for each link", () => {
    const markup = html(
      <ContactLinks info={resume.contact_info} renderIcon={(link) => <i data-icon={link.type} />} />,
    );
    expect(markup).toContain('<i data-icon="github"></i>');
    expect(markup).toContain('<i data-icon="email"></i>');
  });

  it("renders nothing for missing contact info", () => {
    expect(html(<ContactLinks info={null} />)).toBe("");
  });
});

describe("<CoverLetter>", () => {
  it("renders the header, then the letter inside a body wrapper", () => {
    const markup = html(
      <CoverLetter header={<header>Head</header>}>
        <p>Dear hiring team,</p>
      </CoverLetter>,
    );
    expect(markup).toBe(
      '<section class="resume-cover-letter"><header>Head</header>' +
      '<div class="resume-cover-letter-body"><p>Dear hiring team,</p></div></section>',
    );
  });

  it("adds a caller's className and works without a header", () => {
    expect(html(<CoverLetter className="mine">Hi</CoverLetter>)).toBe(
      '<section class="resume-cover-letter mine"><div class="resume-cover-letter-body">Hi</div></section>',
    );
  });

  it("pairs with a ResumeHeader that doesn't link the name", () => {
    const markup = html(
      <CoverLetter header={<ResumeHeader name="Sample Person" homeHref={null} />}>
        <p>Letter</p>
      </CoverLetter>,
    );
    expect(markup).toContain('<div class="resume-header-home"><div><h1>Sample Person</h1></div></div>');
    expect(markup).not.toContain("<a");
  });
});

describe("<ResumeHeader>", () => {
  it("shows the name, position, logo, and contact links, linking home", () => {
    const markup = html(
      <ResumeHeader
        name={resume.name}
        target_position={resume.target_position}
        contact_info={resume.contact_info}
        logo={<img src="/logo.png" alt="logo" />}
        homeHref="/home"
      />,
    );
    expect(markup).toContain('<a href="/home" class="resume-header-home"><img src="/logo.png" alt="logo"/>');
    expect(markup).toContain("<h1>Sample Person</h1><h2>Developer</h2>");
    expect(markup).toContain("GitHub Profile: sample");
  });

  it("shows the name without a link when homeHref is null", () => {
    const markup = html(<ResumeHeader name="A" homeHref={null} />);
    expect(markup).toContain('<div class="resume-header-home"><div><h1>A</h1></div></div>');
    expect(markup).not.toContain("<a");
  });

  it("leaves out the position heading when there is none", () => {
    const markup = html(<ResumeHeader name="A" />);
    expect(markup).toContain('<a href="/" class="resume-header-home"><div><h1>A</h1></div></a>');
  });
});

// List keys are indexes rather than the item text, so repeated text can't produce duplicate keys.
// Index keys are safe here because resume lists never change after render (no reordering,
// inserting, or filtering) and the items have no state; that's not true of lists in general.
// React's server renderer doesn't warn about duplicate keys, so this only checks that every
// repeated item renders.
describe("duplicate text", () => {
  it("renders repeated achievements, keywords, schools, and certifications", () => {
    const duplicates = normalizeResume({
      companies: [{ name: "Co", dates_worked: ["2020-01"], positions: [{ title: "Dev", achievements: ["Same", "Same"] }] }],
      skills: [{ name: "Langs", keywords: ["TS", "TS"] }, { name: "Langs", keywords: [] }],
      schools: [
        { name: "U", degree: "BS", graduation_date: "2015-05" },
        { name: "U2", degree: "BS", graduation_date: "2016-05" },
      ],
      certifications: [{ name: "Cert" }, { name: "Cert" }],
    });
    const markup = html(<Resume resume={duplicates} />);
    expect(markup).toContain("<li>Same</li><li>Same</li>");
    expect(markup).toContain("<li>TS</li><li>TS</li>");
    expect(markup).toContain("<li>Cert</li><li>Cert</li>");
    expect(markup.match(/<h4>BS<\/h4>/g)).toHaveLength(2);
  });
});
