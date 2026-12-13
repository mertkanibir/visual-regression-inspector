import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { ArrowLeft, ArrowRight, ArrowUpRight, Menu, MapPin } from "lucide-react";

const icon = (component, size) =>
  renderToStaticMarkup(createElement(component, { size, strokeWidth: 1.65, "aria-hidden": true }));

// A deterministic, self-contained fixture. Only the stylesheet varies between captures.
export function alpinePage(variant) {
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <title>Altura — The Dolomites · Prism fixture</title>
  <style>
    @font-face {font-family:Manrope; src:url('/fonts/manrope-latin-600-normal.woff2'); font-weight:600}
    @font-face {font-family:Manrope; src:url('/fonts/manrope-latin-800-normal.woff2'); font-weight:800}
    @font-face {font-family:Instrument; src:url('/fonts/instrument-serif-latin-400-normal.woff2')}
    @font-face {font-family:Instrument; src:url('/fonts/instrument-serif-latin-400-italic.woff2'); font-style:italic}
    * {box-sizing:border-box}
    body {
      margin:0; background:#111f2c; color:white; font:600 16px/1.3 Manrope,sans-serif;
      height:100svh; isolation:isolate; position:relative;
      padding:5.5vh 5.5vw 6vh;
      display:grid; grid-template-rows:auto 1fr auto;
    }
    img, body::before, body::after {position:absolute; inset:0; height:100%; width:100%; z-index:-1}
    img {object-fit:cover; object-position:60% 50%; z-index:-3}
    body::before {
      content:""; z-index:-2;
      background:linear-gradient(to bottom, rgb(15 20 37 / .33), transparent 35%, transparent 56%, rgb(11 22 29 / .35));
    }
    body::after {
      content:"";
      background:linear-gradient(60deg, rgb(4 19 27 / .65), transparent 62%);
    }
    .baseline img {filter:grayscale(.85) contrast(1.09)}
    .baseline::before {
      background:linear-gradient(to bottom, rgb(15 40 73 / .43), rgb(53 99 144 / .32) 35%, rgb(4 28 47 / .39) 86%);
    }
    header, nav, .brand, .location, .action, .pager, .pages {display:flex; align-items:center}
    header {justify-content:space-between}
    .brand {font-weight:800; font-size:clamp(24px,2.2vw,46px); letter-spacing:-.055em; gap:10px}
    nav {gap:2.6vw; font-size:clamp(14px,1.2vw,24px)}
    nav span, .pager > span, .action {display:inline-grid; place-items:center; border:1px solid #fffb; border-radius:50%; height:3.5vw; width:3.5vw; min-height:40px; min-width:40px}
    main {align-self:end; padding-bottom:7.8vh}
    .location {gap:.65em; font-size:clamp(11px,1vw,20px); text-transform:uppercase; letter-spacing:.22em}
    h1 {margin:2.5vh 0 4.2vh; font:400 min(9.1vw,15vh)/.98 Instrument,serif; letter-spacing:-.032em}
    em {font-style:italic}
    .action {
      display:inline-flex; width:auto; height:auto; gap:2.1vw; padding:.98em 1.7em; font-size:clamp(14px,1.2vw,23px);
      border-radius:100px; background:white; color:#152b37;
    }
    .candidate .action {background:#feac64; border-color:transparent; border-radius:6px}
    .candidate .location {letter-spacing:.14em}
    .candidate h1 {margin-top:2vh; font-size:min(9.6vw,15.5vh)}
    .candidate nav span {background:white; border-color:white; color:#22374a}
    .pager {gap:12px; font-size:clamp(12px,1.1vw,22px)}
    .pages {gap:16px; margin-right:auto}
    .pages b {width:10vw; height:2px; background:linear-gradient(to right,white 25%,#fff5 25%)}
    .candidate .pager > span {border-radius:8px}
    @media (max-width:680px) {
      nav {font-size:0; gap:0}
      main {padding-bottom:10vh}
      h1, .candidate h1 {font-size:min(18vw,14vh)}
      .action {gap:18px}
      .pages b {width:18vw}
    }
    @media (max-height:430px) {
      .brand {font-size:20px}
      main {padding-bottom:4vh}
      .location, .pages, .action {font-size:10px}
      .pager > span, nav span, .action {min-height:30px; min-width:30px}
      .action {padding:.6em 1.1em}
    }
  </style>
</head>
<body class="${variant}">
  <img src="/fixtures/dolomites.webp" alt="Limestone peaks and a mountain refuge at sunset">
  <header>
    <div class="brand">
      <svg width="40" height="34" viewBox="0 0 40 34" fill="white" aria-hidden="true">
        <path d="M0 30 15 4l4 7L8 30zm12 0L26 6l14 24h-8l-6-10-6 10z"/>
      </svg>
      Altura
    </div>
    <nav><div>Destinations</div><div>Journal</div><div>About</div><span>${icon(Menu, 21)}</span></nav>
  </header>
  <main>
    <div class="location">${icon(MapPin, 17)} Northern Italy</div>
    <h1><em>The</em> Dolomites</h1>
    <div class="action">Explore the route ${icon(ArrowUpRight, 20)}</div>
  </main>
  <div class="pager">
    <div class="pages">01 <b></b> 04</div>
    <span>${icon(ArrowLeft, 20)}</span><span>${icon(ArrowRight, 20)}</span>
  </div>
</body>
</html>`;
}
