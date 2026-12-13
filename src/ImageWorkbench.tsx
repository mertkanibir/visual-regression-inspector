import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type HTMLAttributes,
} from "react";
import {
  Blend,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Columns2,
  Maximize2,
  Minimize2,
  Minus,
  MoveHorizontal,
  Plus,
  Scan,
  SplitSquareHorizontal,
  RotateCcw,
} from "lucide-react";
import { imageSource } from "./sample";
import type { Job } from "./types";
import "./workbench.css";

const views = [
  { id: "swipe", label: "Swipe", icon: SplitSquareHorizontal },
  { id: "split", label: "Side by side", icon: Columns2 },
  { id: "diff", label: "Difference", icon: Scan },
  { id: "overlay", label: "Overlay", icon: Blend },
] as const;
type View = (typeof views)[number]["id"];
const scales = [10, 25, 50, 75, 100, 150, 200, 300, 400, 800];

export default function ImageWorkbench({
  job,
  column,
  jump,
}: {
  job: Job;
  column: number | null;
  jump: { position: number } | null;
}) {
  const [view, setView] = useState<View>("swipe");
  const [swipe, setSwipe] = useState(50);
  const [opacity, setOpacity] = useState(50);
  const [zoom, setZoom] = useState(0); // 0 means fit the available space.
  const [expanded, setExpanded] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const canvas = useRef<HTMLDivElement>(null);
  const [fitScale, setFitScale] = useState(100);
  const scale = zoom || fitScale;
  const divider = useRef<HTMLInputElement>(null);
  const expandButton = useRef<HTMLButtonElement>(null);
  const { width, height, columns } = job.result!;
  const baseline = imageSource(job, "baseline");
  const candidate = imageSource(job, "candidate");
  const upload = job.mode === "upload";

  useEffect(() => {
    if (!jump) return;
    setView("swipe");
    setZoom(0);
    setSwipe(Math.round(jump.position * 10) / 10);
    const frame = requestAnimationFrame(() => divider.current?.focus());
    return () => cancelAnimationFrame(frame);
  }, [jump]);

  useLayoutEffect(() => {
    if (expanded) {
      dialog.current?.showModal();
      expandButton.current?.focus();
    } else if (dialog.current?.open) dialog.current.close();
  }, [expanded]);

  useLayoutEffect(() => {
    // Keep the divider in view when changing scale, even on a phone.
    const image = canvas.current?.querySelector<HTMLElement>(".image-frame");
    if (!image || !canvas.current) return;
    if (!zoom) {
      const observer = new ResizeObserver(() => setFitScale((image.clientWidth * 100) / width));
      observer.observe(image);
      return () => observer.disconnect();
    }
    const center = (divider.current?.valueAsNumber ?? 50) / 100;
    for (const pane of canvas.current.querySelectorAll<HTMLElement>(".canvas-scroll")) {
      pane.scrollLeft = pane.scrollWidth * center - pane.clientWidth / 2;
      pane.scrollTop = (pane.scrollHeight - pane.clientHeight) / 2;
    }
  }, [zoom, view, expanded, width]);

  function adjustZoom(direction: number) {
    const order = direction > 0 ? scales : [...scales].reverse();
    const next = order.find((n) => direction * (n - scale) > 0.1);
    if (next) setZoom(next);
  }

  // At pixel zoom each side is independently clipped, with its pan position
  // mirrored into the other pane. A touch gesture scrolls natively.
  const pane: HTMLAttributes<HTMLDivElement> = {
    className: `canvas-scroll ${zoom ? "zoomed" : "fit"}`,
    role: "region",
    tabIndex: zoom ? 0 : -1,
    onScroll({ currentTarget }) {
      if (view !== "split" || !zoom) return;
      const sibling = currentTarget.nextElementSibling ?? currentTarget.previousElementSibling;
      if (!sibling) return;
      if (sibling.scrollLeft !== currentTarget.scrollLeft)
        sibling.scrollLeft = currentTarget.scrollLeft;
      if (sibling.scrollTop !== currentTarget.scrollTop)
        sibling.scrollTop = currentTarget.scrollTop;
    },
    onPointerDown(event) {
      if (
        !zoom ||
        event.pointerType !== "mouse" ||
        event.button !== 0 ||
        event.target instanceof HTMLInputElement
      )
        return;
      if (event.target instanceof HTMLElement && event.target.closest(".image-frame")) {
        event.currentTarget.setPointerCapture(event.pointerId);
      }
    },
    onPointerMove(event) {
      if (event.pointerType === "mouse" && event.currentTarget.hasPointerCapture(event.pointerId))
        event.currentTarget.scrollBy(-event.movementX, -event.movementY);
    },
  };

  function resetSwipe() {
    setSwipe(50);
    const pane = canvas.current?.querySelector(".canvas-scroll");
    if (pane) pane.scrollLeft = (pane.scrollWidth - pane.clientWidth) / 2;
  }

  const toolbar = (
    <div className="viewer-toolbar">
      <div
        className="view-tabs"
        role="tablist"
        aria-label="Image view"
        onKeyDown={(event) => {
          if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
          event.preventDefault();
          const current = views.findIndex((item) => item.id === view);
          const next =
            event.key === "Home"
              ? 0
              : event.key === "End"
                ? views.length - 1
                : (current + (event.key === "ArrowRight" ? 1 : -1) + views.length) % views.length;
          setView(views[next].id);
          document.getElementById(`view-${views[next].id}`)?.focus();
        }}
      >
        {views.map((option) => (
          <button
            key={option.id}
            role="tab"
            tabIndex={view === option.id ? 0 : -1}
            id={`view-${option.id}`}
            aria-controls="image-view"
            aria-selected={view === option.id}
            onClick={() => setView(option.id)}
          >
            <option.icon size={16} />
            {option.id === "split" ? (
              <>
                <span className="wide-label">Side by side</span>
                <span className="short-label">Split</span>
              </>
            ) : (
              option.label
            )}
          </button>
        ))}
      </div>
      <div className="zoom-controls">
        <button
          className="icon-button"
          title="Zoom out"
          aria-label="Zoom out"
          disabled={scale <= scales[0] + 0.1}
          onClick={() => adjustZoom(-1)}
        >
          <Minus size={16} />
        </button>
        <label className="zoom-select">
          <select
            aria-label="Image zoom"
            value={zoom || "fit"}
            onChange={(event) => setZoom(Number(event.target.value) || 0)}
          >
            <option value="fit">Fit</option>
            {scales.map((n) => (
              <option key={n} value={n}>
                {n}%
              </option>
            ))}
          </select>
          <ChevronDown size={13} />
        </label>
        <button
          className="icon-button"
          title="Zoom in"
          aria-label="Zoom in"
          disabled={scale >= scales[scales.length - 1] - 0.1}
          onClick={() => adjustZoom(1)}
        >
          <Plus size={16} />
        </button>
      </div>
      <button
        className="icon-button expand-control"
        ref={expandButton}
        title={expanded ? "Exit expanded view (Esc)" : "Expand canvas"}
        aria-label={expanded ? "Exit expanded view" : "Expand canvas"}
        onClick={() => setExpanded(!expanded)}
      >
        {expanded ? <Minimize2 size={17} /> : <Maximize2 size={17} />}
      </button>
    </div>
  );
  const labelA = (
    <span>
      <b className="source-key">A</b> Baseline
    </span>
  );
  const labelB = (
    <span>
      <b className="source-key candidate">B</b> Candidate
    </span>
  );
  const highlight = column !== null && columns && (
    <div
      className="highlight-column"
      style={{ left: `${(column * 100) / columns.length}%`, width: `${100 / columns.length}%` }}
    />
  );
  const panel = (
    <div
      ref={canvas}
      className={`image-workbench ${view}`}
      id="image-view"
      role="tabpanel"
      aria-labelledby={`view-${view}`}
      style={
        {
          "--ratio": width / height,
          "--photo-width": zoom ? `${(width * zoom) / 100}px` : undefined,
        } as CSSProperties
      }
    >
      {view === "split" ? (
        [baseline, candidate].map((src, index) => (
          <div
            {...pane}
            key={src}
            aria-label={index === 0 ? "Baseline canvas" : "Candidate canvas"}
          >
            <figure className="photo">
              <figcaption>{index === 0 ? labelA : labelB}</figcaption>
              <div className="image-frame">
                <img
                  src={src}
                  alt={`${index === 0 ? "Baseline" : "Candidate"} ${upload ? "uploaded PNG" : "browser screenshot"}`}
                  draggable={false}
                />
                {highlight}
              </div>
            </figure>
          </div>
        ))
      ) : (
        <div {...pane} key={view} aria-label="Image canvas">
          {view === "diff" ? (
            <figure className="photo">
              <figcaption className="diff-legend">
                <span>
                  <i /> Changed
                </span>
                <span>
                  <i /> Ignored edges
                </span>
              </figcaption>
              <div className="image-frame">
                <img
                  src={imageSource(job, "diff")}
                  draggable={false}
                  alt="Difference map: changed pixels in pink, ignored antialiasing edges in yellow"
                />
                {highlight}
              </div>
            </figure>
          ) : (
            <figure className="photo">
              <figcaption>
                {labelA}
                {labelB}
              </figcaption>
              <div className="image-frame">
                <img
                  src={baseline}
                  alt={`Baseline ${upload ? "uploaded PNG" : "browser screenshot"}`}
                  draggable={false}
                />
                <img
                  src={candidate}
                  alt={`Candidate ${upload ? "uploaded PNG" : "browser screenshot"}`}
                  draggable={false}
                  className="blend-top"
                  style={
                    view === "overlay"
                      ? { opacity: opacity / 100 }
                      : { clipPath: `inset(0 0 0 ${swipe}%)` }
                  }
                />
                {highlight}
                {view === "swipe" && (
                  <>
                    <input
                      className="divider"
                      ref={divider}
                      type="range"
                      aria-label="Comparison divider"
                      min={0}
                      max={100}
                      step={0.1}
                      value={swipe}
                      aria-valuetext={`${swipe}% baseline`}
                      style={
                        zoom
                          ? {
                              clipPath: `inset(0 calc(${100 - swipe}% - 25px) 0 calc(${swipe}% - 25px))`,
                            }
                          : undefined
                      }
                      onChange={(event) => setSwipe(Number(event.target.value))}
                      onDoubleClick={resetSwipe}
                    />
                    <div className="swipe-line" style={{ left: `${swipe}%` }}>
                      <span>
                        <ChevronLeft size={17} />
                        <ChevronRight size={17} />
                      </span>
                    </div>
                  </>
                )}
              </div>
            </figure>
          )}
        </div>
      )}
    </div>
  );

  const controls = (
    <div className="image-controls">
      {view === "overlay" ? (
        <label>
          Candidate opacity
          <input
            type="range"
            aria-label="Candidate opacity"
            min={0}
            max={100}
            value={opacity}
            onChange={(event) => setOpacity(Number(event.target.value))}
          />
          <output>{opacity}%</output>
        </label>
      ) : view === "swipe" ? (
        <>
          <MoveHorizontal size={17} />
          <span>
            Drag the divider{" "}
            <span className="key-guide">
              or use <kbd>←</kbd> <kbd>→</kbd>
            </span>{" "}
            to compare
          </span>
          {(swipe !== 50 || zoom > 0) && (
            <button className="text-button" onClick={resetSwipe}>
              <RotateCcw size={14} /> Reset
            </button>
          )}
        </>
      ) : view === "diff" ? (
        "Pink pixels count toward the change."
      ) : zoom ? (
        "Drag an image to pan both together."
      ) : (
        "Compare both images at the same scale."
      )}
    </div>
  );

  const workbench = (
    <div className="workbench">
      {toolbar}
      {panel}
      {controls}
    </div>
  );
  return (
    <>
      {!expanded && workbench}
      <dialog
        className="expanded-view"
        ref={dialog}
        aria-label="Expanded comparison"
        onClose={() => {
          setExpanded(false);
          requestAnimationFrame(() => expandButton.current?.focus());
        }}
      >
        {expanded && workbench}
      </dialog>
    </>
  );
}
