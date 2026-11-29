import { describe, expect, it } from "vitest";
import { normalizeResume } from "../src/index";

describe("normalizeResume", () => {
  it("prefers summary over objective", () => {
    expect(normalizeResume({ summary: "S", objective: "O" }).intro).toEqual({ kind: "summary", text: "S" });
  });

  it("falls back to objective, then null", () => {
    expect(normalizeResume({ objective: "O" }).intro).toEqual({ kind: "objective", text: "O" });
    expect(normalizeResume({}).intro).toBeNull();
    expect(normalizeResume({ summary: "" }).intro).toBeNull();
  });

  it("fills in empty defaults for a minimal resume", () => {
    expect(normalizeResume({ name: "A" })).toEqual({
      name: "A",
      target_position: undefined,
      intro: null,
      schools: [],
      skills: [],
      certifications: [],
      companies: [],
      projects: [],
      contact_info: {},
    });
  });

  it("leaves out entries with hidden: true in every list", () => {
    const resume = normalizeResume({
      companies: [{
        name: "Co",
        dates_worked: ["2020-01"],
        positions: [{ title: "Shown" }, { title: "Hidden", hidden: true }],
      }],
      schools: [{ name: "U", graduation_date: "2015-05" }, { name: "Hidden U", hidden: true }],
      skills: [{ name: "Langs", keywords: ["TS"] }, { name: "Hidden", hidden: true, keywords: ["Rust"] }],
      certifications: [{ name: "Cert" }, { hidden: true }],
    });
    expect(resume.companies[0].positions.map((p) => p.title)).toEqual(["Shown"]);
    expect(resume.schools.map((s) => s.name)).toEqual(["U"]);
    expect(resume.skills.map((s) => s.name)).toEqual(["Langs"]);
    expect(resume.certifications.map((c) => c.name)).toEqual(["Cert"]);
  });

  it("doesn't validate a hidden entry, so it can be half-finished", () => {
    expect(() => normalizeResume({
      companies: [{ name: "Draft Co", hidden: true }],
      schools: [{ name: "Draft U", hidden: true, graduation_date: "someday" }],
      certifications: [{ hidden: true, url: "not a url" }],
    })).not.toThrow();
  });

  it("throws for a hidden value that isn't true or false", () => {
    expect(() => normalizeResume({ schools: [{ name: "U", hidden: "yes" }] })).toThrow(
      /Invalid hidden for school "U": "yes".*Expected true or false/,
    );
    expect(() => normalizeResume({ companies: [{ name: "Co", dates_worked: ["2020-01"], positions: [{ title: "Dev", hidden: 1 }] }] }))
      .toThrow(/Invalid hidden for position "Dev" at "Co"/);
  });

  it("drops an empty target_position", () => {
    expect(normalizeResume({ name: "A", target_position: "" }).target_position).toBeUndefined();
    expect(normalizeResume({ name: "A", target_position: "Dev" }).target_position).toBe("Dev");
  });

  it("runs the getters (hiding companies, converting dates)", () => {
    const resume = normalizeResume({
      companies: [
        { name: "Shown", dates_worked: ["2020-01"] },
        { name: "Hidden", hidden: true },
      ],
      schools: [{ name: "U", graduation_date: "2015-05" }],
    });
    expect(resume.companies.map((c) => c.name)).toEqual(["Shown"]);
    expect(resume.schools[0].graduation_date).toBeInstanceOf(Date);
  });

  it("throws for a malformed date", () => {
    expect(() => normalizeResume({ companies: [{ name: "Acme", dates_worked: ["2020-13"] }] })).toThrow(
      /company "Acme"/,
    );
  });
});

describe("projects", () => {
  const projects = (value: unknown) => normalizeResume({ projects: value }).projects;

  it("maps every field, with empty defaults", () => {
    expect(projects([
      {
        name: "Example Planner",
        url: "example.com/planner",
        dates: ["2024-01", "2024-06"],
        description: "A meal-planning web app.",
        technologies: ["TypeScript", "React"],
        achievements: ["Served 2,000 weekly users."],
      },
      { name: "Sample CLI" },
    ])).toEqual([
      {
        name: "Example Planner",
        url: "https://example.com/planner",
        dates: [new Date(Date.UTC(2024, 0, 1)), new Date(Date.UTC(2024, 5, 1))],
        description: "A meal-planning web app.",
        technologies: ["TypeScript", "React"],
        achievements: ["Served 2,000 weekly users."],
      },
      { name: "Sample CLI", description: "", technologies: [], achievements: [] },
    ]);
  });

  it("treats a missing end date as ongoing", () => {
    expect(projects([{ name: "P", dates: ["2024-01"] }])[0].dates?.[1]).toBeNull();
  });

  it("throws for a project without a name", () => {
    expect(() => projects([{ description: "No name" }])).toThrow(/Invalid name for project #1: .*Every project needs a name/);
  });

  it("throws for a url that isn't http(s) or a bare domain", () => {
    expect(() => projects([{ name: "P", url: "mailto:me@example.com" }])).toThrow(/Invalid url for project "P"/);
  });

  it("names the dates field in date errors", () => {
    expect(() => projects([{ name: "P", dates: ["2024-13"] }])).toThrow(/Invalid dates start for project "P"/);
    expect(() => projects([{ name: "P", dates: [] }])).toThrow(/Invalid dates for project "P"/);
  });

  it("throws for technologies written as a single string", () => {
    expect(() => projects([{ name: "P", technologies: "TypeScript, React" }])).toThrow(
      /Invalid technologies for project "P": .*Expected a list/,
    );
  });

  it("leaves out hidden projects without validating them", () => {
    expect(projects([{ name: "Shown" }, { hidden: true, url: "mailto:x" }]).map((p) => p.name)).toEqual(["Shown"]);
  });
});

describe("certifications", () => {
  const certs = (certifications: unknown) => normalizeResume({ certifications }).certifications;

  it("is empty when missing or null", () => {
    expect(certs(undefined)).toEqual([]);
    expect(certs(null)).toEqual([]);
  });

  it("keeps name, issuer, date, and url, and drops empty optional fields", () => {
    expect(
      certs([
        { name: "Example Test Analyst", issuer: "Example Testing Board", date: "2019-03-14", url: "https://example.org/verify" },
        { name: "Sample Cloud Basics", issuer: "", date: 2021, url: null },
        { name: "Bare" },
      ]),
    ).toEqual([
      { name: "Example Test Analyst", issuer: "Example Testing Board", date: new Date(Date.UTC(2019, 2, 14)), url: "https://example.org/verify" },
      { name: "Sample Cloud Basics", date: new Date(Date.UTC(2021, 0, 1)) },
      { name: "Bare" },
    ]);
  });

  it("throws for a list that isn't a list", () => {
    expect(() => certs({ name: "Example Test Analyst" })).toThrow(/Invalid certifications/);
  });

  it("throws for a missing or blank name, naming the entry by position", () => {
    expect(() => certs([{ name: "A" }, { issuer: "Example Testing Board" }])).toThrow(/certification #2/);
    expect(() => certs(["Example Test Analyst"])).toThrow(/certification #1/);
    expect(() => certs([{ name: "  " }])).toThrow(/certification #1/);
  });

  it("parses date with the same rules as other dates", () => {
    for (const date of ["May 2017", "2017-13", 17, "soon"]) {
      expect(() => certs([{ name: "Example Test Analyst", date }])).toThrow(/Invalid date for certification "Example Test Analyst"/);
    }
  });

  it("rejects the old year field with a pointer to date", () => {
    expect(() => certs([{ name: "Example Test Analyst", year: 2017 }])).toThrow(/year for certification "Example Test Analyst".*renamed to `date`/);
  });

  it("accepts only full http(s) urls", () => {
    for (const url of ["example.org/verify", "javascript:alert(1)", "data:text/html,hi", 42]) {
      expect(() => certs([{ name: "Example Test Analyst", url }])).toThrow(/Invalid url for certification "Example Test Analyst"/);
    }
    expect(certs([{ name: "Example Test Analyst", url: "http://example.org" }])[0].url).toBe("http://example.org");
  });
});

describe("shape validation", () => {
  const company = (extra: Record<string, unknown>) => ({ name: "Acme", dates_worked: ["2020-01"], ...extra });

  it("throws for sections that aren't lists, naming the field", () => {
    expect(() => normalizeResume({ schools: { name: "U" } })).toThrow(/Invalid schools: .* Expected a list/);
    expect(() => normalizeResume({ skills: "TypeScript" })).toThrow(/Invalid skills/);
    // A string used to be iterated character by character and silently dropped.
    expect(() => normalizeResume({ companies: "hello" })).toThrow(/Invalid companies/);
  });

  it("throws for entries that aren't key: value pairs", () => {
    expect(() => normalizeResume({ schools: ["U"] })).toThrow(/school #1/);
    expect(() => normalizeResume({ companies: [company({ positions: ["Engineer"] })] })).toThrow(
      /position #1 at "Acme"/,
    );
  });

  it("throws at load time for achievements or keywords written as a single string", () => {
    expect(() =>
      normalizeResume({ companies: [company({ positions: [{ title: "Dev", achievements: "did stuff" }] })] }),
    ).toThrow(/achievements for position "Dev" at "Acme"/);
    expect(() => normalizeResume({ skills: [{ name: "Langs", keywords: "TypeScript" }] })).toThrow(
      /keywords for skill group "Langs"/,
    );
  });

  it("throws for a mapping where text is expected", () => {
    expect(() => normalizeResume({ contact_info: { email: { a: 1 } } })).toThrow(/contact_info\.email/);
    expect(() => normalizeResume({ companies: [company({ description: ["a", "b"] })] })).toThrow(
      /description for company "Acme"/,
    );
    expect(() => normalizeResume({ contact_info: ["github: x"] })).toThrow(/Invalid contact_info/);
  });

  it("turns numbers and booleans into text, e.g. a phone number", () => {
    const resume = normalizeResume({
      contact_info: { phone: 5555550100 },
      skills: [{ name: "Years", keywords: [2020, true] }],
    });
    expect(resume.contact_info.phone).toBe("5555550100");
    expect(resume.skills[0].keywords).toEqual(["2020", "true"]);
  });

  it("keeps http(s) websites, adds https:// to a bare domain, and rejects other schemes", () => {
    const resume = normalizeResume({
      companies: [
        company({ website: "https://acme.example/jobs" }),
        company({ name: "Beta", website: "beta.example" }),
        company({ name: "Gamma" }),
      ],
      schools: [{ name: "U", graduation_date: "2015-05", website: "http://u.example" }],
    });
    expect(resume.companies.map((c) => c.website)).toEqual([
      "https://acme.example/jobs",
      "https://beta.example",
      undefined,
    ]);
    expect(resume.schools[0].website).toBe("http://u.example");

    for (const website of ["data:text/html,hi", "javascript:alert(1)", "mailto:a@b.example", "https://"]) {
      expect(() => normalizeResume({ companies: [company({ website })] })).toThrow(/website for company "Acme"/);
    }
    expect(() => normalizeResume({ schools: [{ name: "U", graduation_date: "2015-05", website: "data:x" }] }))
      .toThrow(/website for school "U"/);
  });

  it("treats still_attending as true only when it's really true", () => {
    const schools = normalizeResume({
      schools: [
        { name: "A", graduation_date: "2015-05", still_attending: true },
        { name: "B", graduation_date: "2015-05", still_attending: "false" },
      ],
    }).schools;
    expect(schools.map((s) => s.still_attending)).toEqual([true, false]);
  });

  it("names unnamed entries by position", () => {
    expect(() => normalizeResume({ companies: [company({}), { dates_worked: ["2020-13"] }] })).toThrow(
      /company #2/,
    );
  });
});

describe("dates", () => {
  const start = (from: unknown) =>
    normalizeResume({ companies: [{ name: "Acme", dates_worked: [from] }] }).companies[0].dates_worked?.[0];

  it("reads a bare year as January 1 of that year, not as milliseconds", () => {
    expect(start(2016)?.toISOString()).toBe("2016-01-01T00:00:00.000Z");
    expect(start("2016")?.toISOString()).toBe("2016-01-01T00:00:00.000Z");
  });

  it("accepts YYYY-MM and YYYY-MM-DD as UTC dates", () => {
    expect(start("2021-03")?.toISOString()).toBe("2021-03-01T00:00:00.000Z");
    expect(start("2021-03-15")?.toISOString()).toBe("2021-03-15T00:00:00.000Z");
  });

  it("accepts a Date the YAML parser already made", () => {
    const date = new Date(Date.UTC(2019, 5, 1));
    expect(start(date)).toBe(date);
  });

  it("rejects loose or impossible dates instead of guessing", () => {
    for (const from of ["1", "June 2016", "2020-13", "2020-02-30", "2020-1", 16, 2016.5, 20160, true, {}]) {
      expect(() => start(from)).toThrow(/Invalid dates_worked start for company "Acme"/);
    }
  });

  it("applies the same rules to graduation_date", () => {
    expect(() => normalizeResume({ schools: [{ name: "U", graduation_date: "May 2015" }] })).toThrow(
      /graduation_date for school "U"/,
    );
    expect(
      normalizeResume({ schools: [{ name: "U", graduation_date: 2015 }] }).schools[0].graduation_date.toISOString(),
    ).toBe("2015-01-01T00:00:00.000Z");
  });
});
