import { useEffect, useState, type FormEvent } from "react";
import {
  ArrowRight,
  ChevronDown,
  Globe2,
  ImagePlus,
  UploadCloud,
  Monitor,
  Smartphone,
  FlaskConical,
  X,
} from "lucide-react";
import { sampleInput } from "./sample";
import { api, type Baseline, type Job } from "./types";

interface Props {
  baselines: Baseline[];
  initialBaseline?: Baseline;
  original?: Job;
  onCreated: (job: Job) => void;
  onClose: () => void;
}
async function encode(file: File | null) {
  if (!file) throw new Error("Choose both PNG files.");
  if (file.size > 5_000_000) throw new Error("Each PNG must be 5 MB or less.");
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(",")[1]);
    reader.onerror = () => reject(new Error("Could not read the file."));
    reader.readAsDataURL(file);
  });
}
export default function RunForm({
  baselines,
  initialBaseline,
  original,
  onCreated,
  onClose,
}: Props) {
  const [mode, setMode] = useState<"url" | "upload">(original?.mode ?? "url");
  const [name, setName] = useState(
    original?.name ?? initialBaseline?.name.replace(/ · accepted$/, "") ?? "",
  );
  const [baselineUrl, setBaselineUrl] = useState(original?.baselineUrl ?? "");
  const [candidateUrl, setCandidateUrl] = useState(
    original?.candidateUrl ??
      (initialBaseline?.sourceUrl.startsWith("http") ? initialBaseline.sourceUrl : ""),
  );
  const [baselineId, setBaselineId] = useState(initialBaseline?.id ?? original?.baselineId ?? "");
  const size = original?.viewport ?? sampleInput.viewport;
  const [preset, setPreset] = useState(
    size.width === 1280 && size.height === 800
      ? "desktop"
      : size.width === 390 && size.height === 844
        ? "mobile"
        : "custom",
  );
  const [width, setWidth] = useState(size.width);
  const [height, setHeight] = useState(size.height);
  const [allowedPercent, setAllowedPercent] = useState(original?.allowedPercent ?? 0.5);
  const [baselineFile, setBaselineFile] = useState<File | null>(null);
  const [candidateFile, setCandidateFile] = useState<File | null>(null);
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const saved = baselines.find((item) => item.id === baselineId);
  async function submit(event: FormEvent) {
    event.preventDefault();
    if (pending) return;
    setError("");
    setPending(true);
    try {
      const title =
        name.trim() ||
        (mode === "url"
          ? new URL(candidateUrl).hostname
          : candidateFile?.name?.replace(/\.png$/i, "")) ||
        "Untitled comparison";
      const body =
        mode === "url"
          ? {
              name: title.slice(0, 80),
              mode,
              ...(baselineId ? { baselineId } : { baselineUrl }),
              candidateUrl,
              viewport: { width, height },
              allowedPercent,
            }
          : {
              name: title.slice(0, 80),
              mode,
              baselinePng: await encode(baselineFile),
              candidatePng: await encode(candidateFile),
              allowedPercent,
            };
      onCreated(await api<Job>("/api/jobs", body));
    } catch (issue) {
      setError(issue instanceof Error ? issue.message : "Could not start comparison.");
    } finally {
      setPending(false);
    }
  }
  function choosePreset(value: string) {
    setPreset(value);
    if (value === "desktop") {
      setWidth(1280);
      setHeight(800);
    }
    if (value === "mobile") {
      setWidth(390);
      setHeight(844);
    }
  }
  function demo() {
    setMode("url");
    setBaselineId("");
    setName(sampleInput.name);
    setBaselineUrl(sampleInput.baselineUrl);
    setCandidateUrl(sampleInput.candidateUrl);
    setAllowedPercent(sampleInput.allowedPercent);
    setError("");
    choosePreset("desktop");
  }
  return (
    <section className="run-panel" aria-labelledby="run-heading">
      <div className="panel-title">
        <div>
          <h1 id="run-heading">{original ? "Comparison settings" : "New comparison"}</h1>
          <p>Compare two web pages or a pair of PNGs on this machine.</p>
        </div>
        <button className="icon-button" onClick={onClose} aria-label="Close new comparison">
          <X size={19} />
        </button>
      </div>
      <form onSubmit={submit}>
        <div className="form-top">
          <label className="field name-field">
            Comparison name
            <input
              value={name}
              onChange={(event) => setName(event.target.value)}
              maxLength={80}
              placeholder="Optional, e.g. Checkout · desktop"
            />
          </label>

          <div className="segmented" aria-label="Comparison source">
            <button
              type="button"
              className={mode === "url" ? "active" : ""}
              aria-pressed={mode === "url"}
              onClick={() => setMode("url")}
            >
              <Globe2 size={15} /> Web pages
            </button>
            <button
              type="button"
              className={mode === "upload" ? "active" : ""}
              aria-pressed={mode === "upload"}
              onClick={() => setMode("upload")}
            >
              <ImagePlus size={15} /> PNG files
            </button>
          </div>
          <button type="button" className="text-button" onClick={demo}>
            <FlaskConical size={15} /> Load demo
          </button>
        </div>
        {mode === "url" ? (
          <>
            {baselines.length > 0 ? (
              <label className="field">
                Baseline source
                <div className="select-wrap">
                  <select
                    value={baselineId}
                    onChange={(event) => setBaselineId(event.target.value)}
                  >
                    <option value="">Capture a URL</option>
                    {baselines.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.name} · {item.id.slice(0, 8)}
                      </option>
                    ))}
                  </select>
                  <ChevronDown size={15} />
                </div>
              </label>
            ) : null}
            <div className="source-fields">
              <label className="field">
                <span>
                  <b className="source-key">A</b>
                  Baseline {saved ? "snapshot" : "URL"}
                </span>
                <input
                  type={saved ? "text" : "url"}
                  required
                  value={saved ? saved.sourceUrl : baselineUrl}
                  readOnly={Boolean(saved)}
                  onChange={(event) => setBaselineUrl(event.target.value)}
                  placeholder="https://your-site.com"
                />
              </label>
              <ArrowRight className="source-arrow" size={19} />
              <label className="field">
                <span>
                  <b className="source-key candidate">B</b>
                  Candidate URL
                </span>
                <input
                  type="url"
                  required
                  value={candidateUrl}
                  onChange={(event) => setCandidateUrl(event.target.value)}
                  placeholder="https://preview.your-site.com"
                />
              </label>
            </div>
          </>
        ) : (
          <div className="upload-fields">
            <UploadZone name="Baseline PNG" file={baselineFile} onSelect={setBaselineFile} />
            <UploadZone name="Candidate PNG" file={candidateFile} onSelect={setCandidateFile} />
          </div>
        )}
        <div className="options-row">
          {mode === "url" ? (
            <label className="field viewport-field">
              Viewport
              <div className="select-wrap">
                <select
                  value={saved ? "saved" : preset}
                  disabled={Boolean(saved)}
                  onChange={(event) => choosePreset(event.target.value)}
                >
                  {saved ? (
                    <option value="saved">
                      Saved · {saved.viewport.width} × {saved.viewport.height}
                    </option>
                  ) : (
                    <>
                      <option value="desktop">Desktop · 1280 × 800</option>
                      <option value="mobile">Mobile · 390 × 844</option>
                      <option value="custom">Custom size</option>
                    </>
                  )}
                </select>
                {preset === "mobile" ? <Smartphone size={16} /> : <Monitor size={16} />}
              </div>
            </label>
          ) : (
            <p className="upload-limit">Matching dimensions · up to 3 million pixels</p>
          )}
          {mode === "url" && preset === "custom" && !saved ? (
            <div className="custom-size">
              <label className="field">
                Width
                <input
                  type="number"
                  min={320}
                  max={1920}
                  value={width}
                  onChange={(event) => setWidth(Number(event.target.value))}
                  required
                />
              </label>
              <label className="field">
                Height
                <input
                  type="number"
                  min={240}
                  max={1200}
                  value={height}
                  onChange={(event) => setHeight(Number(event.target.value))}
                  required
                />
              </label>
            </div>
          ) : null}
          <label className="field tolerance-field">
            Allowed change
            <div className="unit-input">
              <input
                type="number"
                min={0}
                max={100}
                step="any"
                value={allowedPercent}
                onChange={(event) => setAllowedPercent(Number(event.target.value))}
                required
              />
              <span>%</span>
            </div>
          </label>
          <button className="primary-button run-button" disabled={pending} type="submit">
            {pending ? "Starting…" : "Run comparison"}
            <ArrowRight size={16} />
          </button>
        </div>
        {error ? (
          <p className="inline-error" role="alert">
            {error}
          </p>
        ) : null}
        <p className="form-hint">
          {saved && mode === "url"
            ? "A saved baseline stays fixed. The candidate is captured at the same dimensions."
            : mode === "url"
              ? "Chromium captures the viewport with animations disabled. Only compare trusted URLs."
              : "PNG comparison · matching dimensions · up to 5 MB per file"}
        </p>
      </form>
    </section>
  );
}

function UploadZone({
  name,
  file,
  onSelect,
}: {
  name: string;
  file: File | null;
  onSelect: (file: File | null) => void;
}) {
  const [preview, setPreview] = useState("");
  const [dragging, setDragging] = useState(false);
  useEffect(() => {
    if (!file || file.size > 5_000_000 || file.type !== "image/png") {
      setPreview("");
      return;
    }
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);
  return (
    <label
      className={`upload-zone ${dragging ? "dragging" : ""}`}
      onDragOver={(event) => {
        event.preventDefault();
        setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={(event) => {
        event.preventDefault();
        setDragging(false);
        if (event.dataTransfer.files.length) onSelect(event.dataTransfer.files[0]);
      }}
    >
      {preview ? <img src={preview} alt="" /> : <UploadCloud size={28} />}
      <strong>{name}</strong>
      <span>{file?.name ?? "Drop or choose a PNG · up to 5 MB"}</span>
      <input
        type="file"
        aria-label={name}
        accept="image/png,.png"
        onChange={(event) => onSelect(event.target.files?.[0] ?? null)}
      />
    </label>
  );
}
