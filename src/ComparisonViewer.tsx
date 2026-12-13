import { useState } from "react";
import {
  ArrowUpRight,
  Check,
  CheckCircle2,
  Clock3,
  Download,
  FlaskConical,
  Globe2,
  Image,
  Monitor,
  Play,
  Scan,
  SlidersHorizontal,
  Smartphone,
  RotateCcw,
} from "lucide-react";
import { type Job } from "./types";
import { imageSource, sample } from "./sample";
import ImageWorkbench from "./ImageWorkbench";

interface Props {
  job: Job;
  onReview: () => void;
  onEdit: () => void;
  pending: boolean;
}

export default function ComparisonViewer({ job, onReview, onEdit, pending }: Props) {
  const demo = job.id === sample.id;
  const upload = job.mode === "upload";
  const result = job.result!;
  const { width, height, columns, passed } = result;
  const [column, setColumn] = useState<number | null>(null);
  const [jump, setJump] = useState<{ position: number } | null>(null);
  const [tolerance, setTolerance] = useState(job.allowedPercent);
  const preview = tolerance !== job.allowedPercent;
  const wouldPass = result.changedPercent <= tolerance;

  const images = [
    {
      kind: "baseline",
      title: "Baseline",
      label: "A",
      url: job.baselineId ? `Saved · ${job.baselineId.slice(0, 8)}` : job.baselineUrl,
    },
    { kind: "candidate", title: "Candidate", label: "B", url: job.candidateUrl },
  ] as const;

  return (
    <section className="review-panel" aria-label="Visual comparison report" data-job-id={job.id}>
      <div className="review-heading">
        <div className="run-info">
          <div className="run-title">
            <h1 title={job.name}>{job.name}</h1>
            {demo && (
              <span
                className="demo-tag"
                title="Bundled report. Run a comparison to save a local copy."
              >
                <FlaskConical size={13} /> Demo
              </span>
            )}
            <span
              className={`status-pill ${passed ? "pass" : "changed"}`}
              title={`${result.changedPercent}% ${passed ? "≤" : ">"} ${job.allowedPercent}% allowed`}
            >
              {passed ? <CheckCircle2 size={14} /> : <Scan size={14} />}
              {passed ? "Within tolerance" : "Changes detected"}
            </span>
          </div>
          <p>
            {width < height ? <Smartphone size={15} /> : <Monitor size={15} />} {width} × {height}
            <span className="origin">
              <i />
              {upload ? <Image size={14} /> : <Globe2 size={14} />}{" "}
              {upload ? "Uploaded PNGs" : "Chromium"}
            </span>
            <span className="duration">
              <i />
              <Clock3 size={14} /> {((job.durationMs ?? 0) / 1000).toFixed(2)} s
            </span>
            {!demo && (
              <span className="timestamp">
                <i />{" "}
                {new Date(job.createdAt).toLocaleString(undefined, {
                  month: "short",
                  day: "numeric",
                  hour: "numeric",
                  minute: "2-digit",
                })}{" "}
                <i /> <code>{job.id.slice(0, 8)}</code>
              </span>
            )}
          </p>
        </div>
        <div className="review-actions">
          <a
            className="secondary-button"
            href={imageSource(job, "diff")}
            download={`${job.name.replace(/[^a-z0-9]/gi, "-")}-diff.png`}
            aria-label="Download diff PNG"
            title="Download the pixel difference as a PNG"
          >
            <Download size={16} />
            <span>Download diff</span>
          </a>
          <button
            className="review-button"
            disabled={pending || Boolean(job.acceptedBaselineId)}
            onClick={onReview}
          >
            {demo ? <Play size={15} /> : <Check size={16} />}
            {demo
              ? pending
                ? "Starting…"
                : "Run comparison"
              : job.acceptedBaselineId
                ? "Baseline accepted"
                : pending
                  ? "Saving…"
                  : "Accept candidate"}
          </button>
        </div>
      </div>
      <div className="review-grid">
        <ImageWorkbench job={job} column={column} jump={jump} />
        <aside className="inspector" aria-label="Comparison details">
          <div className="inspector-heading">
            <h2>Inspector</h2>
            <button
              className="text-button"
              onClick={onEdit}
              title="Use these settings for a new comparison"
            >
              <SlidersHorizontal size={15} /> Settings
            </button>
          </div>
          <div className="inspector-summary">
            <h3>Pixel change</h3>
            <strong className="percentage" title={`${result.changedPercent}%`}>
              {result.changedPercent.toFixed(3)}
              <span>%</span>
            </strong>
            {columns && columns.length > 1 && (
              <ChangeChart
                values={columns}
                width={width}
                column={column}
                onInspect={setColumn}
                onJump={(position) => setJump({ position })}
              />
            )}
            <dl>
              <div>
                <dt>Changed pixels</dt>
                <dd>{result.changedPixels.toLocaleString()}</dd>
              </div>
              <div>
                <dt>Total pixels</dt>
                <dd>{result.totalPixels.toLocaleString()}</dd>
              </div>
              <div>
                <dt>Allowed change</dt>
                <dd>≤ {job.allowedPercent}%</dd>
              </div>
            </dl>
          </div>
          <div className="inspector-sources">
            <h2>Source images</h2>
            {images.map(({ kind, title, label, url }) => {
              const caption = upload ? "Uploaded PNG" : demo ? new URL(url!).pathname : url;
              return (
                <a
                  className="source-row"
                  key={kind}
                  href={imageSource(job, kind)}
                  title={url ?? "Uploaded PNG"}
                  target="_blank"
                  rel="noreferrer"
                >
                  <img src={imageSource(job, kind)} alt="" />
                  <span>
                    <strong>
                      <b className={`source-key ${kind}`}>{label}</b>
                      {title}
                    </strong>
                    <small>{caption}</small>
                    <span className="sr-only">
                      Open {kind} {upload ? "PNG" : "screenshot"} in a new tab
                    </span>
                  </span>
                  <ArrowUpRight size={16} />
                </a>
              );
            })}
          </div>
          <div className="tolerance-preview">
            <div className="preview-heading">
              <h2>Tolerance preview</h2>
              <button
                className="icon-button"
                onClick={() => setTolerance(job.allowedPercent)}
                disabled={!preview}
                title="Reset tolerance preview"
                aria-label="Reset tolerance preview"
              >
                <RotateCcw size={15} />
              </button>
            </div>
            <label>
              <input
                type="range"
                min={0}
                max={100}
                step={0.01}
                aria-label="Preview allowed change"
                value={tolerance}
                aria-valuetext={`${tolerance}%`}
                onChange={(event) => setTolerance(Number(event.target.value))}
                style={{
                  background: `linear-gradient(to right, var(--accent) ${tolerance}%, var(--line) ${tolerance}%)`,
                }}
              />
              <output>{tolerance}%</output>
            </label>
            <p role="status" className={preview ? (wouldPass ? "positive" : "negative") : ""}>
              {preview
                ? (wouldPass ? "Would pass" : "Would fail") + " at this tolerance."
                : "Test a threshold without changing the run."}
            </p>
          </div>
        </aside>
      </div>
    </section>
  );
}

function ChangeChart({
  values,
  width,
  column,
  onInspect,
  onJump,
}: {
  values: number[];
  width: number;
  column: number | null;
  onInspect: (column: number | null) => void;
  onJump: (position: number) => void;
}) {
  const max = Math.max(1, ...values);
  const [cursor, setCursor] = useState(values.indexOf(Math.max(...values)));
  const active = column ?? cursor;
  const start = Math.ceil((active * width) / values.length);
  const end = Math.ceil(((active + 1) * width) / values.length) - 1;
  const detail = `x ${start}–${end} · ${values[active].toLocaleString()} px`;
  return (
    <div className="change-chart">
      <div className="chart-bars" onPointerLeave={() => onInspect(null)}>
        {values.map((count, index) => (
          <span
            key={index}
            aria-hidden="true"
            className={column === index ? "active" : count === 0 ? "empty" : ""}
            style={{ height: `${(count * 100) / max}%` }}
          />
        ))}
        <input
          type="range"
          min={0}
          max={values.length - 1}
          value={cursor}
          aria-label="Inspect changes by horizontal position"
          aria-valuetext={detail}
          onFocus={() => onInspect(cursor)}
          onBlur={() => onInspect(null)}
          onPointerMove={(event) => {
            const rect = event.currentTarget.getBoundingClientRect();
            const index = Math.floor(((event.clientX - rect.left) * values.length) / rect.width);
            onInspect(Math.max(0, Math.min(values.length - 1, index)));
          }}
          onChange={(event) => {
            const index = Number(event.target.value);
            setCursor(index);
            onInspect(index);
          }}
          onClick={(event) => {
            const index = Number(event.currentTarget.value);
            onJump(((index + 0.5) * 100) / values.length);
          }}
          onKeyDown={(event) => {
            if (event.key === "Enter" || event.key === " ") {
              event.preventDefault();
              onJump(((cursor + 0.5) * 100) / values.length);
            }
          }}
        />
      </div>
      <p>
        {column === null
          ? values.some(Boolean)
            ? "Changes across width"
            : "No changed pixels"
          : detail}
      </p>
    </div>
  );
}
