import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { createPortal } from "react-dom";

export type Origin = {
  left: number;
  top: number;
  width: number;
  height: number;
  radius: number;
  ratio: number;
};

type Frame = { left: number; top: number; width: number; height: number };

function imageSrc(file: string) {
  return `${import.meta.env.BASE_URL}${file}`;
}

function prefersReducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function visibleViewport() {
  const viewport = window.visualViewport;
  return {
    left: viewport?.offsetLeft ?? 0,
    top: viewport?.offsetTop ?? 0,
    width: viewport?.width ?? window.innerWidth,
    height: viewport?.height ?? window.innerHeight,
  };
}

function fitFrame(ratio: number): Frame {
  const safeRatio = ratio > 0 ? ratio : 1;
  const view = visibleViewport();
  const mobile = window.matchMedia(
    "(hover: none) and (pointer: coarse)",
  ).matches;
  const inset = mobile ? 12 : 0;
  const padX = mobile
    ? inset
    : Math.min(88, Math.max(68, view.width * 0.08));
  const padTop = mobile ? inset : 96;
  const padBottom = mobile ? inset : 40;
  const maxW = Math.max(view.width - padX * 2, 1);
  const maxH = Math.max(view.height - padTop - padBottom, 1);
  let width = maxW;
  let height = width / safeRatio;
  if (height > maxH) {
    height = maxH;
    width = height * safeRatio;
  }
  return {
    left: view.left + (view.width - width) / 2,
    top: view.top + padTop + (maxH - height) / 2,
    width,
    height,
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

function focusableControls(root: HTMLElement) {
  return Array.from(root.querySelectorAll<HTMLElement>("button")).filter(
    (button) => !button.hidden && button.tabIndex >= 0,
  );
}

function ProjectLightbox({
  id,
  images,
  title,
  startIndex,
  origin,
  onClose,
}: {
  id: string;
  images: string[];
  title: string;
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
    window.visualViewport?.addEventListener("resize", onResize);
    window.visualViewport?.addEventListener("scroll", onResize);
    return () => {
      window.removeEventListener("resize", onResize);
      window.visualViewport?.removeEventListener("resize", onResize);
      window.visualViewport?.removeEventListener("scroll", onResize);
    };
  }, [phase]);

  useEffect(() => {
    const blockScroll = (event: Event) => {
      event.preventDefault();
    };
    document.addEventListener("wheel", blockScroll, { passive: false });
    document.addEventListener("touchmove", blockScroll, { passive: false });
    (closeRef.current ?? rootRef.current)?.focus({ preventScroll: true });
    return () => {
      document.removeEventListener("wheel", blockScroll);
      document.removeEventListener("touchmove", blockScroll);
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
      if (event.key === "Tab") {
        const root = rootRef.current;
        if (!root) return;
        const items = focusableControls(root);
        if (items.length === 0) return;
        const first = items[0];
        const last = items[items.length - 1];
        const active = document.activeElement;
        if (event.shiftKey && (active === first || !root.contains(active))) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && (active === last || !root.contains(active))) {
          event.preventDefault();
          first.focus();
        }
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
  const label = `${title}, image ${index + 1} of ${count}`;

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
      aria-label={label}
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
          alt={label}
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

export default ProjectLightbox;
