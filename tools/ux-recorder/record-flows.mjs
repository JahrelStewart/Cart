import { chromium } from "playwright";
import { mkdir, rename, rm } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { spawn } from "node:child_process";

const recorderDir = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(recorderDir, "../..");
const outputDir = resolve(process.env.UX_VIDEO_DIR ?? join(repoRoot, "Demos/demo-videos"));
const tempRoot = resolve(recorderDir, ".video-temp");

const viewport = { width: 1440, height: 900 };
const actionDelayMs = Number(process.env.UX_ACTION_DELAY_MS ?? 850);
const typeDelayMs = Number(process.env.UX_TYPE_DELAY_MS ?? 40);
const finalPauseMs = Number(process.env.UX_FINAL_PAUSE_MS ?? 2200);

const demoConfigs = {
  commerce: {
    label: "Grocery Commerce Portfolio Demo",
    slug: "grocery-commerce-workflow",
    cwd: repoRoot,
    seed: undefined,
    dev: ["python3", ["-m", "http.server", "4173", "--bind", "127.0.0.1"]],
    env: {},
    ports: [4173],
    url: "http://127.0.0.1:4173/index.html",
    healthUrl: "http://127.0.0.1:4173/index.html",
    record: recordCommerceFlow
  }
};

const requested = process.argv.slice(2);
const demoKeys = requested.length > 0 ? requested : Object.keys(demoConfigs);

await mkdir(outputDir, { recursive: true });
await mkdir(tempRoot, { recursive: true });

for (const key of demoKeys) {
  if (!demoConfigs[key]) {
    throw new Error(`Unknown demo "${key}". Available: ${Object.keys(demoConfigs).join(", ")}`);
  }
  await recordDemo(key, demoConfigs[key]);
}

async function recordDemo(key, config) {
  const tempDir = join(tempRoot, key);
  await rm(tempDir, { recursive: true, force: true });
  await mkdir(tempDir, { recursive: true });
  await freePorts(config.ports, config.cwd, { failOnForeign: true });

  if (config.seed) {
    await runCommand(config.seed[0], config.seed[1], { cwd: config.cwd });
  }

  const server = config.dev ? startServer(config.dev[0], config.dev[1], config.cwd, config.env) : undefined;

  try {
    await waitForUrl(config.healthUrl, 90_000);
    await waitForUrl(config.url, 90_000);

    const browser = await chromium.launch({ headless: true });
    const context = await browser.newContext({
      viewport,
      recordVideo: { dir: tempDir, size: viewport }
    });
    const page = await context.newPage();
    page.setDefaultTimeout(20_000);

    await config.record(page, config.url);
    await pause(finalPauseMs);

    const video = await page.video();
    await context.close();
    await browser.close();

    if (!video) throw new Error("Playwright did not create a video.");
    const destination = join(outputDir, `${config.slug}.webm`);
    await rename(await video.path(), destination);
    console.log(`Saved ${destination}`);
  } finally {
    if (server) stopServer(server);
    await freePorts(config.ports, config.cwd);
  }
}

async function recordCommerceFlow(page, url) {
  await goto(page, url);
  await waitForPageReady(page);
  await pause(1300);

  await humanClick(page, page.locator(".carousel-next"), { delay: 900, targetYRatio: 0.68 });
  await humanClick(page, page.locator(".carousel-next"), { delay: 850, targetYRatio: 0.68 });
  await humanClick(page, page.locator(".carousel-prev"), { delay: 900, targetYRatio: 0.68 });
  await humanClick(page, page.locator(".carousel-prev"), { delay: 900, targetYRatio: 0.68 });

  await clickCurrentCarouselSlide(page, "Fruits and Vegetables");
  await clickProductCard(page, "Pomegranate", "id=5");
  await showProductDetails(page);
  await incrementProductQuantity(page, 2);
  await addCurrentProductToCart(page);

  await clickNavigation(page, page.getByRole("link", { name: "Home" }).first(), {
    delay: 900,
    targetYRatio: 0.18
  });
  await chooseCarouselSlide(page, "Pasta", 5);
  await clickProductCard(page, "Penne Rigate", "id=20");
  await incrementProductQuantity(page, 1);
  await addCurrentProductToCart(page);

  await clickNavigation(page, page.getByRole("link", { name: /^Cart$/ }), {
    delay: 1100,
    targetYRatio: 0.18
  });
  await page.getByText("Shopping Cart").waitFor({ state: "visible" });
  await page.locator('.item[data-key="5"]').waitFor({ state: "visible" });
  await page.locator('.item[data-key="20"]').waitFor({ state: "visible" });
  await pause(1200);

  await adjustCartQuantities(page);
  await deleteCartItem(page, "20", "Penne Rigate");
  await pause(1200);
}

async function openAisle(page, label) {
  await humanHover(page, page.locator(".dropdown"), { delay: 450, targetYRatio: 0.16 });
  await clickNavigation(page, page.locator(".dropdown-content a").filter({ hasText: label }).first(), {
    delay: 1000,
    targetYRatio: 0.2
  });
  await waitForPageReady(page);
}

async function chooseCarouselSlide(page, label, nextClicks) {
  for (let index = 0; index < nextClicks; index += 1) {
    await humanClick(page, page.locator(".carousel-next"), { delay: 620, targetYRatio: 0.68 });
  }
  await clickCurrentCarouselSlide(page, label);
}

async function clickCurrentCarouselSlide(page, label) {
  const slide = page.locator(".list.currentSlide .slide-link").filter({ hasText: label }).first();
  await slide.waitFor({ state: "visible" });
  await clickNavigation(page, slide, {
    delay: 1000,
    targetYRatio: 0.56
  });
  await waitForPageReady(page);
}

async function clickProductCard(page, name, hrefPart) {
  await page.getByText(name, { exact: true }).waitFor({ state: "visible" });
  await pause(650);
  await clickNavigation(page, page.locator(`a[href*="${hrefPart}"] h1`).filter({ hasText: name }).first(), {
    delay: 1000,
    targetYRatio: 0.54
  });
  await page.getByText(name, { exact: true }).waitFor({ state: "visible" });
  await pause(700);
}

async function showProductDetails(page) {
  await humanClick(page, page.getByRole("button", { name: "Product details" }), {
    delay: 1200,
    targetYRatio: 0.58
  });
  await humanClick(page, page.getByRole("button", { name: "Back to product controls" }), {
    delay: 700,
    targetYRatio: 0.38
  });
}

async function incrementProductQuantity(page, count) {
  const plusButton = page.locator(".align .plusMinus").last();
  for (let index = 0; index < count; index += 1) {
    await humanClick(page, plusButton, { delay: 620, targetYRatio: 0.56 });
  }
  await pause(750);
}

async function addCurrentProductToCart(page) {
  await humanClick(page, page.getByRole("button", { name: "Add to Cart" }), {
    delay: 360,
    targetYRatio: 0.6
  });
  await page.getByRole("button", { name: "Item Added" }).waitFor({ state: "visible" });
  await pause(1000);
}

async function adjustCartQuantities(page) {
  const pomegranate = page.locator('.item[data-key="5"]');
  const penne = page.locator('.item[data-key="20"]');

  await humanClick(page, penne.getByRole("button", { name: "Increase quantity" }), {
    delay: 900,
    targetYRatio: 0.54
  });
  await humanClick(page, pomegranate.getByRole("button", { name: "Decrease quantity" }), {
    delay: 900,
    targetYRatio: 0.5
  });
}

async function deleteCartItem(page, key, name) {
  const row = page.locator(`.item[data-key="${key}"]`);
  await humanClick(page, row.getByRole("button", { name: `Remove ${name}` }), {
    delay: 850,
    targetYRatio: 0.5
  });
  await row.waitFor({ state: "detached" });
}

async function goto(page, url) {
  await page.goto(url, { waitUntil: "domcontentloaded" });
  await page.waitForLoadState("networkidle").catch(() => undefined);
  await installPresentationLayer(page);
  await page.mouse.move(90, 90, { steps: 12 });
  await pause();
}

async function clickButton(page, name, delay = actionDelayMs) {
  await humanClick(page, page.getByRole("button", { name }), { delay });
}

async function clickLink(page, name, delay = actionDelayMs) {
  await humanClick(page, page.getByRole("link", { name }).first(), { delay });
}

async function clickNavigation(page, locator, options = {}) {
  const delay = options.delay ?? actionDelayMs;
  await cameraReset(page, 160);
  await locator.waitFor({ state: "visible" });
  await humanScrollTo(page, locator, { targetYRatio: options.targetYRatio ?? 0.52 });
  await movePointerTo(page, locator);
  await pause(180);

  const currentUrl = page.url();
  let didNavigate = false;
  const navigation = page.waitForURL((nextUrl) => nextUrl.href !== currentUrl, {
    timeout: options.navigationTimeout ?? 8_000
  }).then(() => {
    didNavigate = true;
  }).catch(() => undefined);

  await page.mouse.down();
  await pause(90);
  await page.mouse.up();
  await navigation;
  if (options.requireNavigation !== false && !didNavigate && page.url() === currentUrl) {
    throw new Error(`Expected navigation from ${currentUrl}, but the URL did not change.`);
  }
  await waitForPageReady(page);
  await installPresentationLayer(page);
  await page.mouse.move(90, 90, { steps: 14 });
  await pause(delay);
}

async function humanHover(page, locator, options = {}) {
  await cameraReset(page, 160);
  await locator.waitFor({ state: "visible" });
  await humanScrollTo(page, locator, { targetYRatio: options.targetYRatio ?? 0.52 });
  await movePointerTo(page, locator);
  await pause(options.delay ?? 420);
}

async function typeInto(page, locator, text, options = {}) {
  await cameraReset(page, 180);
  await locator.waitFor({ state: "visible" });
  await humanScrollTo(page, locator, { targetYRatio: 0.48, preferCenter: true });
  await cameraFocus(page, locator, options.scale ?? 1.045, 360);
  await movePointerTo(page, locator);
  await page.mouse.down();
  await pause(80);
  await page.mouse.up();
  await pause(160);
  await locator.fill("");
  await pause(180);
  await locator.pressSequentially(text, { delay: options.typeDelay ?? typeDelayMs });
  await pause(options.delay ?? 650);
  await cameraReset(page, 280);
}

async function selectOption(page, locator, option, options = {}) {
  await cameraReset(page, 180);
  await locator.waitFor({ state: "visible" });
  await humanScrollTo(page, locator, { targetYRatio: 0.52 });
  await movePointerTo(page, locator);
  await page.mouse.click(...(await pointerPoint(locator)));
  await pause(240);
  await locator.selectOption(option);
  await pause(options.delay ?? 1000);
}

async function humanClick(page, locator, options = {}) {
  const delay = options.delay ?? actionDelayMs;
  await cameraReset(page, 160);
  await locator.waitFor({ state: "visible" });
  await humanScrollTo(page, locator, { targetYRatio: options.targetYRatio ?? 0.52 });
  await movePointerTo(page, locator);
  await pause(180);
  await page.mouse.down();
  await pause(90);
  await page.mouse.up();
  await pause(delay);
}

async function waitForPageReady(page) {
  await page.waitForLoadState("domcontentloaded").catch(() => undefined);
  await page.waitForLoadState("networkidle", { timeout: 7_000 }).catch(() => undefined);
  await page.evaluate(() => document.fonts?.ready).catch(() => undefined);
  await page.waitForFunction(() => {
    return Array.from(document.images).every((image) => image.complete);
  }, null, { timeout: 5_000 }).catch(() => undefined);
  await pause(320);
}

async function movePointerTo(page, locator) {
  const [x, y] = await pointerPoint(locator);
  await page.mouse.move(x, y, { steps: 24 });
  await pause(220);
  return [x, y];
}

async function pointerPoint(locator) {
  const box = await locator.boundingBox();
  if (!box) throw new Error("Could not find target bounding box.");
  return [
    Math.round(box.x + box.width * 0.58),
    Math.round(box.y + Math.min(box.height * 0.58, box.height - 5))
  ];
}

async function humanScrollTo(page, locator, options = {}) {
  const marginTop = options.marginTop ?? 120;
  const marginBottom = options.marginBottom ?? 140;
  const visibleTop = options.visibleTop ?? 32;
  const visibleBottom = options.visibleBottom ?? 48;
  const preferCenter = options.preferCenter ?? false;
  const targetY = viewport.height * (options.targetYRatio ?? 0.52);

  for (let attempt = 0; attempt < 10; attempt += 1) {
    const box = await locator.boundingBox();
    if (!box) {
      await pause(120);
      continue;
    }

    const visibleEnough = box.y >= visibleTop && box.y + Math.min(box.height, 80) <= viewport.height - visibleBottom;
    const readable = box.y >= marginTop && box.y + Math.min(box.height, 160) <= viewport.height - marginBottom;
    if (visibleEnough && (!preferCenter || readable)) return;

    const elementY = box.y + Math.min(box.height / 2, 140);
    const delta = elementY - targetY;
    if (Math.abs(delta) < 70) return;
    const didScroll = await humanScroll(page, clamp(delta, -520, 520));
    if (!didScroll) return;
  }
}

async function humanScroll(page, deltaY, options = {}) {
  const direction = Math.sign(deltaY) || 1;
  let remaining = Math.abs(deltaY);
  const maxStep = options.maxStep ?? 155;
  const minStep = options.minStep ?? 80;
  let moved = false;
  let noProgressCount = 0;

  while (remaining > 0) {
    const before = await scrollSnapshot(page);
    const step = Math.min(remaining, Math.max(minStep, Math.min(maxStep, remaining * 0.42)));
    await page.mouse.wheel(0, direction * step);
    remaining -= step;
    await pause(85);
    const after = await scrollSnapshot(page);
    const progress = direction > 0 ? after.y - before.y : before.y - after.y;

    if (progress > 0.5) {
      moved = true;
      noProgressCount = 0;
    } else {
      noProgressCount += 1;
      if (noProgressCount >= 2 || atScrollBoundary(after, direction)) break;
    }
  }
  await pause(options.settleDelay ?? 260);
  return moved;
}

async function cameraFocus(page, locator, scale, delay = 360) {
  const box = await locator.boundingBox();
  if (!box) return;
  await page.evaluate(({ x, y, scaleValue }) => {
    window.__uxVideoCamera?.({ x, y, scale: scaleValue });
  }, { x: box.x + box.width / 2, y: box.y + box.height / 2, scaleValue: scale });
  await pause(delay);
}

async function cameraReset(page, delay = 220) {
  await page.evaluate(() => {
    window.__uxVideoCamera?.({ x: window.innerWidth / 2, y: window.innerHeight / 2, scale: 1 });
  });
  await pause(delay);
}

async function installPresentationLayer(page) {
  await page.addStyleTag({ content: `
    #ux-video-cursor {
      position: fixed; left: 0; top: 0; width: 20px; height: 20px;
      pointer-events: none; z-index: 2147483647;
      transform: translate3d(-40px, -40px, 0);
      transition: transform 90ms cubic-bezier(.2,.8,.2,1);
      filter: drop-shadow(0 8px 16px rgba(0,0,0,.22));
    }
    #ux-video-cursor::before {
      content: ""; position: absolute; left: 4px; top: 2px; width: 0; height: 0;
      border-right: 14px solid transparent; border-bottom: 19px solid rgba(255,255,255,.98);
      transform: rotate(-28deg);
    }
    #ux-video-cursor::after {
      content: ""; position: absolute; left: 8px; top: 6px; width: 5px; height: 5px;
      border-radius: 999px; background: #111827; opacity: 0; transform: scale(.35);
      transition: opacity 120ms ease, transform 120ms ease;
    }
    #ux-video-cursor.is-down::after { opacity: 1; transform: scale(2.6); }
  `});

  await page.evaluate(() => {
    if (window.__uxVideoInstalled) return;
    window.__uxVideoInstalled = true;
    const cursor = document.createElement("div");
    cursor.id = "ux-video-cursor";
    document.body.append(cursor);

    window.addEventListener("mousemove", (event) => {
      cursor.style.transform = `translate3d(${event.clientX}px, ${event.clientY}px, 0)`;
    });
    window.addEventListener("mousedown", () => cursor.classList.add("is-down"));
    window.addEventListener("mouseup", () => cursor.classList.remove("is-down"));

    window.__uxVideoCamera = ({ x, y, scale }) => {
      const root = document.getElementById("root") ?? document.body;
      root.style.transition = "transform 620ms cubic-bezier(.2,.8,.2,1)";
      root.style.transformOrigin = `${x}px ${y}px`;
      root.style.willChange = "transform";
      root.style.transform = scale === 1
        ? "translate3d(0,0,0) scale(1)"
        : `translate3d(${(window.innerWidth / 2 - x) * 0.08}px, ${(window.innerHeight / 2 - y) * 0.06}px, 0) scale(${scale})`;
    };
  });
}

function pause(ms = actionDelayMs) {
  return new Promise((resolvePause) => setTimeout(resolvePause, ms));
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

async function scrollSnapshot(page) {
  return page.evaluate(() => {
    const scrollingElement = document.scrollingElement ?? document.documentElement;
    const y = scrollingElement.scrollTop;
    const maxY = Math.max(0, scrollingElement.scrollHeight - scrollingElement.clientHeight);
    return { y, maxY };
  });
}

function atScrollBoundary(snapshot, direction) {
  return direction > 0 ? snapshot.y >= snapshot.maxY - 1 : snapshot.y <= 1;
}

async function waitForUrl(url, timeoutMs) {
  const startedAt = Date.now();
  let lastError;
  while (Date.now() - startedAt < timeoutMs) {
    try {
      const response = await fetch(url);
      if (response.ok) return;
      lastError = new Error(`${url} returned ${response.status}`);
    } catch (error) {
      lastError = error;
    }
    await pause(500);
  }
  throw new Error(`Timed out waiting for ${url}: ${lastError instanceof Error ? lastError.message : "unknown error"}`);
}

function startServer(command, args, cwd, env = {}) {
  const child = spawn(command, args, {
    cwd,
    env: { ...process.env, ...env },
    stdio: ["ignore", "pipe", "pipe"],
    detached: process.platform !== "win32",
    shell: process.platform === "win32"
  });
  child.stdout.on("data", (chunk) => process.stdout.write(`[dev] ${chunk}`));
  child.stderr.on("data", (chunk) => process.stderr.write(`[dev] ${chunk}`));
  return child;
}

function stopServer(child) {
  if (!child || child.killed) return;
  if (process.platform === "win32") {
    child.kill("SIGTERM");
    return;
  }
  try {
    process.kill(-child.pid, "SIGTERM");
  } catch {
    child.kill("SIGTERM");
  }
}

function runCommand(command, args, { cwd }) {
  return new Promise((resolveCommand, rejectCommand) => {
    const child = spawn(command, args, { cwd, stdio: "inherit", shell: process.platform === "win32" });
    child.on("error", rejectCommand);
    child.on("close", (code) => code === 0 ? resolveCommand() : rejectCommand(new Error(`${command} ${args.join(" ")} exited with ${code}`)));
  });
}

async function freePorts(ports = [], allowedRoot, options = {}) {
  if (process.platform === "win32") return;
  await killPorts(ports, "SIGTERM", allowedRoot, options);
  if (ports.length > 0) await pause(900);
  await killPorts(ports, "SIGKILL", allowedRoot, options);
}

async function killPorts(ports, signal, allowedRoot, options = {}) {
  const foreignListeners = [];
  for (const port of ports) {
    for (const processInfo of await listPortProcesses(port)) {
      if (allowedRoot && !isPathInside(processInfo.cwd, allowedRoot)) {
        foreignListeners.push({ ...processInfo, port });
        continue;
      }
      try {
        process.kill(processInfo.pid, signal);
      } catch {
        // Process exited between lsof and kill.
      }
    }
  }
  if (options.failOnForeign && foreignListeners.length > 0) {
    const details = foreignListeners.map((listener) => `:${listener.port} pid ${listener.pid} (${listener.cwd || "unknown cwd"})`).join(", ");
    throw new Error(`Required demo ports are already used by another project: ${details}`);
  }
}

async function listPortProcesses(port) {
  const pids = await listPortPids(port);
  const processes = [];
  for (const pid of pids) {
    processes.push({ pid, cwd: await getProcessCwd(pid) });
  }
  return processes;
}

function listPortPids(port) {
  return new Promise((resolvePids) => {
    const child = spawn("lsof", [`-tiTCP:${port}`, "-sTCP:LISTEN"], { stdio: ["ignore", "pipe", "ignore"] });
    let stdout = "";
    child.stdout.on("data", (chunk) => { stdout += chunk; });
    child.on("close", () => {
      resolvePids([...new Set(stdout.split(/\s+/).map((value) => Number(value)).filter((value) => Number.isInteger(value) && value > 0))]);
    });
    child.on("error", () => resolvePids([]));
  });
}

function getProcessCwd(pid) {
  return new Promise((resolveCwd) => {
    const child = spawn("lsof", ["-a", "-p", String(pid), "-d", "cwd", "-Fn"], { stdio: ["ignore", "pipe", "ignore"] });
    let stdout = "";
    child.stdout.on("data", (chunk) => { stdout += chunk; });
    child.on("close", () => {
      const cwdLine = stdout.split("\n").find((line) => line.startsWith("n"));
      resolveCwd(cwdLine ? cwdLine.slice(1) : "");
    });
    child.on("error", () => resolveCwd(""));
  });
}

function isPathInside(candidate, root) {
  if (!candidate || !root) return false;
  const normalizedCandidate = resolve(candidate);
  const normalizedRoot = resolve(root);
  return normalizedCandidate === normalizedRoot || normalizedCandidate.startsWith(`${normalizedRoot}/`);
}
