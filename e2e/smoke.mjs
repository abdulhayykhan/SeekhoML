/**
 * Browser smoke test, audit fix pass group 6.
 *
 * Drives a real headless Chromium over the DevTools protocol with
 * no extra dependency: Playwright is not installed in this
 * environment and adding it would be a large dev dependency, so
 * this script uses the Chromium binary that is already present.
 * Set CHROME_PATH to point at a Chromium or Chrome binary if it is
 * not at a known install path.
 *
 * Run against a local production build:
 *   npm run build
 *   node e2e/smoke.mjs
 * The script starts `next start` on port 3100 itself unless
 * BASE_URL is set to an already running server.
 *
 * Checks, at 320x568, 390x844, 768x1024, 1280x720, and 1366x768:
 * home and About have no horizontal scroll. All 9 labs at 320 and
 * 390 widths have no horizontal scroll and a chart area with a
 * sane aspect ratio. Every lab Dekho step at the desktop, laptop,
 * tablet, and phone sizes keeps the step navigation bar inside
 * the viewport. One Samjho step loads the lazy KaTeX formula.
 */

import { spawn } from "node:child_process";
import { existsSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const BASE_URL = process.env.BASE_URL ?? "http://127.0.0.1:3100";
const DEBUG_PORT = 9223;

const VIEWPORTS = [
  { name: "phone-320", width: 320, height: 568 },
  { name: "phone-390", width: 390, height: 844 },
  { name: "tablet-768", width: 768, height: 1024 },
  { name: "laptop-1280", width: 1280, height: 720 },
  { name: "desktop-1366", width: 1366, height: 768 },
];

const LABS = [
  "/models/linear",
  "/models/logistic",
  "/models/decision-tree",
  "/models/knn",
  "/models/kmeans",
  "/foundations/train-test-split",
  "/foundations/overfitting-underfitting",
  "/foundations/bias-variance",
  "/foundations/loss-curve",
];

function findChrome() {
  const candidates = [
    process.env.CHROME_PATH,
    "/usr/bin/google-chrome",
    "/usr/bin/chromium",
    "/usr/bin/chromium-browser",
    "/opt/google/chrome/chrome",
  ].filter(Boolean);
  for (const candidate of candidates) {
    if (existsSync(candidate)) return candidate;
  }
  throw new Error("No Chromium binary found, set CHROME_PATH");
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function waitForServer(url, timeoutMs = 60000) {
  const start = Date.now();
  for (;;) {
    try {
      const response = await fetch(url);
      if (response.ok) return;
    } catch {
      // Server not up yet.
    }
    if (Date.now() - start > timeoutMs) {
      throw new Error(`Server at ${url} did not start in ${timeoutMs}ms`);
    }
    await sleep(500);
  }
}

class Cdp {
  constructor(ws) {
    this.ws = ws;
    this.nextId = 1;
    this.pending = new Map();
    ws.addEventListener("message", (event) => {
      const message = JSON.parse(event.data);
      if (message.id && this.pending.has(message.id)) {
        const { resolve, reject } = this.pending.get(message.id);
        this.pending.delete(message.id);
        if (message.error) reject(new Error(JSON.stringify(message.error)));
        else resolve(message.result);
      }
    });
  }

  send(method, params = {}) {
    const id = this.nextId++;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }

  async evaluate(expression) {
    const result = await this.send("Runtime.evaluate", {
      expression,
      returnByValue: true,
      awaitPromise: true,
    });
    if (result.exceptionDetails) {
      throw new Error(
        `Evaluate failed: ${JSON.stringify(result.exceptionDetails).slice(0, 400)}`,
      );
    }
    return result.result.value;
  }
}

async function connectCdp() {
  const start = Date.now();
  for (;;) {
    try {
      const response = await fetch(
        `http://127.0.0.1:${DEBUG_PORT}/json/list`,
      );
      const targets = await response.json();
      const page = targets.find((target) => target.type === "page");
      if (page?.webSocketDebuggerUrl) {
        const ws = new WebSocket(page.webSocketDebuggerUrl);
        await new Promise((resolve, reject) => {
          ws.addEventListener("open", resolve, { once: true });
          ws.addEventListener("error", reject, { once: true });
        });
        return new Cdp(ws);
      }
    } catch {
      // Browser not up yet.
    }
    if (Date.now() - start > 30000) throw new Error("Chromium did not start");
    await sleep(300);
  }
}

const MEASURE = `(() => {
  const doc = document.documentElement;
  const chart =
    document.querySelector(".lab-chart-fit") ??
    document.querySelector('[data-testid="scatter-plot-frame"]') ??
    document.querySelector("main svg") ??
    document.querySelector("main canvas");
  const chartRect = chart ? chart.getBoundingClientRect() : null;
  const stepBar = document.querySelector('[data-testid="lab-step-bar"]');
  const stepRect = stepBar ? stepBar.getBoundingClientRect() : null;
  return {
    innerWidth: window.innerWidth,
    innerHeight: window.innerHeight,
    scrollWidth: Math.max(doc.scrollWidth, document.body?.scrollWidth ?? 0),
    heading: document.querySelector("h1")?.textContent?.trim() ?? null,
    chart: chartRect
      ? { width: chartRect.width, height: chartRect.height }
      : null,
    stepBar: stepRect
      ? { top: stepRect.top, bottom: stepRect.bottom }
      : null,
    katex: Boolean(document.querySelector('[data-testid="formula-katex"]')),
  };
})()`;

async function visit(cdp, viewport, path, { waitForStepBar = false } = {}) {
  await cdp.send("Emulation.setDeviceMetricsOverride", {
    width: viewport.width,
    height: viewport.height,
    deviceScaleFactor: 1,
    mobile: viewport.width < 600,
  });
  await cdp.send("Page.navigate", { url: `${BASE_URL}${path}` });
  const start = Date.now();
  for (;;) {
    const ready = await cdp.evaluate(
      `document.readyState === "complete" && Boolean(document.querySelector("h1"))`,
    );
    const stepReady = waitForStepBar
      ? await cdp.evaluate(
          `Boolean(document.querySelector('[data-testid="lab-step-bar"]'))`,
        )
      : true;
    if (ready && stepReady) break;
    if (Date.now() - start > 20000) {
      throw new Error(`Timed out loading ${path} at ${viewport.name}`);
    }
    await sleep(250);
  }
  await sleep(400);
  return cdp.evaluate(MEASURE);
}

async function main() {
  let server = null;
  if (!process.env.BASE_URL) {
    const nextBin = join(
      process.cwd(),
      "node_modules",
      "next",
      "dist",
      "bin",
      "next",
    );
    server = spawn(process.execPath, [nextBin, "start", "-p", "3100"], {
      stdio: "ignore",
      detached: true,
    });
  }
  const profile = mkdtempSync(join(tmpdir(), "seekhoml-smoke-"));
  const chrome = spawn(
    findChrome(),
    [
      "--headless=new",
      "--no-sandbox",
      "--disable-gpu",
      `--remote-debugging-port=${DEBUG_PORT}`,
      `--user-data-dir=${profile}`,
      "about:blank",
    ],
    { stdio: "ignore" },
  );

  const failures = [];
  const results = [];
  function check(label, ok, detail) {
    results.push({ label, ok, detail });
    if (!ok) failures.push(`${label}: ${detail}`);
  }

  try {
    await waitForServer(BASE_URL);
    const cdp = await connectCdp();
    await cdp.send("Page.enable");
    await cdp.send("Runtime.enable");

    for (const viewport of VIEWPORTS) {
      for (const path of ["/", "/about"]) {
        const m = await visit(cdp, viewport, path);
        check(
          `${viewport.name} ${path} no horizontal scroll`,
          m.scrollWidth <= m.innerWidth + 1,
          `scrollWidth ${m.scrollWidth} innerWidth ${m.innerWidth}`,
        );
      }
    }

    for (const viewport of VIEWPORTS.slice(0, 2)) {
      for (const path of LABS) {
        const m = await visit(cdp, viewport, path, { waitForStepBar: true });
        check(
          `${viewport.name} ${path} no horizontal scroll`,
          m.scrollWidth <= m.innerWidth + 1,
          `scrollWidth ${m.scrollWidth} innerWidth ${m.innerWidth}`,
        );
        const ratio = m.chart ? m.chart.width / m.chart.height : 0;
        check(
          `${viewport.name} ${path} chart aspect`,
          Boolean(m.chart) && m.chart.width > 0 && ratio > 0.4 && ratio < 4,
          m.chart
            ? `chart ${Math.round(m.chart.width)}x${Math.round(m.chart.height)} ratio ${ratio.toFixed(2)}`
            : "no chart element found",
        );
      }
    }

    for (const viewport of VIEWPORTS.slice(1)) {
      for (const path of LABS) {
        const m = await visit(cdp, viewport, path, { waitForStepBar: true });
        check(
          `${viewport.name} ${path} step bar in viewport`,
          Boolean(m.stepBar) && m.stepBar.bottom <= m.innerHeight + 1,
          m.stepBar
            ? `step bar bottom ${Math.round(m.stepBar.bottom)} innerHeight ${m.innerHeight}`
            : "no step bar found",
        );
        check(
          `${viewport.name} ${path} no horizontal scroll`,
          m.scrollWidth <= m.innerWidth + 1,
          `scrollWidth ${m.scrollWidth} innerWidth ${m.innerWidth}`,
        );
      }
    }

    const samjho = await visit(
      cdp,
      VIEWPORTS[1],
      "/models/linear?step=samjho",
      { waitForStepBar: true },
    );
    let katex = samjho.katex;
    for (let attempt = 0; attempt < 20 && !katex; attempt++) {
      await sleep(300);
      katex = await cdp.evaluate(
        `Boolean(document.querySelector('[data-testid="formula-katex"]'))`,
      );
    }
    check(
      "phone-390 linear Samjho lazy KaTeX renders",
      katex,
      katex ? "formula-katex present" : "formula-katex never appeared",
    );
  } finally {
    chrome.kill("SIGKILL");
    if (server?.pid) {
      try {
        process.kill(-server.pid, "SIGKILL");
      } catch {
        server.kill("SIGKILL");
      }
    }
    rmSync(profile, { recursive: true, force: true });
  }

  for (const result of results) {
    console.log(`${result.ok ? "PASS" : "FAIL"} ${result.label} (${result.detail})`);
  }
  console.log(
    `\n${results.length - failures.length}/${results.length} browser checks passed`,
  );
  if (failures.length > 0) {
    console.error(`Failures:\n${failures.join("\n")}`);
    process.exit(1);
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
