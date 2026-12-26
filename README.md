<p align="center"><img src="public/brand/prism-mark.svg" width="48" height="48" alt="" /></p>
<h1 align="center">Prism</h1>

<p align="center">Compare two pages or PNGs, locate the pixels that changed and decide whether to accept a new baseline.</p>

<p align="center">
  <a href="#run-locally">Run locally</a> &nbsp; · &nbsp; <a href="#15-second-demo">15-second demo</a> &nbsp; · &nbsp; <a href="docs/motion-demo.webm">Walkthrough</a> &nbsp; · &nbsp; <a href="#how-a-result-is-calculated">How Prism measures change</a> &nbsp; · &nbsp; <a href="#review-workspace">Review tools</a>
</p>

## 15-second demo

Slide between the original page and the candidate, then isolate changed pixels in the difference view.

https://github.com/user-attachments/assets/c014abdd-5f4a-4a9b-a819-f924408abbc0

<p align="center">
  <a href="docs/preview.png"><img src="docs/preview.png" width="960" alt="Altura homepage before and after a color change in the desktop swipe viewer, with the measured pixel difference on mobile" /></a>
</p>

**322,414 pixels changed** in this 1280 × 800 sample. Drag the divider in [Swipe](docs/screenshot.png) to compare the two color treatments. Switch to [Difference](docs/difference-view.png) to spot smaller edits to the navigation and button shapes.

<details>
<summary>Compare the two captures side by side, inspect the difference map and see the mobile viewer</summary>

<p align="center">
  <a href="docs/side-by-side.png"><img src="docs/side-by-side.png" width="960" alt="Baseline and candidate at the same scale with the measured change histogram" /></a>
</p>

<p align="center">
  <a href="docs/difference-view.png"><img src="docs/difference-view.png" width="960" alt="Changed pixels highlighted across the Altura homepage" /></a>
</p>

<p align="center">
  <a href="docs/mobile.png"><img src="docs/mobile.png" width="390" alt="Swipe controls and inspector on mobile" /></a>
</p>

</details>

## Try the sample

Prism opens with two Chromium captures of **Altura**, a fictional alpine travel site. You can explore the bundled report without adding anything to your history or saved baselines.

- Select a bar in the change chart to position the divider over that part of the page.
- Switch to **Difference** for the measured pixel map, or **Overlay** to fade between captures.
- Use **Tolerance preview** to see what would pass at a different threshold. The recorded result stays fixed.
- Choose **Run comparison** to capture Altura again on your machine, or **New comparison** to compare your own URLs or PNGs.

## Run locally

Requires **Node.js 24+** and a Chromium browser installed through Playwright.

```bash
npm ci
npx playwright install chromium
npm run dev
```

Open **http://127.0.0.1:5174**. Vite proxies `/api` and `/demo` to the Node server at **http://127.0.0.1:4174**. If your workspace already contains runs, choose **Run history → Open demo** to return to the sample.

To serve a production build from one Node process, run these commands.

```bash
npm run build
npm start
```

Open **http://127.0.0.1:4174**. This build still runs locally and has no public-hosting authentication.

On Linux, install browser system dependencies with `npx playwright install --with-deps chromium`.

## What works

- **Real URL capture** renders HTTP(S) pages in isolated Chromium contexts, at a chosen desktop, mobile, or custom viewport.
- **PNG comparison** lets you drop two equally sized PNGs onto the form or choose them from disk.
- **Measured reports** show the changed pixel count, total pixels, changed percentage, spatial distribution, allowed-change tolerance and observed capture or comparison duration.
- **Four review views** include swipe, side by side, pixel difference and adjustable overlay. Expand the canvas, fit to the available space or zoom from 10% to 800%. At a fixed zoom, pan either side of a split comparison to move both images together.
- **Searchable history** lets you filter runs by outcome or search names, URLs and IDs. Completed, failed, queued and running comparisons survive local server restarts in a versioned JSON store. Interrupted work becomes an actionable error.
- **Immutable baselines** preserve the accepted candidate and original report. Future URL captures automatically use its dimensions.
- **Bounded jobs** use two workers, a combined limit of 20 running/queued/admitted jobs and a 45-second capture deadline. Concurrent acceptance requests resolve to one baseline.
- **Artifact export** lets you download the diff PNG or open either source image.
- **Responsive layouts** include keyboard-operable controls, labelled inputs, live progress and error states, and a reduced-motion mode.

## Architecture

```mermaid
flowchart LR
  UI[React + TypeScript workbench] -->|POST /api/jobs| API[Express + Zod validation]
  API --> Queue[Bounded in-process queue\n2 workers / 20 slots]
  Queue --> Browser[Playwright Chromium\nisolated contexts]
  Upload[PNG upload] --> API
  Browser --> PNG[Baseline + candidate PNG]
  Queue -->|uploaded files| PNG
  PNG --> Diff[Pixelmatch comparison]
  Diff --> Files[Per-job PNG artifacts]
  Diff --> State[Atomic versioned JSON history]
  State -->|GET /api/jobs| UI
  Files -->|Immutable artifact URLs| UI
  UI -->|Accept candidate| Baseline[New immutable baseline]
  Baseline --> Files
```

The backend uses Node ESM and the frontend uses TypeScript. React handles the review experience, Vite builds the frontend, and Express serves both the API and built assets. Playwright and image comparison stay on the server. The workbench uses locally bundled [Manrope](public/fonts/Manrope-OFL.txt), and the sample uses [Instrument Serif](public/fonts/Instrument-Serif-OFL.txt) for its headline. Both fonts use the SIL Open Font License. The [sample artwork](public/fixtures/dolomites.webp) is a generated alpine landscape bundled with the fixture. No remote image or font host is needed for the demo.

`server/capture.mjs` controls the browser environment. `server/compare.mjs` decodes and compares PNGs. `server/store.mjs` serializes state writes through a temporary file and atomic rename. `server/index.mjs` owns admission, workers, artifact routes, and baseline acceptance. UI components live in `src/`.

## How a result is calculated

Pixelmatch uses a fixed **0.1 perceptual color sensitivity** and ignores detected antialiasing edges. Users control the **allowed-change percentage** separately.

```text
changed percentage = changed pixels / total pixels × 100
pass = changed percentage <= allowed-change percentage
```

The decision uses the unrounded percentage. The UI displays three decimal places. Pink identifies changed pixels in the diff image. Yellow marks ignored antialiasing edges. Viewport captures use device scale 1, so the denominator equals viewport width × height. The chart counts pink pixels in up to 48 vertical slices of the image. Each changed pixel belongs to one slice. Older runs without this distribution remain readable.

For repeatability, Prism fixes locale (`en-US`), time zone (`UTC`), light color scheme, device scale, and reduced-motion preference. It waits for page DOM readiness, fonts, and images, disables CSS animations/transitions, hides the text caret, and waits an additional 500 ms before capture. It captures only the selected viewport.

## Verify it

<p align="center">
  <a href="https://react.dev/"><img src="https://img.shields.io/badge/React-149ECA?style=plastic&logo=react&logoColor=white" alt="React" /></a>
  <a href="https://www.typescriptlang.org/"><img src="https://img.shields.io/badge/TypeScript-3178C6?style=plastic&logo=typescript&logoColor=white" alt="TypeScript" /></a>
  <a href="https://nodejs.org/"><img src="https://img.shields.io/badge/Node.js%2024-339933?style=plastic&logo=nodedotjs&logoColor=white" alt="Node.js 24" /></a>
</p>

<p align="center">
  <a href="https://playwright.dev/"><img src="https://img.shields.io/badge/Playwright-2EAD33?style=plastic&logoColor=white" alt="Playwright" /></a>
  <a href="https://github.com/mapbox/pixelmatch"><img src="https://img.shields.io/badge/Pixelmatch-E8593D?style=plastic&logoColor=white" alt="Pixelmatch" /></a>
  <a href="https://expressjs.com/"><img src="https://img.shields.io/badge/Express-000000?style=plastic&logo=express&logoColor=white" alt="Express" /></a>
</p>

```bash
npm run test
npm run build
npm run test:browser
# or all three:
npm run check
```

The tests capture real pages in Chromium. One test deliberately fails a baseline-save request to check that the error remains visible after a history refresh.

| Check | Evidence |
| --- | --- |
| PNG comparison | Zero changes, known full-image change, tolerance boundaries, dimension mismatch, and invalid PNG/size limits |
| API integration | Real baseline/candidate capture, downloadable diff, zero-diff rerun against an accepted snapshot, persisted history after restart |
| Concurrency | 30 simultaneous submissions produce exactly 20 admissions and 10 queue-limit responses. Eight simultaneous acceptance calls create one baseline. |
| Recovery and validation | Interrupted jobs become errors. A transient rename failure rejects its caller and later queued writes recover in order. The API rejects invalid protocols, credentials, PNGs and cross-site writes. |
| Browser story | Drag the divider, navigate all four views, pan both sides in sync, jump from the chart, preview a threshold, export a diff, accept a baseline, rerun to zero changes, upload matching PNGs and search history |
| Responsive layout | Check the image and opacity controls at 320, 390, 1280 and 1366 px without document overflow or page errors |
| Bundled report | Recompute the result and pixel map from the distributed PNGs and verify the chart counts on non-divisible image widths |

The included 1280 × 800 demo measured **322,414 changed pixels out of 1,024,000 (31.486%)** in the local browser walkthrough. Comparing its candidate to the accepted snapshot measured **0 changed pixels**. These measurements describe the fixture. Results can vary across operating systems. `docs/` contains the actual captured baseline, candidate, difference, desktop workspace, and mobile workspace PNGs.

CI repeats tests, build and the browser story on Node 24 / Ubuntu, then uploads the PNG evidence. Local browser tests write screenshots to `playwright-report/`. The [design notes](docs/DESIGN.md) include commands for rebuilding the sample and documentation assets.

## Review workspace

The report preserves the original comparison inputs. Source rows show the baseline ID for saved references, addresses for URL runs and PNG labels for uploads. Hover over the verdict to see the exact measured percentage and threshold. The configuration form opens separately from the report.

Accepting a candidate saves an immutable reference and leaves the original report unchanged. Connection errors and action errors have separate state, so a healthy history refresh cannot dismiss a failed acceptance.

| Screen | Evidence |
| --- | --- |
| Capture configuration | [URL inputs, PNG mode, viewport and tolerance](docs/capture-settings.png) |
| Comparison report | [Swipe workspace](docs/screenshot.png) |
| Difference map | [Measured changed pixels](docs/difference-view.png) |
| Baseline library | [Accepted immutable reference](docs/saved-baselines.png) |
| Run log | [History with status, time and dimensions](docs/run-history.png) |
| Mobile review | [390 px workspace and labelled run summaries](docs/mobile.png) |

The logo, palette, type and layout decisions are documented in [Design notes](docs/DESIGN.md). [Change history](CHANGELOG.md) records the redesign and reliability updates.

The review interface places the captures on a dotted canvas with their sources and measurements in the inspector. On mobile, the inspector moves below the images and the run log becomes labelled summaries. Running captures use an indeterminate indicator. Interface motion respects `prefers-reduced-motion`.

The original project-settings fixture remains at `/demo/baseline` and `/demo/candidate` for earlier comparisons. The Altura pair lives at `/demo/alpine/baseline` and `/demo/alpine/candidate`.

## Decisions and tradeoffs

**Local first.** No account, cloud storage, or service credentials are needed. URLs may reach your own development servers, which is useful for comparing branches and preview builds.

**Atomic files over a database.** This keeps setup simple and makes history inspectable. Writes are serialized within one process. Run only one Prism server per data directory. Multi-process concurrency and large histories need a database and a shared queue.

**Snapshots over recapturing a reference.** Two URLs can both drift. Accepting a candidate freezes the image so future checks measure against an explicit reference. Old reports remain intact.

**A bounded queue over unbounded browser processes.** Admission is reserved before asynchronous persistence, preventing bursts from exceeding the cap. Each capture job opens a browser and closes it when finished or timed out. Uploaded PNGs use the same queue without a browser.

**Pixels over semantic assertions.** Pixel diffs can find unexpected visual changes, but they cannot determine whether a change is correct. Human review remains part of acceptance.

## Boundaries and limitations

Prism binds to `127.0.0.1` and accepts only local hostnames. Writes require JSON and block non-local browser origins. It is intended for trusted URLs on your own workstation. Browser contexts are isolated from each other, but they are **not a security boundary for untrusted web pages**. A screenshot target can issue network requests from the browser and can reach local/private services. HTTP(S) validation intentionally permits localhost for development.

Do not expose this server directly to the internet. A hosted version needs authentication, authorization, destination restrictions and DNS/redirect checks, network isolation, per-user quotas, and private artifact storage. There is no credential/session injection, login workflow, CI gating integration, selector masking, full-page capture, multi-browser comparison, or shared-user tenancy.

Dynamic timestamps, randomness, slow widgets, operating-system fonts, and third-party content can produce differences. Prism’s readiness waits are bounded and do not guarantee that every application has finished loading. Use deterministic fixtures and the same capture environment. Authenticated applications require an accessible test route or separately generated PNGs.

URL viewports are limited to 320–1920 px wide and 240–1200 px high. PNG uploads are limited to 5 MB each and 3 million decoded pixels. Both images must have identical dimensions. A saved PNG baseline can be used for URL capture only when its dimensions fit the URL viewport limits. Requests are limited to 14 MB. Data stays on disk until you remove it. There is no automatic retention or disk quota.

History and screenshots live in `.prism/` and are excluded from Git. Stop the server before backing up or deleting this directory. Set `PRISM_DATA_DIR` to choose another directory, or `PORT` to change the backend port when serving the built app. The development frontend proxy uses port 4174.

## References

The implementation follows the primary documentation for [Playwright screenshots](https://playwright.dev/docs/screenshots), [Pixelmatch](https://github.com/mapbox/pixelmatch), [React](https://react.dev/), and [Vite](https://vite.dev/guide/).

MIT licensed. Built by Mert Kanıbir.
