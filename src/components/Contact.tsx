import type { MouseEvent } from "react";
import site from "../data/site.json";
import ArrowUpRight from "./ArrowUpRight";

function scrollToSection(event: MouseEvent<HTMLAnchorElement>, id: string) {
  const target = document.getElementById(id);
  if (!target) return;

  event.preventDefault();
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  target.scrollIntoView({
    behavior: reduce ? "auto" : "smooth",
    block: "start",
  });
  if (window.location.hash !== `#${id}`) {
    history.pushState(null, "", `#${id}`);
  }
}

function Contact() {
  const contactLinks = [
    site.email ? { label: "Email", href: `mailto:${site.email}` } : null,
    site.githubUrl ? { label: "GitHub", href: site.githubUrl } : null,
    site.linkedinUrl ? { label: "LinkedIn", href: site.linkedinUrl } : null,
  ].filter((link): link is { label: string; href: string } => link !== null);

  return (
    <section
      className="contact-section section wrap"
      id="contact"
      aria-labelledby="contact-title"
    >
      <div className="contact-section__body">
        <div className="contact-section__title">
          <h2 id="contact-title">
            Something good starts with{" "}
            <span className="highlight-word">
              hello<span className="highlight-word__dot">.</span>
            </span>
          </h2>
        </div>
        <div className="contact-section__aside">
          <p>
            Have an idea, a question, or a frontend challenge? I’d be glad to
            hear from you.
          </p>
          <ul className="contact-links">
            {contactLinks.map((link) => (
              <li key={link.label}>
                <a
                  href={link.href}
                  {...(link.href.startsWith("mailto:")
                    ? {}
                    : { target: "_blank", rel: "me noreferrer" })}
                >
                  {link.label}
                  <ArrowUpRight />
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <footer className="site-footer">
        <p className="eyebrow hero__eyebrow">
          <span className="status-dot" /> Made with care in Lithuania
        </p>
        <nav className="footer-nav" aria-label="Site pages">
          <a href="#about" onClick={(event) => scrollToSection(event, "about")}>
            About
          </a>
          <a
            href="#contact"
            onClick={(event) => scrollToSection(event, "contact")}
          >
            Contact
          </a>
          <a href="/terms/">Terms</a>
        </nav>

        <a
          className="back-top"
          href="#top"
          onClick={(event) => {
            if (window.location.hash !== "#top") return;
            event.preventDefault();
            const reduce = window.matchMedia(
              "(prefers-reduced-motion: reduce)",
            ).matches;
            window.scrollTo({
              top: 0,
              behavior: reduce ? "auto" : "smooth",
            });
          }}
        >
          BACK TO TOP ↑
        </a>
      </footer>
    </section>
  );
}

export default Contact;
