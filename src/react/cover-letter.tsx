import type { ReactNode } from "react";

/**
 * A cover letter page: your header, then the letter. When printed (with styles.css), whatever comes
 * next, such as the resume, starts on a new page. The body is yours to render, e.g. from Markdown.
 */
export function CoverLetter({ header, className, children }: {
  /** Usually `<ResumeHeader ... homeHref={null} />`, so the printed name isn't a link. */
  header?: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section className={className ? `resume-cover-letter ${className}` : "resume-cover-letter"}>
      {header}
      <div className="resume-cover-letter-body">{children}</div>
    </section>
  );
}
