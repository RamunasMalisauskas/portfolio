import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { createPortal } from "react-dom";
import projectData from "../data/projects.json";
import ArrowUpRight from "./ArrowUpRight";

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

const FACT_PREFIXES = new Set(["+", "↑", "↓"]);

function splitFactNumber(raw: string) {
  const match = raw.trim().match(/^([+↑↓])?(\d+(?:[.,]\d+)?)(%?)$/);
  if (!match?.[2]) return null;
  return { prefix: match[1] ?? "", value: match[2], suffix: match[3] ?? "" };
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
  const value =
    typeof entry.value === "number" ? String(entry.value) : entry.value?.trim() ?? "";
  const text = entry.text?.trim() ?? "";
  if (!/^\d+(?:[.,]\d+)?$/.test(value) || !text) return null;
  return {
    label: entry.label?.trim() ?? "",
    value,
    text,
    prefix: entry.prefix && FACT_PREFIXES.has(entry.prefix) ? entry.prefix : "",
    suffix: entry.suffix === "%" ? "%" : "",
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

type Frame = { left: number; top: number; width: number; height: number };

type Origin = Frame & { radius: number; ratio: number };

function prefersReducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function fitFrame(ratio: number): Frame {
  const safeRatio = ratio > 0 ? ratio : 1;
  const mobile = window.matchMedia(
    "(hover: none) and (pointer: coarse)",
  ).matches;
  if (mobile) {
    const width = window.innerWidth * 0.96;
    const height = width / safeRatio;
    return {
      left: (window.innerWidth - width) / 2,
      top: (window.innerHeight - height) / 2,
      width,
      height,
    };
  }
  const padX = Math.min(88, Math.max(68, window.innerWidth * 0.08));
  const padTop = 96;
  const padBottom = 40;
  const maxW = Math.max(window.innerWidth - padX * 2, 1);
  const maxH = Math.max(window.innerHeight - padTop - padBottom, 1);
  let width = maxW;
  let height = width / safeRatio;
  if (height > maxH) {
    height = maxH;
    width = height * safeRatio;
  }
  return {
    left: (window.innerWidth - width) / 2,
    top: padTop + (maxH - height) / 2,
    width,
    height,
  };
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

function Chevron({ direction }: { direction: "left" | "right" }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" width="22" height="22">
      <path
        d={
          direction === "left"
            ? "M14.5 5.5 8 12l6.5 6.5"
            : "M9.5 5.5 16 12l-6.5 6.5"
        }
        fill="none"
        stroke="currentColor"
        strokeWidth="1.35"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function ProjectLightbox({
  id,
  images,
  startIndex,
  origin,
  onClose,
}: {
  id: string;
  images: string[];
  startIndex: number;
  origin: Origin | null;
  onClose: () => void;
}) {
  const count = images.length;
  const reduce = prefersReducedMotion();
  const touchNav = window.matchMedia(
    "(hover: none) and (pointer: coarse)",
  ).matches;
  const ratioRef = useRef(origin?.ratio ?? 3 / 2);
  const phaseRef = useRef<"from" | "open" | "closing">(reduce ? "open" : "from");
  const indexRef = useRef(startIndex);
  const onCloseRef = useRef(onClose);
  const closeRef = useRef<HTMLButtonElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const swipeRef = useRef<{ x: number; y: number } | null>(null);
  const swipedRef = useRef(false);
  const openerRef = useRef<HTMLElement | null>(
    document.activeElement instanceof HTMLElement ? document.activeElement : null,
  );
  const [index, setIndex] = useState(startIndex);
  const [leaving, setLeaving] = useState<number | null>(null);
  const [arriving, setArriving] = useState(false);
  const [phase, setPhase] = useState(phaseRef.current);
  const [frame, setFrame] = useState<Frame>(() =>
    origin && !reduce
      ? {
          left: origin.left,
          top: origin.top,
          width: origin.width,
          height: origin.height,
        }
      : fitFrame(ratioRef.current),
  );

  onCloseRef.current = onClose;
  phaseRef.current = phase;
  indexRef.current = index;

  function requestClose() {
    if (phaseRef.current === "closing") return;
    if (reduce || !origin) {
      if (!origin && !reduce) {
        setPhase("closing");
        window.setTimeout(() => onCloseRef.current(), 900);
        return;
      }
      onCloseRef.current();
      return;
    }
    setPhase("closing");
    setFrame({
      left: origin.left,
      top: origin.top,
      width: origin.width,
      height: origin.height,
    });
  }

  function onPointerDown(event: ReactPointerEvent<HTMLDivElement>) {
    if (!touchNav || event.pointerType === "mouse") return;
    swipeRef.current = { x: event.clientX, y: event.clientY };
    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      // A real pointer can be captured. The swipe still completes on pointerup.
    }
  }

  function onPointerUp(event: ReactPointerEvent<HTMLDivElement>) {
    const start = swipeRef.current;
    swipeRef.current = null;
    if (!start || phaseRef.current !== "open") return;
    const dx = event.clientX - start.x;
    const dy = event.clientY - start.y;
    const absX = Math.abs(dx);
    const absY = Math.abs(dy);
    if (Math.max(absX, absY) < 56) return;
    swipedRef.current = true;
    if (absX > absY) step(dx < 0 ? 1 : -1);
    else requestClose();
  }

  function step(delta: number) {
    if (count < 2 || phaseRef.current !== "open") return;
    const current = indexRef.current;
    const next = (current + delta + count) % count;
    setLeaving(current);
    setArriving(true);
    setIndex(next);
  }

  useEffect(() => {
    if (reduce) return;
    let inner = 0;
    const outer = requestAnimationFrame(() => {
      inner = requestAnimationFrame(() => {
        setFrame(fitFrame(ratioRef.current));
        setPhase("open");
      });
    });
    return () => {
      cancelAnimationFrame(outer);
      cancelAnimationFrame(inner);
    };
  }, [reduce]);

  useEffect(() => {
    if (phase !== "closing" || !origin) return;
    const timer = window.setTimeout(() => onCloseRef.current(), 1500);
    return () => window.clearTimeout(timer);
  }, [phase, origin]);

  useEffect(() => {
    if (phase !== "open") return;
    function onResize() {
      setFrame(fitFrame(ratioRef.current));
    }
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [phase]);

  useEffect(() => {
    const html = document.documentElement;
    const previousHtml = html.style.overflow;
    const previousBody = document.body.style.overflow;
    html.style.overflow = "hidden";
    document.body.style.overflow = "hidden";
    (closeRef.current ?? rootRef.current)?.focus({ preventScroll: true });
    return () => {
      html.style.overflow = previousHtml;
      document.body.style.overflow = previousBody;
      openerRef.current?.focus({ preventScroll: true });
    };
  }, []);

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        requestClose();
        return;
      }
      if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
      event.preventDefault();
      if (event.repeat) return;
      step(event.key === "ArrowRight" ? 1 : -1);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const radius = phase === "open" ? 6 : (origin?.radius ?? 6);

  return createPortal(
    <div
      ref={rootRef}
      id={id}
      className={[
        "lightbox",
        touchNav ? "lightbox--touch" : "",
        origin ? "" : "lightbox--center",
        phase === "open" ? "is-open" : "",
        phase === "closing" ? "is-closing" : "",
      ]
        .filter(Boolean)
        .join(" ")}
      role="dialog"
      aria-modal="true"
      aria-label="Gallery"
      tabIndex={-1}
      onPointerDown={onPointerDown}
      onPointerUp={onPointerUp}
      onPointerCancel={() => {
        swipeRef.current = null;
      }}
    >
      <button
        type="button"
        className="lightbox__veil"
        aria-label="Close"
        onClick={() => {
          if (swipedRef.current) {
            swipedRef.current = false;
            return;
          }
          requestClose();
        }}
      />
      <div
        className="lightbox__frame"
        style={{
          left: frame.left,
          top: frame.top,
          width: frame.width,
          height: frame.height,
          borderRadius: radius,
        }}
        onTransitionEnd={(event) => {
          if (phaseRef.current !== "closing") return;
          if (event.target !== event.currentTarget) return;
          if (event.propertyName !== "width" && event.propertyName !== "left") {
            return;
          }
          onCloseRef.current();
        }}
      >
        {leaving !== null && (
          <img
            className="lightbox__photo is-leaving"
            src={imageSrc(images[leaving])}
            alt=""
            onAnimationEnd={() => setLeaving(null)}
          />
        )}
        <img
          key={images[index]}
          className={arriving ? "lightbox__photo is-arriving" : "lightbox__photo"}
          src={imageSrc(images[index])}
          alt=""
          onLoad={(event) => {
            const img = event.currentTarget;
            if (!img.naturalWidth) return;
            ratioRef.current = img.naturalWidth / img.naturalHeight;
            if (phaseRef.current === "open") setFrame(fitFrame(ratioRef.current));
          }}
        />
      </div>
      {!touchNav && (
        <>
          <button
            ref={closeRef}
            type="button"
            className="lightbox__control lightbox__close"
            aria-label="Close"
            onClick={requestClose}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true" width="16" height="16">
              <path
                d="M6 6l12 12M18 6 6 18"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.35"
                strokeLinecap="round"
              />
            </svg>
          </button>
          {count > 1 && (
            <>
              <button
                type="button"
                className="lightbox__control lightbox__nav lightbox__nav--prev"
                aria-label="Previous image"
                onClick={() => step(-1)}
              >
                <Chevron direction="left" />
              </button>
              <button
                type="button"
                className="lightbox__control lightbox__nav lightbox__nav--next"
                aria-label="Next image"
                onClick={() => step(1)}
              >
                <Chevron direction="right" />
              </button>
            </>
          )}
        </>
      )}
    </div>,
    document.body,
  );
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
                    onClick={() =>
                      setOpenDetails((current) => ({
                        ...current,
                        [project.title]: !current[project.title],
                      }))
                    }
                  >
                    {detailsOpen ? "Hide details ↑" : "More details ↓"}
                  </button>
                )}
              </div>
              {hasDetails && detailsOpen && (
                <div className="project__details" id={detailsId}>
                        {keyFacts.length > 0 && (
                          <section>
                            <h2>Key facts</h2>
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
                            <h2>What's been done</h2>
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
          startIndex={openGallery?.index ?? 0}
          origin={openGallery?.origin ?? null}
          onClose={() => setOpenGallery(null)}
        />
      )}
    </section>
  );
}

export default Work;
