import { useState } from "react";
import projectData from "../data/projects.json";
import ArrowUpRight from "./ArrowUpRight";
import ProjectLightbox, { type Origin } from "./ProjectLightbox";

type Project = {
  title: string;
  kind: string;
  description: string;
  stack: string[];
  liveUrl: string;
  sourceUrl: string;
  placeholder: boolean;
  visual: string;
  mobile?: boolean;
  images: string[];
  keyFacts?: Array<string | KeyFactInput> | string;
  whatsBeenDone?: string[] | string;
};

type KeyFactInput = {
  label?: string;
  value?: string | number;
  text?: string;
  prefix?: string;
  suffix?: string;
};

type KeyFact = {
  label: string;
  value: string;
  text: string;
  prefix: string;
  suffix: string;
};

const projects: Project[] = projectData;

function imageSrc(file: string) {
  return `${import.meta.env.BASE_URL}${file}`;
}

function textList(value: string[] | string | undefined) {
  if (!value) return [];
  const items = Array.isArray(value) ? value : [value];
  return items.map((item) => item.trim()).filter(Boolean);
}

function splitFactNumber(raw: string) {
  const match = raw.trim().match(/^(.*?)(\d+(?:[.,]\d+)?)(.*)$/);
  if (!match?.[2]) return null;
  return {
    prefix: match[1].trim(),
    value: match[2],
    suffix: match[3].trim(),
  };
}

function combineAffix(left: string, right: string) {
  const start = left.trim();
  const end = right.trim();
  if (!start) return end;
  if (!end || start === end) return start;
  return `${start}${end}`;
}

function parseKeyFact(entry: string | KeyFactInput): KeyFact | null {
  if (typeof entry === "string") {
    const parts = entry
      .split("|")
      .map((part) => part.trim())
      .filter(Boolean);
    const numberIndex = parts.findIndex((part) => splitFactNumber(part));
    if (numberIndex === -1) return null;
    const number = splitFactNumber(parts[numberIndex]);
    const text = parts.slice(numberIndex + 1).join(" ");
    if (!number || !text) return null;
    return {
      label: parts.slice(0, numberIndex).join(" "),
      text,
      ...number,
    };
  }
  const rawValue =
    typeof entry.value === "number" ? String(entry.value) : entry.value?.trim() ?? "";
  const number = splitFactNumber(rawValue);
  const text = entry.text?.trim() ?? "";
  if (!number || !text) return null;
  return {
    label: entry.label?.trim() ?? "",
    value: number.value,
    text,
    prefix: combineAffix(entry.prefix ?? "", number.prefix),
    suffix: combineAffix(number.suffix, entry.suffix ?? ""),
  };
}

function keyFactList(value: Project["keyFacts"]) {
  if (!value) return [];
  const items = Array.isArray(value) ? value : [value];
  return items
    .map((item) => parseKeyFact(item))
    .filter((item): item is KeyFact => item !== null);
}

function carouselId(title: string) {
  return `carousel-${title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;
}

function ProjectArtwork({
  project,
  index,
}: {
  project: Project;
  index: number;
}) {
  return (
    <div
      className={`project-art project-art--${project.visual}`}
      aria-hidden="true"
    >
      <div className="project-art__chrome">
        <span className="project-art__mark">RM / WORK</span>
        <span>0{index + 1} — 03</span>
      </div>
      {project.visual === "shop" && (
        <div className="shop-preview">
          <div className="shop-preview__copy">
            <span>GOOD THINGS, WELL MADE</span>
            <strong>
              Make room
              <br />
              for better.
            </strong>
            <i>EXPLORE THE COLLECTION ↗</i>
          </div>
          <div className="shop-preview__object">
            <span>
              FORM
              <br />
              01
            </span>
          </div>
          <div className="shop-preview__caption">
            OBJECTS FOR EVERYDAY LIVING&nbsp; · &nbsp;2026
          </div>
        </div>
      )}
      {project.visual === "signal" && (
        <div className="signal-preview">
          <div className="signal-preview__heading">
            <span>WEEKLY OVERVIEW</span>
            <b>↗</b>
          </div>
          <strong>
            Everything
            <br />
            in focus.
          </strong>
          <div className="signal-preview__chart">
            {[32, 54, 42, 68, 51, 84, 62, 93, 71, 100, 78, 88].map(
              (height, i) => (
                <span key={i} style={{ height: `${height}%` }} />
              ),
            )}
          </div>
          <div className="signal-preview__foot">
            <span>THIS MONTH</span>
            <b>+ 24.8%</b>
          </div>
        </div>
      )}
      {project.visual === "mobile" && (
        <div className="mobile-preview">
          <div className="mobile-preview__phone">
            <div className="mobile-preview__status">
              <span>9:41</span>
              <span>●●●　▰</span>
            </div>
            <div className="mobile-preview__brand">
              little things<span>✳</span>
            </div>
            <small>YOUR DAY, AT YOUR PACE</small>
            <strong>
              Make space
              <br />
              for what matters.
            </strong>
            <div className="mobile-preview__button">
              Start with one thing&nbsp; ↗
            </div>
          </div>
          <div className="mobile-preview__aside">
            A SMALLER SCREEN.
            <br />
            THE SAME CARE.
          </div>
        </div>
      )}
      <span className="project-art__stamp">PREVIEW PLACEHOLDER</span>
    </div>
  );
}


function readOrigin(source: HTMLElement | null): Origin | null {
  if (!source) return null;
  const button = source.classList.contains("project-cover")
    ? source
    : (source
        .closest("article")
        ?.querySelector<HTMLElement>(".project-cover") ?? null);
  if (!button) return null;
  const rect = button.getBoundingClientRect();
  if (rect.width < 2 || rect.height < 2) return null;
  const radius =
    Number.parseFloat(getComputedStyle(button).borderTopLeftRadius) || 0;
  const img = button.querySelector("img");
  const ratio =
    img && img.naturalWidth > 0
      ? img.naturalWidth / img.naturalHeight
      : rect.width / rect.height;
  return {
    left: rect.left,
    top: rect.top,
    width: rect.width,
    height: rect.height,
    radius,
    ratio,
  };
}


function Work() {
  const [openGallery, setOpenGallery] = useState<{
    title: string;
    index: number;
    origin: Origin | null;
  } | null>(null);
  const [openDetails, setOpenDetails] = useState<Record<string, boolean>>({});
  const openProject =
    projects.find((project) => project.title === openGallery?.title) ?? null;
  const openImages = openProject?.images ?? [];

  return (
    <section
      className="work-section section wrap"
      id="work"
      aria-labelledby="work-title"
    >
      <div className="section-heading">
        <h2 id="work-title">
          Selected projects<span className="highlight-word__dot">.</span>
        </h2>

        <p className="section-heading__aside">
          A few places to start.
          <br />
          More to come.
        </p>
      </div>

      <div className="project-grid">
        {projects.map((project, index) => {
          const images = project.images;
          const keyFacts = keyFactList(project.keyFacts);
          const whatsBeenDone = textList(project.whatsBeenDone);
          const hasDetails = keyFacts.length > 0 || whatsBeenDone.length > 0;
          const detailsOpen = Boolean(openDetails[project.title]);
          const detailsId = `${carouselId(project.title)}-details`;
          const isOpen = openGallery?.title === project.title;
          const previewImages = project.mobile
            ? images.slice(0, 3)
            : images.slice(0, 1);

          return (
            <article
              className={project.mobile ? "project project--mobile" : "project"}
              key={project.title}
            >
              {previewImages.length > 0 ? (
                <div className="project__shots">
                  {previewImages.map((file, shotIndex) => (
                    <button
                      key={file}
                      type="button"
                      className="project-cover"
                      aria-haspopup="dialog"
                      aria-expanded={isOpen && openGallery?.index === shotIndex}
                      aria-controls={carouselId(project.title)}
                      onClick={(event) =>
                        setOpenGallery({
                          title: project.title,
                          index: shotIndex,
                          origin: readOrigin(event.currentTarget),
                        })
                      }
                    >
                      <img
                        src={imageSrc(file)}
                        alt={`${project.title} screen ${shotIndex + 1}`}
                      />
                    </button>
                  ))}
                </div>
              ) : (
                <ProjectArtwork project={project} index={index} />
              )}
              <div className="project__meta">
                <div className="project__title-row">
                  <div>
                    <p className="project__kind">{project.kind}</p>
                    <h3>{project.title}</h3>
                  </div>
                </div>
                <p className="project__description">{project.description}</p>
                <ul className="tag-list" aria-label="Technologies">
                  {project.stack.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>

                <div className="project__links">
                  <a
                    href="#work"
                    onClick={(event) => {
                      event.preventDefault();
                      setOpenGallery({
                        title: project.title,
                        index: 0,
                        origin: readOrigin(event.currentTarget),
                      });
                    }}
                  >
                    Gallery <ArrowUpRight />
                  </a>
                  {project.liveUrl && (
                    <a href={project.liveUrl} target="_blank" rel="noreferrer">
                      Live demo <ArrowUpRight />
                    </a>
                  )}
                  {project.sourceUrl && (
                    <a
                      href={project.sourceUrl}
                      target="_blank"
                      rel="noreferrer"
                    >
                      Source code <ArrowUpRight />
                    </a>
                  )}
                </div>
                {hasDetails && (
                  <button
                    type="button"
                    className="project__more"
                    aria-expanded={detailsOpen}
                    aria-controls={detailsId}
                    onClick={() => {
                      const opening = !detailsOpen;
                      setOpenDetails((current) => ({
                        ...current,
                        [project.title]: !current[project.title],
                      }));
                      if (!opening) return;
                      const panelId = detailsId;
                      requestAnimationFrame(() => {
                        requestAnimationFrame(() => {
                          const panel = document.getElementById(panelId);
                          if (!panel) return;
                          const reduce = window.matchMedia(
                            "(prefers-reduced-motion: reduce)",
                          ).matches;
                          panel.scrollIntoView({
                            behavior: reduce ? "auto" : "smooth",
                            block: "end",
                          });
                        });
                      });
                    }}
                  >
                    {detailsOpen ? "Hide details ↑" : "More details ↓"}
                  </button>
                )}
              </div>
              {hasDetails && detailsOpen && (
                <div className="project__details" id={detailsId}>
                        {keyFacts.length > 0 && (
                          <section>
                            <h3>Key facts</h3>
                            <ul className="project__facts">
                              {keyFacts.map((fact, factIndex) => (
                                <li key={`${factIndex}-${fact.value}-${fact.text}`}>
                                  {fact.label && (
                                    <p className="project__fact-label">{fact.label}</p>
                                  )}
                                  <p className="project__fact-value">
                                    {fact.prefix && (
                                      <span className="project__fact-mark">
                                        {fact.prefix}
                                      </span>
                                    )}
                                    {fact.value}
                                    {fact.suffix && (
                                      <span className="project__fact-mark">
                                        {fact.suffix}
                                      </span>
                                    )}
                                  </p>
                                  <p className="project__fact-text">{fact.text}</p>
                                </li>
                              ))}
                            </ul>
                          </section>
                        )}
                        {whatsBeenDone.length > 0 && (
                          <section>
                            <h3>What's been done</h3>
                            <ul className="project__done">
                              {whatsBeenDone.map((item, itemIndex) => (
                                <li key={`${itemIndex}-${item}`}>
                                  <span
                                    className="project__done-mark highlight-word"
                                    aria-hidden="true"
                                  >
                                    <span className="highlight-word__dot">.</span>
                                  </span>
                                  <span>{item}</span>
                                </li>
                              ))}
                            </ul>
                          </section>
                        )}
                </div>
              )}
            </article>
          );
        })}
      </div>
      {openProject && openImages.length > 0 && (
        <ProjectLightbox
          key={openProject.title}
          id={carouselId(openProject.title)}
          images={openImages}
          title={openProject.title}
          startIndex={openGallery?.index ?? 0}
          origin={openGallery?.origin ?? null}
          onClose={() => setOpenGallery(null)}
        />
      )}
    </section>
  );
}

export default Work;
