# Prism design notes

Prism gives most of the viewport to the captures. The title identifies the run, the toolbar changes how the pictures are drawn, and the inspector explains the result. The **Demo** badge distinguishes the bundled Altura report from a run stored on disk.

## Identity and materials

The [Prism mark](../public/brand/prism-mark.svg) is a triangular prism with three violet faces and a white aperture. The same SVG serves as the favicon. The white wordmark area and light dotted canvas keep the boundary of a capture visible against both dark and light pages.

| Role | Color | Use |
| --- | --- | --- |
| Ink | `#1D2030` | Titles and measurements |
| Slate | `#62697C` | Input descriptions and secondary labels |
| Canvas | `#F4F5F9` | Neutral ground around the images |
| Violet | `#623BEA` | Selected tools, chart, baseline A and primary action |
| Teal | `#01878B` | Candidate B |
| Rose | `#BB334A` | Changes above tolerance |
| Green | `#077452` | Changes within tolerance |

[Manrope](../public/fonts/Manrope-OFL.txt) carries the interface. [Instrument Serif](../public/fonts/Instrument-Serif-OFL.txt) gives the sample travel page a separate editorial voice. The fonts use the SIL Open Font License and load locally.

## Working with a report

1. **Swipe** starts at the middle of a pair of aligned images. Drag across the image or focus the divider and press the arrow keys. Home and End reveal a complete side. Reset returns the divider to the center.
2. **Side by side** uses two matching panes. Choose a fixed zoom and drag either image to inspect the same coordinates in both. **Difference** uses pink for measured changes and yellow for ignored antialiasing. **Overlay** has an independent opacity control.
3. The chart groups the exact changed pixels by their horizontal position. Hover to see the matching strip, then click to inspect it in Swipe. From the keyboard, focus the chart, use the arrows to select a strip and press Enter. Reports saved before this chart was added still work.
4. **Tolerance preview** calculates a hypothetical outcome against the unrounded measurement. The saved verdict and threshold remain fixed. **Settings** starts a new comparison using the current inputs. Uploaded images must be chosen again.
5. Source thumbnails open the original PNGs. **Accept candidate** saves a separate baseline. The bundled sample offers **Run comparison** so acceptance always refers to a local job.

The image toolbar uses a roving tab stop and supports arrow keys, Home and End. Escape exits the expanded canvas. On narrow screens, the inspector moves below the canvas and split captures stack. The mobile run log shows labels alongside each measurement. The interface respects reduced motion.

## Altura fixture

The fictional travel page in [server/alpine.mjs](../server/alpine.mjs) uses one [locally bundled landscape](../public/fixtures/dolomites.webp). Both captures use identical markup. The candidate changes the image treatment, headline sizing, spacing in the location label and controls. Every label and icon belongs to the HTML fixture.

The image was generated with the built-in OpenAI image tool, then encoded as WebP at quality 91. It illustrates the fictional site and should not be used as a geographical reference.

<details>
<summary>Original image prompt</summary>

> Use case: photorealistic-natural. A full-bleed wide 16:10 landscape photograph to be the only background of an editorial alpine travel site's hero. Pure photograph only, no typography or graphic design. View across the Italian Dolomites in the final gold and coral light of sunset. Enormous, sculptural, jagged sheer pale limestone towers of Tre Cime, their sun-struck orange and peach faces extremely detailed and concentrated in the right half, at about 68% across and 22% down. Thin veils of silver mist crossing and separating the mountains, soft mauve clouds against a lavender blue sky. A lush deep emerald alpine meadow and dark pine ridge curves down from lower right to lower left, with a pale snaking trail leading to a very small red-roofed isolated mountain refuge on the right-hand ridge at about 75% across and 75% down. Cinematic sense of enormous scale. The lower left is shadowed, naturally dark and quiet, with hazy blue-grey overlapping distant ridges, leaving calm room for a white title to be added later. Delicate grain, rich luminous atmospheric contrast, editorial-quality medium format natural landscape photography, convincing physical texture and weather. No humans, no letters, no text, no watermark, no UI, no borders, no collage, no illustration or rendering.

</details>

The original project-settings pair remains available under `/demo/baseline` and `/demo/candidate` for existing workspaces.

## Reproduce the evidence

Install dependencies and Chromium as described in the [README](../README.md). The sample script captures the two Altura pages and writes [the measurement file](demo-report.json), [baseline](demo-baseline.png), [candidate](demo-candidate.png) and [difference](demo-diff.png). Vite bundles those files on build. The sample builder and tests start servers with temporary data directories. Running Prism normally still uses `.prism/`.

```sh
npm run sample
npm run build
PRISM_UPDATE_DOCS=1 PRISM_RECORD_VIDEO=1 npm run test:browser
```

The browser story saves the [workspace](screenshot.png), [difference](difference-view.png), [mobile report](mobile.png), [settings](capture-settings.png), [baselines](saved-baselines.png) and [history](run-history.png). The [motion walkthrough](motion-demo.webm) records the bundled sample separately from simulated failure checks. The [earlier workspace](before-workspace.png) remains available for historical context.

A normal local `npm run test:browser` writes images under `playwright-report/` and leaves the tracked evidence alone. Screenshot measurements and elapsed time can vary across browser builds and operating systems.
