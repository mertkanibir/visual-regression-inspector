import { useCallback, useEffect, useRef, useState } from "react";
import {
  Plus,
  SplitSquareHorizontal,
  CircleHelp,
  ScanLine,
  Clock3,
  Layers3,
  History,
  Bookmark,
  ArrowUpRight,
  ChevronRight,
  CheckCircle2,
  CircleAlert,
  X,
  Monitor,
  ArrowRight,
  Search,
  FlaskConical,
  Code2,
} from "lucide-react";
import RunForm from "./RunForm";
import ComparisonViewer from "./ComparisonViewer";
import { api, artifact, type Baseline, type Job } from "./types";
import { sample, sampleInput } from "./sample";

const destinations = [
  { id: "workspace", name: "Compare", icon: SplitSquareHorizontal },
  { id: "history", name: "Run history", icon: History },
  { id: "baselines", name: "Baselines", icon: Bookmark },
] as const;

type Page = (typeof destinations)[number]["id"] | "guide";
interface FormState {
  baseline?: Baseline;
  original?: Job;
}

export default function App() {
  const [page, setPage] = useState<Page>("workspace");
  const [jobs, setJobs] = useState<Job[]>([]);
  const [baselines, setBaselines] = useState<Baseline[]>([]);
  const [selectedId, setSelectedId] = useState("");
  const [form, setForm] = useState<FormState | null>(null);
  const [error, setError] = useState("");
  const [connectionError, setConnectionError] = useState("");
  const [toast, setToast] = useState("");
  const [online, setOnline] = useState(false);
  const [pending, setPending] = useState(false);
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");
  const latestRequest = useRef(0);
  const selected = jobs.find((job) => job.id === selectedId) ?? sample;
  const completed = jobs.filter((job) => job.status === "complete");
  const changed = completed.filter((job) => !job.result?.passed);
  const busy = jobs.filter((job) => ["running", "queued"].includes(job.status));

  const refresh = useCallback(async () => {
    const request = ++latestRequest.current;
    try {
      const data = await api<{ jobs: Job[]; baselines: Baseline[] }>("/api/jobs");
      if (request !== latestRequest.current) return;
      setJobs(data.jobs);
      setBaselines(data.baselines);
      setSelectedId((id) => id || data.jobs[0]?.id || sample.id);
      setOnline(true);
      setConnectionError("");
    } catch {
      if (request !== latestRequest.current) return;
      setOnline(false);
      setConnectionError(
        "Cannot reach the local server. Start Prism with npm run dev to run comparisons.",
      );
    }
  }, []);

  useEffect(() => {
    void refresh();
    const timer = window.setInterval(refresh, 1600);
    return () => window.clearInterval(timer);
  }, [refresh]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(""), 5000);
    return () => window.clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [page, form, selectedId]);

  function openJob(job: Job) {
    window.scrollTo(0, 0);
    setSelectedId(job.id);
    setForm(null);
    setPage("workspace");
    setError("");
  }

  function showForm(options: FormState = {}) {
    setForm(options);
    setPage("workspace");
    setError("");
  }

  function created(job: Job) {
    latestRequest.current++;
    setJobs((previous) => [job, ...previous.filter((item) => item.id !== job.id)]);
    openJob(job);
  }

  async function review() {
    setError("");
    setPending(true);
    try {
      if (selected.id === sample.id) {
        created(await api<Job>("/api/jobs", sampleInput));
      } else {
        await api<Baseline>(`/api/jobs/${selected.id}/accept`, {});
        await refresh();
        setToast("Candidate saved to Baselines. The original comparison is unchanged.");
      }
    } catch (issue) {
      setError(issue instanceof Error ? issue.message : "Could not complete the request.");
    } finally {
      setPending(false);
    }
  }

  const history = jobs.filter(
    (job) =>
      (filter === "all" ||
        (filter === "changed" && job.status === "complete" && !job.result?.passed) ||
        (filter === "passed" && job.result?.passed) ||
        (filter === "errors" && job.status === "error")) &&
      [job.name, job.candidateUrl, job.baselineUrl, job.id].some((value) =>
        value?.toLowerCase().includes(search.trim().toLowerCase()),
      ),
  );

  return (
    <div className="app-shell">
      <a className="skip-link" href="#main-content">
        Skip to workspace
      </a>
      <header className="app-toolbar">
        <a
          className="brand"
          href="#"
          onClick={(event) => {
            event.preventDefault();
            openJob(selected);
          }}
        >
          <img src="/brand/prism-mark.svg" alt="" width="34" height="31" />
          Prism
        </a>
        <nav aria-label="Main navigation">
          {destinations.map((item) => (
            <button
              key={item.id}
              aria-current={page === item.id ? "page" : undefined}
              onClick={() => {
                setPage(item.id);
                if (item.id === "workspace") setForm(null);
              }}
            >
              <item.icon size={17} />
              {item.name}
            </button>
          ))}
        </nav>
        <div className="toolbar-tools">
          <span
            className="toolbar-status"
            title={online ? "Local server connected" : "Waiting for local server"}
          >
            <i className={online ? "online" : ""} />
            {online ? "Local server" : "Connecting"}
          </span>
          <button
            className="icon-button"
            aria-label="Help"
            title="Help"
            aria-current={page === "guide" ? "page" : undefined}
            onClick={() => setPage("guide")}
          >
            <CircleHelp size={19} />
          </button>
          <a
            className="icon-button source-link"
            href="https://github.com/mertkanibir/visual-regression-inspector"
            target="_blank"
            rel="noreferrer"
            title="View source on GitHub"
            aria-label="View source on GitHub"
          >
            <Code2 size={20} />
          </a>
          <button
            className="primary-button"
            aria-label="New comparison"
            onClick={() => showForm()}
            disabled={page === "workspace" && !!form}
          >
            <Plus size={17} /> New comparison
          </button>
        </div>
      </header>
      <main
        className={page === "workspace" && !form ? "main-content" : "main-content page-content"}
        id="main-content"
        tabIndex={-1}
        key={page}
      >
        {error || connectionError ? (
          <div className="error-banner" role="alert">
            <CircleAlert size={17} />
            <span>{error || connectionError}</span>
            <button
              className="icon-button"
              onClick={() => {
                setError("");
                setConnectionError("");
              }}
              aria-label="Dismiss error"
            >
              <X size={16} />
            </button>
          </div>
        ) : null}
        {toast ? (
          <div className="toast" role="status">
            <CheckCircle2 size={17} />
            {toast}
            <button
              className="icon-button"
              onClick={() => setToast("")}
              aria-label="Dismiss notification"
            >
              <X size={16} />
            </button>
          </div>
        ) : null}
        {page === "workspace" && form ? (
          <RunForm
            key={form.baseline?.id ?? form.original?.id}
            baselines={baselines}
            initialBaseline={form.baseline}
            original={form.original}
            onCreated={created}
            onClose={() => setForm(null)}
          />
        ) : null}
        {page === "workspace" && !form ? (
          <>
            {selected.status === "complete" ? (
              <ComparisonViewer
                key={selected.id}
                job={selected}
                pending={pending}
                onReview={review}
                onEdit={() => showForm({ original: selected })}
              />
            ) : selected.status === "error" ? (
              <section className="empty-panel">
                <CircleAlert size={30} />
                <h1>Comparison failed</h1>
                <p>{selected.error}</p>
                <button
                  className="secondary-button"
                  onClick={() => showForm({ original: selected })}
                >
                  Check settings <ArrowRight size={16} />
                </button>
              </section>
            ) : (
              <section className={`progress-panel ${selected.status}`} role="status">
                <div className="progress-indicator">
                  {selected.status === "queued" ? <Clock3 size={34} /> : <ScanLine size={34} />}
                </div>
                <h1>
                  {selected.status === "queued"
                    ? "Comparison queued"
                    : selected.mode === "upload"
                      ? "Comparing PNGs"
                      : "Capturing web pages"}
                </h1>
                <p>
                  {selected.status === "queued"
                    ? "Waiting for an available worker."
                    : selected.mode === "upload"
                      ? "Decoding images and comparing pixels."
                      : "Waiting for fonts and images in Chromium before comparing pixels."}
                </p>
                <code>
                  {selected.name} · {selected.viewport.width} × {selected.viewport.height} ·{" "}
                  {selected.id.slice(0, 8)}
                </code>
              </section>
            )}
            {jobs.length > 0 && (
              <section className="recent-section">
                <div className="section-header">
                  <h2>Recent runs</h2>
                  <button
                    className="text-button"
                    onClick={() => {
                      setFilter("all");
                      setSearch("");
                      setPage("history");
                    }}
                  >
                    All runs <ArrowRight size={15} />
                  </button>
                </div>
                <JobTable jobs={jobs.slice(0, 4)} selectedId={selectedId} onSelect={openJob} />
              </section>
            )}
          </>
        ) : null}
        {page !== "workspace" && (
          <div className="page-heading">
            <div>
              <h1>
                {page === "history"
                  ? "Run history"
                  : page === "baselines"
                    ? "Saved baselines"
                    : "Using Prism"}
              </h1>
              <p>
                {page === "history"
                  ? `${jobs.length} runs  ·  ${changed.length} changed  ·  ${completed.length - changed.length} passed  ·  ${busy.length} pending`
                  : page === "baselines"
                    ? "Choose a reference to compare with your next capture."
                    : "Capture, compare and review screenshots on your machine."}
              </p>
            </div>
            <button className="secondary-button" onClick={() => openJob(sample)}>
              <FlaskConical size={16} /> Open demo
            </button>
          </div>
        )}
        {page === "history" ? (
          <section className="history-panel" aria-label="History">
            <div className="section-header">
              <label className="search-field">
                <Search size={16} />
                <input
                  type="search"
                  placeholder="Search names, URLs and IDs"
                  aria-label="Search runs"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                />
              </label>
              <div className="history-filters">
                {[
                  ["all", "All runs"],
                  ["changed", "Changed"],
                  ["passed", "Passed"],
                  ["errors", "Errors"],
                ].map(([value, label]) => (
                  <button
                    key={value}
                    aria-pressed={filter === value}
                    onClick={() => setFilter(value)}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
            {history.length ? (
              <JobTable jobs={history} selectedId={selectedId} onSelect={openJob} />
            ) : (
              <div className="empty-panel">
                <History size={30} />
                <h2>{jobs.length ? "No matching runs" : "No runs yet"}</h2>
                {jobs.length ? (
                  <button
                    className="secondary-button"
                    onClick={() => {
                      setSearch("");
                      setFilter("all");
                    }}
                  >
                    Clear filters
                  </button>
                ) : (
                  <p>Run the demo or compare two pages to start your history.</p>
                )}
              </div>
            )}
          </section>
        ) : null}
        {page === "baselines" ? (
          <div className="baseline-list">
            {baselines.length ? (
              baselines.map((baseline) => (
                <article className="baseline-row" key={baseline.id}>
                  <a
                    className="baseline-image"
                    href={artifact(baseline.id, "baseline")}
                    target="_blank"
                    rel="noreferrer"
                  >
                    <img
                      src={artifact(baseline.id, "baseline")}
                      alt={`Accepted image for ${baseline.name}`}
                    />
                  </a>
                  <div className="baseline-details">
                    <h2>{baseline.name}</h2>
                    <p title={baseline.sourceUrl}>{baseline.sourceUrl}</p>
                    <div>
                      <code>
                        {baseline.viewport.width} × {baseline.viewport.height}
                      </code>
                      <span>{new Date(baseline.createdAt).toLocaleString()}</span>
                    </div>
                    <p className="baseline-id">Reference {baseline.id.slice(0, 8)}</p>
                    <button className="secondary-button" onClick={() => showForm({ baseline })}>
                      Use this baseline
                      <ArrowRight size={14} />
                    </button>
                  </div>
                </article>
              ))
            ) : (
              <section className="empty-panel">
                <Bookmark size={30} />
                <h2>No saved baselines</h2>
                <p>
                  Accept a completed candidate to save a fixed reference for future comparisons.
                </p>
                <button className="secondary-button" onClick={() => openJob(sample)}>
                  Try the demo
                </button>
              </section>
            )}
          </div>
        ) : null}
        {page === "guide" ? (
          <div className="guide-panel">
            <section>
              <h2>Review an image</h2>
              <p>
                Drag the divider to reveal each image, or focus it and use the arrow keys. Home and
                End show a single side. Select a bar in the change chart to move the divider to that
                slice. Use the arrow keys and Enter to do this from the keyboard. Expand the canvas
                for a closer look. In a zoomed split view, drag either image to pan both together.
              </p>
              <h2>Capture environment</h2>
              <p>
                HTTP(S) pages open in isolated Chromium contexts. Captures use device scale 1, light
                mode, locale en-US, and time zone UTC. Fonts and images receive bounded readiness
                waits. Animations and transitions are disabled. Screenshots cover the selected
                viewport.
              </p>
              <h2>Comparison thresholds</h2>
              <p>
                Pixelmatch uses a fixed 0.1 perceptual sensitivity and ignores detected antialiasing
                edges. Allowed change is the percentage of changed pixels permitted before a run
                fails. The decision uses the unrounded percentage.
              </p>
              <h2>Baselines</h2>
              <p>
                Accept candidate saves an immutable PNG reference. The original report stays intact.
                Future captures against that reference use its dimensions.
              </p>
            </section>
            <section>
              <h2>Local development</h2>
              <p>
                Prism binds to loopback. URLs can reach local services. Capture trusted pages only.
                Public hosting requires authentication, destination restrictions, network isolation,
                quotas, and private artifact storage.
              </p>
              <h2>Reproducible input</h2>
              <p>
                Dynamic timestamps, random content, slow widgets, and platform fonts can change
                screenshots. Use deterministic fixtures and identical capture environments.
              </p>
              <pre>
                npm ci{"\n"}npx playwright install chromium{"\n"}npm run dev
              </pre>
              <p>
                History and PNGs live in <code>.prism/</code>. Stop the server before backing up or
                deleting this directory.
              </p>
            </section>
          </div>
        ) : null}
        {page !== "workspace" && (
          <footer className="workspace-footer">
            <a
              href="https://github.com/mertkanibir/visual-regression-inspector"
              target="_blank"
              rel="noreferrer"
            >
              Prism on GitHub <ArrowUpRight size={13} />
            </a>
            <span>
              {completed.length} completed {completed.length === 1 ? "comparison" : "comparisons"} ·{" "}
              {baselines.length} saved {baselines.length === 1 ? "baseline" : "baselines"}
            </span>
          </footer>
        )}
      </main>
    </div>
  );
}
function JobTable({
  jobs,
  selectedId,
  onSelect,
}: {
  jobs: Job[];
  selectedId: string;
  onSelect: (job: Job) => void;
}) {
  return (
    <div className="job-table" role="table" aria-label="Comparison runs">
      <div className="job-table-head" role="row">
        <span role="columnheader">COMPARISON</span>
        <span role="columnheader">VIEWPORT</span>
        <span role="columnheader">PIXEL CHANGE</span>
        <span role="columnheader">STATUS</span>
        <span role="columnheader">CREATED</span>
      </div>
      {jobs.map((job) => (
        <div
          className={`job-row ${selectedId === job.id ? "row-selected" : ""}`}
          key={job.id}
          onClick={() => onSelect(job)}
          role="row"
        >
          <span role="cell">
            <button
              className="job-name job-open-button"
              onClick={(event) => {
                event.stopPropagation();
                onSelect(job);
              }}
            >
              <span className="job-mini-icon" aria-hidden="true">
                {job.result ? (
                  <img src={artifact(job.id, "candidate")} alt="" loading="lazy" />
                ) : job.mode === "upload" ? (
                  <Layers3 size={17} />
                ) : (
                  <Monitor size={17} />
                )}
              </span>
              <span>
                <strong>{job.name}</strong>
                <small>
                  {job.mode === "upload"
                    ? "PNG comparison"
                    : (() => {
                        try {
                          return new URL(job.candidateUrl!).hostname;
                        } catch {
                          return job.candidateUrl;
                        }
                      })()}
                </small>
              </span>
            </button>
          </span>
          <span role="cell">
            <span className="mobile-cell-label">Viewport</span>
            {job.viewport.width} × {job.viewport.height}
          </span>
          <span role="cell" className={job.result && !job.result.passed ? "red-text" : ""}>
            <span className="mobile-cell-label">Pixel change</span>
            {job.result ? `${job.result.changedPercent.toFixed(3)}%` : "—"}
          </span>
          <span role="cell">
            <span className="mobile-cell-label">Status</span>
            <span
              className={`status-pill ${job.status === "complete" ? (job.result?.passed ? "pass" : "changed") : job.status === "error" ? "changed" : "pending"}`}
            >
              <i />
              {job.status === "complete"
                ? job.result?.passed
                  ? "Passed"
                  : "Changed"
                : job.status === "error"
                  ? "Error"
                  : job.status === "running"
                    ? "Running"
                    : "Queued"}
            </span>
          </span>
          <span role="cell" className="row-time">
            <span>
              <span className="mobile-cell-label">Created</span>
              {new Date(job.createdAt).toLocaleString([], {
                month: "short",
                day: "numeric",
                hour: "2-digit",
                minute: "2-digit",
              })}
            </span>
            <ChevronRight size={15} />
          </span>
        </div>
      ))}
    </div>
  );
}
