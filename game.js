import { DEFAULT_PAGES } from "./pages.js";
import { SoundFX } from "./audio.js";

const STORAGE_KEY = "paper_toss_reader_custom_pages_v1";
const THEME_KEY = "paper_toss_reader_theme_v1";

function getCanvasPalette() {
  const isDark = document.getElementById("osRoot")?.classList.contains("dark");
  if (isDark) {
    return {
      wallTop: "#12292c",
      wallBot: "#0f2023",
      panelLine: "rgba(216, 239, 230, 0.08)",
      windowSky: "#1a4952",
      windowGlare: "rgba(86, 194, 240, 0.16)",
      frame: "#28433f",
      ink: "#d8efe6",
      posterBg: "#0e1f22",
      posterCard: "#123b37",
      posterBall: "#ffcf4a",
      baseboard: "#123b37",
      floorTop: "#092124",
      floorBot: "#07171a",
      gridLine: "rgba(63, 208, 191, 0.13)",
      foulLine: "#ffcf4a",
      wbBg: "#0e1f22",
      wbFlash: "rgba(88, 227, 154, 0.38)",
      wbSquare: "#ff6b6b",
      binInner: "#050d0f",
      binFront: "#123b37",
      binRib: "#28433f",
      binRim: "#3fd0bf",
      deskTop: "#1b443e",
      deskBot: "#122e2a",
      deskHighlight: "#3fd0bf",
      paper: "#d8efe6",
      paperAlt: "#a8cfc4",
      fanCage: "rgba(18, 59, 55, 0.72)",
      fanBlade: "#3fd0bf",
      fanHub: "#56c2f0",
      windLine: "#56c2f0",
      dotFill: "#ffcf4a",
      dotStroke: "#07171a",
      shadow: "rgba(0, 0, 0, 0.55)"
    };
  }
  return {
    wallTop: "#f6f4ec",
    wallBot: "#e9e5d8",
    panelLine: "rgba(21, 32, 27, 0.09)",
    windowSky: "#cfe8e2",
    windowGlare: "rgba(255, 255, 255, 0.65)",
    frame: "#15201b",
    ink: "#15201b",
    posterBg: "#15201b",
    posterCard: "#f6f4ec",
    posterBall: "#e8a33d",
    baseboard: "#cfe8e2",
    floorTop: "#2a9d8f",
    floorBot: "#1f7e73",
    gridLine: "rgba(21, 32, 27, 0.14)",
    foulLine: "#e8a33d",
    wbBg: "#f6f4ec",
    wbFlash: "rgba(232, 163, 61, 0.45)",
    wbSquare: "#d6453a",
    binInner: "#15201b",
    binFront: "#f4f2ea",
    binRib: "#15201b",
    binRim: "#cfe8e2",
    deskTop: "#e8a33d",
    deskBot: "#c78323",
    deskHighlight: "#fff79f",
    paper: "#f6f4ec",
    paperAlt: "#e6e1d3",
    fanCage: "rgba(207, 232, 226, 0.78)",
    fanBlade: "#51615a",
    fanHub: "#2d6fd0",
    windLine: "#f6f4ec",
    dotFill: "#e8a33d",
    dotStroke: "#15201b",
    shadow: "rgba(10, 20, 15, 0.38)"
  };
}

// Canvas & 2.5D camera constants
const LOGICAL_W = 960;
const LOGICAL_H = 600;
const CENTER_X = LOGICAL_W / 2;
const HORIZON_Y = 216;
const CAMERA_Y = 278;
const FOCAL = 360;
const GRAVITY = -690;

// Dynamic viewport mapping so portrait phones frame the court cleanly without letterboxing
const view = {
  cssW: LOGICAL_W,
  cssH: LOGICAL_H,
  dpr: 1,
  scale: 1,
  offsetX: 0,
  offsetY: 0,
  leftWorld: 0,
  rightWorld: LOGICAL_W,
  topWorld: 0,
  botWorld: LOGICAL_H,
  isPortrait: false
};

function syncCanvasViewport() {
  const wrap = document.getElementById("canvasWrap");
  if (!wrap) return;
  const rect = wrap.getBoundingClientRect();
  if (rect.width < 10 || rect.height < 10) return;

  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const targetW = Math.round(rect.width * dpr);
  const targetH = Math.round(rect.height * dpr);
  if (canvas.width !== targetW || canvas.height !== targetH) {
    canvas.width = targetW;
    canvas.height = targetH;
  }

  view.cssW = rect.width;
  view.cssH = rect.height;
  view.dpr = dpr;

  const aspect = rect.width / rect.height;
  view.isPortrait = aspect < 1.15;

  // On desktop/landscape fit the full 960x600 scene; on portrait phones zoom to the core 580px-wide court!
  const targetLogicalW = view.isPortrait ? 580 : LOGICAL_W;
  const scaleX = rect.width / targetLogicalW;
  const scaleY = rect.height / LOGICAL_H;
  view.scale = Math.min(scaleX, scaleY);

  // Center horizontally around CENTER_X (480), align vertically so desk sits cleanly at bottom
  view.offsetX = rect.width / 2 - CENTER_X * view.scale;
  view.offsetY = rect.height - LOGICAL_H * view.scale;

  view.leftWorld = -view.offsetX / view.scale;
  view.rightWorld = (rect.width - view.offsetX) / view.scale;
  view.topWorld = -view.offsetY / view.scale;
  view.botWorld = (rect.height - view.offsetY) / view.scale;
}

const MISS_QUIPS = {
  AIRBALL: [
    "\"Airball! Facilities is already typing an all-staff email.\"",
    "\"Didn't even draw iron. Walk of shame to the trash can.\"",
    "\"That desk fan really took that one personally.\"",
    "\"Kobe... not quite. Go pick up your memo.\""
  ],
  RIMMED_OUT: [
    "\"In and out! Office rules: no mulligans, pick it up.\"",
    "\"So close—still counts as a turnover on the stat sheet.\"",
    "\"Rim denied! Clean that up before the boss walks by.\""
  ],
  BRICK: [
    "\"Clank! Off the side of the bin—walk of shame required.\"",
    "\"Hard brick off the wall. Own your litter, rookie.\"",
    "\"Did you call bank? Doesn't matter, it didn't go in.\""
  ]
};

const SHOT_PRESETS = [
  { label: "CLOSE RANGE · 2 PTS", basePts: 2, z: 430, xRange: 45, windMax: 30 },
  { label: "MID-RANGE · 2 PTS", basePts: 2, z: 530, xRange: 105, windMax: 85 },
  { label: "DOWNTOWN · 3 PTS", basePts: 3, z: 625, xRange: 135, windMax: 115 }
];

const sfx = new SoundFX();

// DOM references
const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const els = {
  osRoot: document.getElementById("osRoot"),
  menuClock: document.getElementById("menuClock"),
  winStatus: document.getElementById("winStatus"),
  btnTheme: document.getElementById("btnTheme"),
  icoNewGame: document.getElementById("icoNewGame"),
  icoPages: document.getElementById("icoPages"),
  icoTheme: document.getElementById("icoTheme"),
  btnWinReset: document.getElementById("btnWinReset"),
  btnWinPages: document.getElementById("btnWinPages"),
  dockPagesChip: document.getElementById("dockPagesChip"),

  hudScore: document.getElementById("hudScore"),
  hudStreak: document.getElementById("hudStreak"),
  hudFg: document.getElementById("hudFg"),
  hudPage: document.getElementById("hudPage"),
  paceSelect: document.getElementById("paceSelect"),
  btnPages: document.getElementById("btnPages"),
  btnMute: document.getElementById("btnMute"),

  courtBadges: document.getElementById("courtBadges"),
  shotValueBadge: document.getElementById("shotValueBadge"),
  windBadge: document.getElementById("windBadge"),
  clockBonusBadge: document.getElementById("clockBonusBadge"),

  deskOverlay: document.getElementById("deskOverlay"),
  btnGrabFirst: document.getElementById("btnGrabFirst"),

  readingOverlay: document.getElementById("readingOverlay"),
  paperWindowTitle: document.getElementById("paperWindowTitle"),
  paperSheet: document.getElementById("paperSheet"),
  paperTag: document.getElementById("paperTag"),
  paperCounter: document.getElementById("paperCounter"),
  timerPill: document.getElementById("timerPill"),
  timerText: document.getElementById("timerText"),
  timerBarFill: document.getElementById("timerBarFill"),
  paperTitle: document.getElementById("paperTitle"),
  paperContent: document.getElementById("paperContent"),
  paperWordInfo: document.getElementById("paperWordInfo"),
  btnFinishRead: document.getElementById("btnFinishRead"),

  aimHud: document.getElementById("aimHud"),
  aimValText: document.getElementById("aimValText"),
  aimThumb: document.getElementById("aimThumb"),
  powerValText: document.getElementById("powerValText"),
  powerFill: document.getElementById("powerFill"),
  btnUp: document.getElementById("btnUp"),
  btnDown: document.getElementById("btnDown"),
  btnLeft: document.getElementById("btnLeft"),
  btnRight: document.getElementById("btnRight"),
  btnToss: document.getElementById("btnToss"),

  scoreOverlay: document.getElementById("scoreOverlay"),
  jumboKicker: document.getElementById("jumboKicker"),
  jumboCall: document.getElementById("jumboCall"),
  jumboPts: document.getElementById("jumboPts"),
  jumboBreakdown: document.getElementById("jumboBreakdown"),
  jbTotalPts: document.getElementById("jbTotalPts"),
  jbStreak: document.getElementById("jbStreak"),
  jbFg: document.getElementById("jbFg"),
  jbWpm: document.getElementById("jbWpm"),
  btnNextAfterScore: document.getElementById("btnNextAfterScore"),

  missOverlay: document.getElementById("missOverlay"),
  missCall: document.getElementById("missCall"),
  missQuip: document.getElementById("missQuip"),
  missFgPill: document.getElementById("missFgPill"),
  btnWalkOfShame: document.getElementById("btnWalkOfShame"),

  summaryOverlay: document.getElementById("summaryOverlay"),
  summaryRank: document.getElementById("summaryRank"),
  sumScore: document.getElementById("sumScore"),
  sumFg: document.getElementById("sumFg"),
  sumFgPct: document.getElementById("sumFgPct"),
  sumSwishes: document.getElementById("sumSwishes"),
  sumBestStreak: document.getElementById("sumBestStreak"),
  sumAvgWpm: document.getElementById("sumAvgWpm"),
  btnPlayAgain: document.getElementById("btnPlayAgain"),
  btnSummaryPages: document.getElementById("btnSummaryPages"),

  pagesModal: document.getElementById("pagesModal"),
  pagesTextarea: document.getElementById("pagesTextarea"),
  btnClosePages: document.getElementById("btnClosePages"),
  btnCancelPages: document.getElementById("btnCancelPages"),
  btnSavePages: document.getElementById("btnSavePages"),
  btnResetDefaultPages: document.getElementById("btnResetDefaultPages")
};

// Game state
const state = {
  phase: "DESK", // DESK | READING | CRUMPLING | AIMING | FLYING | SCORED | MISSED | WALK_OF_SHAME | SUMMARY
  pages: loadStoredPages(),
  pageIndex: 0,
  paceMultiplier: 1.0,

  // Stats
  score: 0,
  streak: 0,
  bestStreak: 0,
  fgMade: 0,
  fgAtt: 0,
  swishes: 0,
  wpmSamples: [],
  ballsInBin: 0,

  // Current reading round
  readTotalSec: 10,
  readLeftSec: 10,
  readElapsedSec: 0,
  readWordCount: 0,
  lastTickSec: -1,
  beatClock: false,
  lastReadWpm: 0,

  // Current court setup
  bin: {
    x: 0,
    z: 510,
    rimY: 86,
    rimRadius: 46,
    bottomRadius: 31,
    wallZ: 562
  },
  shotPreset: SHOT_PRESETS[0],
  windAccel: 0, // units/s^2 lateral acceleration

  // Aiming controls
  aimX: 0,     // -1.0 to 1.0
  power: 0.52, // 0.15 to 0.95
  keys: {
    left: false,
    right: false,
    up: false,
    down: false
  },

  // Ball physics
  ball: {
    x: 0,
    y: 62,
    z: 0,
    vx: 0,
    vy: 0,
    vz: 0,
    radius: 16,
    rot: 0,
    rotSpeed: 0,
    rimHits: 0,
    wallHits: 0,
    binHits: 0,
    floorHits: 0,
    scored: false,
    settledTimer: 0,
    visible: false,
    facets: generatePaperFacets()
  },

  // Animations & FX
  fanAngle: 0,
  backboardFlash: 0,
  confetti: [],
  floatingTexts: [],
  windParticles: [],
  shameAnim: {
    t: 0,
    startX: 0,
    startY: 16,
    startZ: 300
  },

  // Mouse drag-flick support
  drag: {
    active: false,
    startX: 0,
    startY: 0
  }
};

function generatePaperFacets() {
  const pts = [];
  const count = 9;
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2;
    const rad = 0.82 + Math.random() * 0.24;
    pts.push({ angle, rad });
  }
  return pts;
}

function loadStoredPages() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
    }
  } catch {
    // ignore storage errors
  }
  return DEFAULT_PAGES.map((p) => ({ ...p }));
}

function saveStoredPages(pages) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(pages));
  } catch {
    // ignore storage errors
  }
}

function countWords(text) {
  return (text || "").trim().split(/\s+/).filter(Boolean).length;
}

function project(x, y, z) {
  const scale = FOCAL / (FOCAL + z);
  return {
    x: CENTER_X + x * scale,
    y: HORIZON_Y + (CAMERA_Y - y) * scale,
    scale
  };
}

// ---------- UI & HUD UPDATES ----------

function setStatus(text) {
  if (els.winStatus) els.winStatus.textContent = text;
}

function updateTopHud() {
  els.hudScore.textContent = state.score;
  els.hudStreak.textContent = state.streak > 1 ? `★${state.streak}` : `${state.streak}`;
  els.hudFg.textContent =
    state.fgAtt === 0 ? "--" : `${Math.round((state.fgMade / state.fgAtt) * 100)}%`;
  const currentNum = Math.min(state.pageIndex + 1, state.pages.length);
  els.hudPage.textContent = `${currentNum}/${state.pages.length}`;
}

function hideAllOverlays() {
  els.deskOverlay.classList.add("hidden");
  els.readingOverlay.classList.add("hidden");
  els.scoreOverlay.classList.add("hidden");
  els.missOverlay.classList.add("hidden");
  els.summaryOverlay.classList.add("hidden");
  els.aimHud.classList.add("hidden");
  els.courtBadges.classList.add("hidden");
}

function updateAimHud() {
  const pctX = ((state.aimX + 1) / 2) * 100;
  els.aimThumb.style.left = `${pctX.toFixed(1)}%`;

  if (Math.abs(state.aimX) < 0.05) {
    els.aimValText.textContent = "CENTER";
  } else if (state.aimX < 0) {
    els.aimValText.textContent = `LEFT ${Math.round(Math.abs(state.aimX) * 100)}%`;
  } else {
    els.aimValText.textContent = `RIGHT ${Math.round(state.aimX * 100)}%`;
  }

  const powerPct = Math.round(((state.power - 0.15) / (0.95 - 0.15)) * 100);
  els.powerFill.style.width = `${Math.max(4, Math.min(100, powerPct))}%`;
  els.powerValText.textContent = `${powerPct}%`;

  els.btnLeft.classList.toggle("active", state.keys.left);
  els.btnRight.classList.toggle("active", state.keys.right);
  els.btnUp.classList.toggle("active", state.keys.up);
  els.btnDown.classList.toggle("active", state.keys.down);
}

// ---------- GAME FLOW TRANSITIONS ----------

function resetGame() {
  state.pageIndex = 0;
  state.score = 0;
  state.streak = 0;
  state.bestStreak = 0;
  state.fgMade = 0;
  state.fgAtt = 0;
  state.swishes = 0;
  state.wpmSamples = [];
  state.ballsInBin = 0;
  state.confetti = [];
  state.floatingTexts = [];
  state.ball.visible = false;

  setupCourtForRound(0);
  updateTopHud();
  hideAllOverlays();
  state.phase = "DESK";
  els.btnGrabFirst.innerHTML = `▶ Take Page #1 <span class="key-hint">SPACE</span>`;
  els.deskOverlay.classList.remove("hidden");
  setStatus("status: ready · grab page #1 · beat the clock · shoot into the trash can");
}

function setupCourtForRound(roundIdx) {
  // First page is always close & calm so the player gets a great feel for controls
  let preset;
  if (roundIdx === 0) {
    preset = SHOT_PRESETS[0];
  } else if (roundIdx % 3 === 2) {
    preset = SHOT_PRESETS[2]; // Downtown 3PT!
  } else if (roundIdx % 2 === 1) {
    preset = SHOT_PRESETS[1]; // Mid-range 2PT
  } else {
    preset = SHOT_PRESETS[Math.floor(Math.random() * SHOT_PRESETS.length)];
  }
  state.shotPreset = preset;

  const binX =
    roundIdx === 0
      ? 0
      : Math.round((Math.random() * 2 - 1) * preset.xRange);
  const binZ = preset.z + Math.round((Math.random() * 2 - 1) * 18);

  state.bin = {
    x: binX,
    z: binZ,
    rimY: 86,
    rimRadius: 46,
    bottomRadius: 31,
    wallZ: binZ + 56
  };

  if (roundIdx === 0) {
    state.windAccel = 0;
  } else {
    const dir = Math.random() < 0.5 ? -1 : 1;
    const mag = 22 + Math.random() * (preset.windMax - 22);
    state.windAccel = Math.round(dir * mag);
  }

  // Init wind particles
  state.windParticles = [];
  for (let i = 0; i < 16; i++) {
    state.windParticles.push({
      x: Math.random() * LOGICAL_W,
      y: 120 + Math.random() * 340,
      len: 22 + Math.random() * 44,
      alpha: 0.12 + Math.random() * 0.25
    });
  }
}

function startReadingPage(idx) {
  if (idx >= state.pages.length) {
    showSummary();
    return;
  }

  state.pageIndex = idx;
  setupCourtForRound(idx);
  updateTopHud();

  const page = state.pages[idx];
  const words = countWords(page.content);
  const baseSec =
    typeof page.readSeconds === "number" && page.readSeconds > 0
      ? page.readSeconds
      : Math.max(6, Math.round(words / 3.6));

  state.readWordCount = words;
  state.readTotalSec = Math.max(4, +(baseSec * state.paceMultiplier).toFixed(1));
  state.readLeftSec = state.readTotalSec;
  state.readElapsedSec = 0;
  state.lastTickSec = Math.ceil(state.readTotalSec);
  state.beatClock = false;

  // Populate sheet UI
  const padded = String(idx + 1).padStart(2, "0");
  if (els.paperWindowTitle) els.paperWindowTitle.textContent = `page_${padded}.txt — NotePad`;
  els.paperTag.textContent = page.tag || "PAGE";
  els.paperCounter.textContent = `PAGE ${idx + 1} OF ${state.pages.length}`;
  els.paperTitle.textContent = page.title || `Page ${idx + 1}`;
  els.paperWordInfo.textContent = `${words} words · target ~${Math.round((words / state.readTotalSec) * 60)} WPM`;
  setStatus(`status: reading page ${idx + 1}/${state.pages.length} · press space when done or auto-crumple at 0.0s`);

  els.paperContent.innerHTML = "";
  const paragraphs = (page.content || "").split(/\n\s*\n/).filter((p) => p.trim());
  paragraphs.forEach((para) => {
    const p = document.createElement("p");
    p.textContent = para.trim();
    els.paperContent.appendChild(p);
  });

  els.paperSheet.classList.remove("crumpling");
  updateReadingTimerUI();

  hideAllOverlays();
  els.readingOverlay.classList.remove("hidden");
  state.phase = "READING";
  sfx.playPaperGrab();
}

function updateReadingTimerUI() {
  const ratio = Math.max(0, state.readLeftSec / state.readTotalSec);
  els.timerText.textContent = `${Math.max(0, state.readLeftSec).toFixed(1)}s`;
  els.timerBarFill.style.width = `${(ratio * 100).toFixed(1)}%`;

  const isUrgent = state.readLeftSec <= 3.0;
  const isWarning = !isUrgent && ratio <= 0.45;

  els.timerPill.classList.toggle("urgent", isUrgent);
  els.timerPill.classList.toggle("warning", isWarning);
  els.timerBarFill.classList.toggle("urgent", isUrgent);
  els.timerBarFill.classList.toggle("warning", isWarning);
}

function triggerCrumple(beatClock) {
  if (state.phase !== "READING") return;
  state.phase = "CRUMPLING";
  state.beatClock = beatClock;

  // Compute reading WPM (avoid absurd numbers if clicked instantly)
  const effectiveSec = Math.max(1.5, state.readElapsedSec);
  const wpm = Math.min(950, Math.round((state.readWordCount / effectiveSec) * 60));
  state.lastReadWpm = wpm;
  if (state.readElapsedSec >= 1.2) {
    state.wpmSamples.push(wpm);
  }

  if (!beatClock) {
    sfx.playBuzzer();
  }
  sfx.playCrumple();

  els.paperSheet.classList.add("crumpling");

  setTimeout(() => {
    if (state.phase !== "CRUMPLING") return;
    enterAimingPhase();
  }, 620);
}

function enterAimingPhase() {
  hideAllOverlays();
  state.phase = "AIMING";

  // Reset keys & ball on desk
  clearInputKeys();
  state.aimX = 0;
  state.power = 0.5;
  state.ball = {
    x: 0,
    y: 62,
    z: 0,
    vx: 0,
    vy: 0,
    vz: 0,
    radius: 16,
    rot: 0,
    rotSpeed: 0,
    rimHits: 0,
    wallHits: 0,
    binHits: 0,
    floorHits: 0,
    scored: false,
    settledTimer: 0,
    visible: true,
    facets: generatePaperFacets()
  };

  // Update court badges
  els.shotValueBadge.textContent = state.shotPreset.label;
  const windMph = (Math.abs(state.windAccel) / 38).toFixed(1);
  if (Math.abs(state.windAccel) < 4) {
    els.windBadge.textContent = "FAN: CALM · 0.0 mph";
  } else if (state.windAccel > 0) {
    els.windBadge.textContent = `FAN: ${windMph} mph →`;
  } else {
    els.windBadge.textContent = `FAN: ← ${windMph} mph`;
  }

  if (state.beatClock && state.readElapsedSec >= 1.2) {
    els.clockBonusBadge.textContent = "★ BEAT CLOCK (+1)";
    els.clockBonusBadge.classList.remove("hidden");
  } else {
    els.clockBonusBadge.classList.add("hidden");
  }

  els.courtBadges.classList.remove("hidden");
  els.aimHud.classList.remove("hidden");
  syncCanvasViewport();
  updateAimHud();
  const isTouch = window.matchMedia?.("(pointer: coarse)").matches;
  setStatus(
    isTouch
      ? "status: aiming · swipe up on court or tap arrows + toss!"
      : "status: aiming · ← → aim · ↑ ↓ power/arc · space or enter to toss!"
  );
}

function launchBall() {
  if (state.phase !== "AIMING") return;
  clearInputKeys();
  state.phase = "FLYING";
  state.fgAtt += 1;
  updateTopHud();

  els.aimHud.classList.add("hidden");

  const b = state.ball;
  b.vx = state.aimX * 265;
  b.vz = 320 + state.power * 430;
  b.vy = 275 + state.power * 235;
  b.rotSpeed = (state.aimX >= 0 ? 1 : -1) * (6 + state.power * 8);

  sfx.playThrow();
}

function handleScored() {
  state.phase = "SCORED";
  state.fgMade += 1;
  state.streak += 1;
  if (state.streak > state.bestStreak) state.bestStreak = state.streak;
  state.ballsInBin += 1;

  const b = state.ball;
  const isSwish = b.rimHits === 0 && b.wallHits === 0 && b.binHits === 0;
  const isBank = b.wallHits > 0;
  if (isSwish) state.swishes += 1;

  let pts = state.shotPreset.basePts;
  const chips = [
    { text: `${state.shotPreset.basePts === 3 ? "Downtown 3PT" : "Bucket"} +${state.shotPreset.basePts}`, hot: false }
  ];

  if (isSwish) {
    pts += 1;
    chips.push({ text: "Swish +1", hot: true });
  } else if (isBank) {
    pts += 1;
    chips.push({ text: "Bank Shot +1", hot: true });
  }

  if (state.beatClock && state.readElapsedSec >= 1.2) {
    pts += 1;
    chips.push({ text: "Beat Clock +1", hot: false });
  }

  if (state.streak >= 3) {
    pts += 2;
    chips.push({ text: `🔥 On Fire (${state.streak}x) +2`, hot: true });
  } else if (state.streak === 2) {
    pts += 1;
    chips.push({ text: "Heating Up (2x) +1", hot: true });
  }

  state.score += pts;
  updateTopHud();

  // Visual celebration
  state.backboardFlash = 1.0;
  spawnConfetti();
  sfx.playSwishAndScore(isSwish);

  // Jumbotron copy
  if (state.streak >= 3) {
    els.jumboKicker.textContent = "🔥 HE'S ON FIRE! ARENA GOING WILD!";
  } else if (isSwish) {
    els.jumboKicker.textContent = "NOTHING BUT MESH!";
  } else if (isBank) {
    els.jumboKicker.textContent = "CALLED BANK OFF THE WHITEBOARD!";
  } else {
    els.jumboKicker.textContent = "SHOOTER'S ROLL — COUNT IT!";
  }

  els.jumboCall.textContent = isSwish
    ? state.shotPreset.basePts === 3
      ? "SPLASH 3!"
      : "SWISH!"
    : isBank
      ? "BANK SHOT!"
      : "BUCKETS!";
  els.jumboPts.textContent = `+${pts}`;

  els.jumboBreakdown.innerHTML = "";
  chips.forEach((c) => {
    const span = document.createElement("span");
    span.className = `bonus-chip${c.hot ? " hot" : ""}`;
    span.textContent = c.text;
    els.jumboBreakdown.appendChild(span);
  });

  els.jbTotalPts.textContent = state.score;
  els.jbStreak.textContent = state.streak >= 3 ? `🔥${state.streak}` : `${state.streak}`;
  els.jbFg.textContent = `${Math.round((state.fgMade / state.fgAtt) * 100)}%`;
  els.jbWpm.textContent = `${state.lastReadWpm || "--"}`;

  const isLast = state.pageIndex >= state.pages.length - 1;
  els.btnNextAfterScore.innerHTML = isLast
    ? `▶ Final Box Score <span class="key-hint">SPACE</span>`
    : `▶ Next Page (${state.pageIndex + 2}/${state.pages.length}) <span class="key-hint">SPACE</span>`;
  setStatus(`status: buckets! +${pts} pts · total ${state.score} · streak ${state.streak}`);

  setTimeout(() => {
    if (state.phase === "SCORED") {
      els.scoreOverlay.classList.remove("hidden");
    }
  }, 560);
}

function handleMissed() {
  state.phase = "MISSED";
  state.streak = 0;
  updateTopHud();
  sfx.playMiss();

  const b = state.ball;
  let missType = "AIRBALL";
  let callText = "AIRBALL!";
  if (b.rimHits > 0) {
    missType = "RIMMED_OUT";
    callText = "RIMMED OUT!";
  } else if (b.wallHits > 0 || b.binHits > 0) {
    missType = "BRICK";
    callText = "BRICK!";
  }

  const quips = MISS_QUIPS[missType];
  const quip = quips[Math.floor(Math.random() * quips.length)];

  els.missCall.textContent = callText;
  els.missQuip.textContent = quip;
  els.missFgPill.textContent = `FG: ${state.fgMade}/${state.fgAtt} (${Math.round((state.fgMade / state.fgAtt) * 100)}%)`;

  els.missOverlay.classList.remove("hidden");
  setStatus("status: missed shot · office basketball rule: walk of shame required!");
}

function startWalkOfShame() {
  if (state.phase !== "MISSED") return;
  els.missOverlay.classList.add("hidden");
  state.phase = "WALK_OF_SHAME";
  state.shameAnim = {
    t: 0,
    startX: state.ball.x,
    startY: Math.max(16, state.ball.y),
    startZ: state.ball.z
  };
  sfx.playPaperGrab();
}

function showSummary() {
  hideAllOverlays();
  state.phase = "SUMMARY";
  state.ball.visible = false;

  const fgPct = state.fgAtt > 0 ? Math.round((state.fgMade / state.fgAtt) * 100) : 0;
  const avgWpm =
    state.wpmSamples.length > 0
      ? Math.round(state.wpmSamples.reduce((a, b) => a + b, 0) / state.wpmSamples.length)
      : "--";

  let rank = "DESK ROOKIE";
  if (fgPct >= 80 && state.score >= state.pages.length * 3) rank = "HALL OF FAME MVP";
  else if (fgPct >= 60) rank = "OFFICE ALL-STAR";
  else if (fgPct >= 40) rank = "SIXTH MAN";
  else rank = "FACILITIES WATCHLIST";

  els.summaryRank.textContent = rank;
  els.sumScore.textContent = state.score;
  els.sumFg.textContent = `${state.fgMade}/${state.fgAtt}`;
  els.sumFgPct.textContent = `${fgPct}%`;
  els.sumSwishes.textContent = state.swishes;
  els.sumBestStreak.textContent = state.bestStreak;
  els.sumAvgWpm.textContent = avgWpm;

  els.summaryOverlay.classList.remove("hidden");
  setStatus(`status: game over · final score ${state.score} pts · fg ${fgPct}%`);
}

function spawnConfetti() {
  const hoopPos = project(state.bin.x, state.bin.rimY, state.bin.z);
  const colors = ["#fbbf24", "#ff6b2c", "#22c55e", "#38bdf8", "#f43f5e", "#ffffff"];
  for (let i = 0; i < 65; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = 90 + Math.random() * 290;
    state.confetti.push({
      x: hoopPos.x,
      y: hoopPos.y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 130,
      size: 5 + Math.random() * 6,
      rot: Math.random() * Math.PI * 2,
      vrot: (Math.random() - 0.5) * 12,
      color: colors[i % colors.length],
      life: 1.4 + Math.random() * 0.9
    });
  }
}

function spawnFloatText(text, x, y, color = "#fbbf24") {
  state.floatingTexts.push({ text, x, y, color, life: 1.0 });
}

// ---------- PHYSICS STEP ----------

function stepPhysics(dt) {
  const b = state.ball;
  const bin = state.bin;
  const subSteps = 4;
  const sdt = dt / subSteps;

  for (let s = 0; s < subSteps; s++) {
    const prevY = b.y;

    // Wind & gravity
    if (!b.scored) {
      b.vx += state.windAccel * sdt;
    }
    b.vy += GRAVITY * sdt;

    b.x += b.vx * sdt;
    b.y += b.vy * sdt;
    b.z += b.vz * sdt;
    b.rot += b.rotSpeed * sdt;

    // Backboard / Office Wall bounce behind the trash can
    if (!b.scored && b.z + b.radius >= bin.wallZ && b.vz > 0) {
      b.z = bin.wallZ - b.radius;
      b.vz = -b.vz * 0.48;
      b.vx *= 0.78;
      b.vy *= 0.84;
      b.wallHits += 1;
      sfx.playWallThud();
    }

    // Rim plane crossing check (downward)
    if (!b.scored && prevY >= bin.rimY && b.y < bin.rimY && b.vy < 0) {
      const tCross = (prevY - bin.rimY) / Math.max(0.0001, prevY - b.y);
      const crossX = b.x - b.vx * sdt * (1 - tCross);
      const crossZ = b.z - b.vz * sdt * (1 - tCross);
      const dx = crossX - bin.x;
      const dz = crossZ - bin.z;
      const dist = Math.hypot(dx, dz);

      if (dist <= bin.rimRadius - 5) {
        // CLEAN ENTRY INTO TRASH BASKET!
        b.scored = true;
        b.vx *= 0.25;
        b.vz *= 0.25;
        b.vy = Math.max(b.vy * 0.45, -180);
        handleScored();
        return;
      } else if (dist <= bin.rimRadius + b.radius * 0.92) {
        // HIT THE METAL RIM!
        const nx = dist > 0.001 ? dx / dist : 0;
        const nz = dist > 0.001 ? dz / dist : -1;
        b.y = bin.rimY + 2;
        b.vy = Math.abs(b.vy) * 0.46 + 90;
        // Slightly inward or outward depending on where on the rim lip it clipped
        const lipBias = dist < bin.rimRadius ? -55 : 105;
        b.vx = b.vx * 0.45 + nx * lipBias;
        b.vz = b.vz * 0.45 + nz * lipBias;
        b.rotSpeed *= -0.7;
        b.rimHits += 1;
        sfx.playRimClank();
      }
    }

    // Outside bin body collision
    if (!b.scored && b.y < bin.rimY - 4 && b.y > 0) {
      const frac = Math.max(0, Math.min(1, b.y / bin.rimY));
      const bodyR = bin.bottomRadius + (bin.rimRadius - bin.bottomRadius) * frac;
      const dx = b.x - bin.x;
      const dz = b.z - bin.z;
      const dist = Math.hypot(dx, dz);
      if (dist < bodyR + b.radius) {
        const nx = dist > 0.001 ? dx / dist : 0;
        const nz = dist > 0.001 ? dz / dist : -1;
        b.x = bin.x + nx * (bodyR + b.radius + 1);
        b.z = bin.z + nz * (bodyR + b.radius + 1);
        const dot = b.vx * nx + b.vz * nz;
        if (dot < 0) {
          b.vx = (b.vx - 1.65 * dot * nx) * 0.65;
          b.vz = (b.vz - 1.65 * dot * nz) * 0.65;
          b.binHits += 1;
          sfx.playRimClank();
        }
      }
    }

    // Scored ball settles inside the basket
    if (b.scored) {
      b.x += (bin.x - b.x) * 6 * sdt;
      b.z += (bin.z - b.z) * 6 * sdt;
      if (b.y < 24) {
        b.y = 24;
        b.vy = 0;
        b.vx = 0;
        b.vz = 0;
        b.rotSpeed = 0;
      }
      continue;
    }

    // Floor collision
    if (b.y <= b.radius) {
      b.y = b.radius;
      if (Math.abs(b.vy) > 55) {
        sfx.playFloorBounce();
        b.vy = -b.vy * 0.36;
        b.vx *= 0.72;
        b.vz *= 0.72;
        b.rotSpeed *= 0.65;
      } else {
        b.vy = 0;
        b.vx *= 0.88;
        b.vz *= 0.88;
        b.rotSpeed *= 0.8;
      }
      b.floorHits += 1;
    }

    // Keep ball inside room bounds
    if (b.x < -380) {
      b.x = -380;
      b.vx = Math.abs(b.vx) * 0.5;
    } else if (b.x > 380) {
      b.x = 380;
      b.vx = -Math.abs(b.vx) * 0.5;
    }
    if (b.z < -80) {
      b.z = -80;
      b.vz = Math.abs(b.vz) * 0.4;
    }
  }

  // Miss resolution check
  if (!b.scored && b.floorHits > 0) {
    b.settledTimer += dt;
    const speed = Math.hypot(b.vx, b.vy, b.vz);
    if (b.settledTimer > 0.78 || (b.settledTimer > 0.35 && speed < 24)) {
      handleMissed();
    }
  }
}

// ---------- RENDERING ----------

function drawOfficeBackground() {
  const pal = getCanvasPalette();
  const xMin = Math.min(0, view.leftWorld - 20);
  const xMax = Math.max(LOGICAL_W, view.rightWorld + 20);
  const yMin = Math.min(0, view.topWorld - 20);
  const yMax = Math.max(LOGICAL_H, view.botWorld + 20);
  const fullW = xMax - xMin;

  // Flat retro wall extending across full viewport
  const wallGrad = ctx.createLinearGradient(0, yMin, 0, HORIZON_Y + 95);
  wallGrad.addColorStop(0, pal.wallTop);
  wallGrad.addColorStop(1, pal.wallBot);
  ctx.fillStyle = wallGrad;
  ctx.fillRect(xMin, yMin, fullW, HORIZON_Y + 95 - yMin);

  // Subtle vertical wall seams
  ctx.strokeStyle = pal.panelLine;
  ctx.lineWidth = 2;
  for (let x = -160; x < LOGICAL_W + 200; x += 128) {
    ctx.beginPath();
    ctx.moveTo(x, yMin);
    ctx.lineTo(x, HORIZON_Y + 95);
    ctx.stroke();
  }

  // Retro vector office window on left wall (tucked closer on portrait phones)
  const winX = view.isPortrait ? 215 : 46;
  const winW = view.isPortrait ? 115 : 155;
  const winH = view.isPortrait ? 128 : 162;
  ctx.save();
  ctx.fillStyle = pal.shadow;
  ctx.fillRect(winX + 4, 42, winW, winH);
  ctx.fillStyle = pal.windowSky;
  ctx.fillRect(winX, 38, winW, winH);
  ctx.fillStyle = pal.windowGlare;
  ctx.beginPath();
  ctx.moveTo(winX, 38);
  ctx.lineTo(winX + winW * 0.55, 38);
  ctx.lineTo(winX + winW * 0.22, 38 + winH);
  ctx.lineTo(winX, 38 + winH);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = pal.frame;
  ctx.lineWidth = 3;
  ctx.strokeRect(winX, 38, winW, winH);
  ctx.strokeStyle = pal.frame;
  ctx.lineWidth = 1.5;
  for (let y = 52; y < 38 + winH * 0.56; y += 12) {
    ctx.beginPath();
    ctx.moveTo(winX + 2, y);
    ctx.lineTo(winX + winW - 2, y);
    ctx.stroke();
  }
  ctx.restore();

  // Retro pixel-framed motivational poster on right wall
  const postX = view.isPortrait ? 632 : 760;
  const postW = view.isPortrait ? 114 : 138;
  const postH = view.isPortrait ? 128 : 150;
  const postCx = postX + postW / 2;
  ctx.save();
  ctx.fillStyle = pal.shadow;
  ctx.fillRect(postX + 5, 52, postW, postH);
  ctx.fillStyle = pal.posterBg;
  ctx.fillRect(postX, 48, postW, postH);
  ctx.fillStyle = pal.posterCard;
  ctx.fillRect(postX + 7, 55, postW - 14, postH - 14);
  ctx.strokeStyle = pal.frame;
  ctx.lineWidth = 2;
  ctx.strokeRect(postX + 7, 55, postW - 14, postH - 14);

  const ballR = view.isPortrait ? 17 : 22;
  const ballCy = view.isPortrait ? 95 : 106;
  ctx.fillStyle = pal.posterBall;
  ctx.beginPath();
  ctx.arc(postCx, ballCy, ballR, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#15201b";
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(postCx, ballCy, ballR, 0, Math.PI * 2);
  ctx.moveTo(postCx - ballR, ballCy);
  ctx.lineTo(postCx + ballR, ballCy);
  ctx.moveTo(postCx, ballCy - ballR);
  ctx.lineTo(postCx, ballCy + ballR);
  ctx.stroke();

  ctx.fillStyle = pal.ink;
  ctx.font = view.isPortrait ? '700 15px "VT323", monospace' : '700 18px "VT323", monospace';
  ctx.textAlign = "center";
  ctx.fillText("SHOOT YOUR", postCx, ballCy + ballR + 18);
  ctx.fillText("SHOT!", postCx, ballCy + ballR + 33);
  ctx.restore();

  // Baseboard with crisp ink outline
  const wallFloor = project(0, 0, state.bin.wallZ + 20);
  const floorTopY = Math.min(320, wallFloor.y);
  ctx.fillStyle = pal.baseboard;
  ctx.fillRect(xMin, floorTopY - 12, fullW, 12);
  ctx.strokeStyle = pal.frame;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(xMin, floorTopY - 12);
  ctx.lineTo(xMax, floorTopY - 12);
  ctx.moveTo(xMin, floorTopY);
  ctx.lineTo(xMax, floorTopY);
  ctx.stroke();

  // Signature retro-pc Teal floor
  const floorGrad = ctx.createLinearGradient(0, floorTopY, 0, yMax);
  floorGrad.addColorStop(0, pal.floorTop);
  floorGrad.addColorStop(1, pal.floorBot);
  ctx.fillStyle = floorGrad;
  ctx.fillRect(xMin, floorTopY, fullW, yMax - floorTopY);

  // Perspective grid tiles
  ctx.strokeStyle = pal.gridLine;
  ctx.lineWidth = 1.5;
  for (let gx = -480; gx <= 480; gx += 120) {
    const pNear = project(gx, 0, 40);
    const pFar = project(gx, 0, state.bin.wallZ + 20);
    ctx.beginPath();
    ctx.moveTo(pNear.x, pNear.y);
    ctx.lineTo(pFar.x, pFar.y);
    ctx.stroke();
  }
  for (let gz = 140; gz <= state.bin.wallZ; gz += 95) {
    const pL = project(-520, 0, gz);
    const pR = project(520, 0, gz);
    ctx.beginPath();
    ctx.moveTo(pL.x, pL.y);
    ctx.lineTo(pR.x, pR.y);
    ctx.stroke();
  }

  // Amber dashed foul / 3PT tape line
  const tapeL = project(-250, 0, 260);
  const tapeR = project(250, 0, 260);
  ctx.save();
  ctx.strokeStyle = pal.foulLine;
  ctx.lineWidth = 3.5;
  ctx.setLineDash([12, 8]);
  ctx.beginPath();
  ctx.moveTo(tapeL.x, tapeL.y);
  ctx.lineTo(tapeR.x, tapeR.y);
  ctx.stroke();
  ctx.restore();

  drawBackboardWhiteboard(pal);
}

function drawBackboardWhiteboard(pal) {
  const bin = state.bin;
  const wbZ = bin.wallZ;
  const topL = project(bin.x - 130, 235, wbZ);
  const botR = project(bin.x + 130, 82, wbZ);
  const w = botR.x - topL.x;
  const h = botR.y - topL.y;

  ctx.save();
  // Hard offset shadow
  ctx.fillStyle = pal.shadow;
  ctx.fillRect(topL.x + 5, topL.y + 5, w, h);

  // Whiteboard surface
  ctx.fillStyle = pal.wbBg;
  ctx.fillRect(topL.x, topL.y, w, h);

  if (state.backboardFlash > 0) {
    ctx.fillStyle = pal.wbFlash;
    ctx.fillRect(topL.x, topL.y, w, h);
  }

  // Crisp ink border
  ctx.strokeStyle = state.backboardFlash > 0 ? pal.foulLine : pal.frame;
  ctx.lineWidth = 3;
  ctx.strokeRect(topL.x, topL.y, w, h);

  // Classic red tape shooter's square
  const sqTopL = project(bin.x - 42, 160, wbZ);
  const sqBotR = project(bin.x + 42, 96, wbZ);
  ctx.strokeStyle = pal.wbSquare;
  ctx.lineWidth = 2.5;
  ctx.strokeRect(sqTopL.x, sqTopL.y, sqBotR.x - sqTopL.x, sqBotR.y - sqTopL.y);

  // Marker tray
  ctx.fillStyle = pal.frame;
  ctx.fillRect(topL.x + w * 0.22, botR.y, w * 0.56, 4);
  ctx.restore();
}

function drawTrashBinBack() {
  const pal = getCanvasPalette();
  const bin = state.bin;
  const topCenter = project(bin.x, bin.rimY, bin.z);
  const botCenter = project(bin.x, 0, bin.z);
  const rxTop = bin.rimRadius * topCenter.scale;
  const ryTop = rxTop * 0.34;
  const rxBot = bin.bottomRadius * botCenter.scale;
  const ryBot = rxBot * 0.34;

  ctx.save();
  // Hard offset shadow under trash can
  ctx.fillStyle = pal.shadow;
  ctx.beginPath();
  ctx.ellipse(botCenter.x + 5, botCenter.y + 4, rxBot * 1.25, ryBot * 1.35, 0, 0, Math.PI * 2);
  ctx.fill();

  // Dark interior cavity
  ctx.fillStyle = pal.binInner;
  ctx.beginPath();
  ctx.ellipse(topCenter.x, topCenter.y, rxTop, ryTop, 0, Math.PI, Math.PI * 2);
  ctx.lineTo(botCenter.x + rxBot, botCenter.y);
  ctx.ellipse(botCenter.x, botCenter.y, rxBot, ryBot, 0, 0, Math.PI);
  ctx.closePath();
  ctx.fill();

  // Back rim arc
  ctx.strokeStyle = pal.frame;
  ctx.lineWidth = Math.max(2, 3.5 * topCenter.scale);
  ctx.beginPath();
  ctx.ellipse(topCenter.x, topCenter.y, rxTop, ryTop, 0, Math.PI, Math.PI * 2);
  ctx.stroke();

  // Scored crumpled balls peeking inside the bin
  const shown = Math.min(state.ballsInBin, 5);
  for (let i = 0; i < shown; i++) {
    const offX = ((i % 3) - 1) * rxBot * 0.48;
    const offY = -ryBot * 0.7 - Math.floor(i / 3) * rxBot * 0.32;
    ctx.fillStyle = i % 2 === 0 ? pal.paper : pal.paperAlt;
    ctx.strokeStyle = pal.frame;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(botCenter.x + offX, botCenter.y + offY, rxBot * 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

function drawTrashBinFront() {
  const pal = getCanvasPalette();
  const bin = state.bin;
  const topCenter = project(bin.x, bin.rimY, bin.z);
  const botCenter = project(bin.x, 0, bin.z);
  const rxTop = bin.rimRadius * topCenter.scale;
  const ryTop = rxTop * 0.34;
  const rxBot = bin.bottomRadius * botCenter.scale;
  const ryBot = rxBot * 0.34;

  ctx.save();
  // Retro-PC flat vector trash can body (matches desktop Trash icon!)
  ctx.fillStyle = pal.binFront;
  ctx.beginPath();
  ctx.ellipse(topCenter.x, topCenter.y, rxTop, ryTop, 0, 0, Math.PI);
  ctx.lineTo(botCenter.x - rxBot, botCenter.y);
  ctx.ellipse(botCenter.x, botCenter.y, rxBot, ryBot, 0, Math.PI, 0, true);
  ctx.closePath();
  ctx.fill();

  // Vertical Classic Mac Trash ribs
  ctx.strokeStyle = pal.binRib;
  ctx.lineWidth = Math.max(1.5, 2.5 * topCenter.scale);
  [-0.52, -0.18, 0.18, 0.52].forEach((f) => {
    ctx.beginPath();
    ctx.moveTo(topCenter.x + rxTop * f, topCenter.y + ryTop * 0.85);
    ctx.lineTo(botCenter.x + rxBot * f, botCenter.y - ryBot * 0.35);
    ctx.stroke();
  });

  // Crisp side & bottom outlines
  ctx.strokeStyle = pal.frame;
  ctx.lineWidth = Math.max(2, 3 * topCenter.scale);
  ctx.beginPath();
  ctx.moveTo(topCenter.x - rxTop, topCenter.y);
  ctx.lineTo(botCenter.x - rxBot, botCenter.y);
  ctx.ellipse(botCenter.x, botCenter.y, rxBot, ryBot, 0, Math.PI, 0, true);
  ctx.lineTo(topCenter.x + rxTop, topCenter.y);
  ctx.stroke();

  // Front top rim collar
  ctx.strokeStyle = pal.binRim;
  ctx.lineWidth = Math.max(3, 6 * topCenter.scale);
  ctx.beginPath();
  ctx.ellipse(topCenter.x, topCenter.y, rxTop, ryTop, 0, 0, Math.PI);
  ctx.stroke();

  ctx.strokeStyle = pal.frame;
  ctx.lineWidth = Math.max(1.8, 2.6 * topCenter.scale);
  ctx.beginPath();
  ctx.ellipse(topCenter.x, topCenter.y, rxTop, ryTop, 0, 0, Math.PI);
  ctx.stroke();

  ctx.restore();
}

function drawDeskAndStack() {
  const pal = getCanvasPalette();
  const deskY = 478;
  const xMin = Math.min(0, view.leftWorld - 20);
  const xMax = Math.max(LOGICAL_W, view.rightWorld + 20);
  const yMax = Math.max(LOGICAL_H, view.botWorld + 20);
  const fullW = xMax - xMin;

  const deskGrad = ctx.createLinearGradient(0, deskY, 0, yMax);
  deskGrad.addColorStop(0, pal.deskTop);
  deskGrad.addColorStop(1, pal.deskBot);
  ctx.fillStyle = deskGrad;
  ctx.fillRect(xMin, deskY, fullW, yMax - deskY);

  // Crisp retro top border & highlight stripe
  ctx.fillStyle = pal.deskHighlight;
  ctx.fillRect(xMin, deskY + 2, fullW, 4);
  ctx.fillStyle = pal.frame;
  ctx.fillRect(xMin, deskY, fullW, 3);

  // Stack of remaining unread pages on left side of desk (kept visible on portrait phones too!)
  const remaining = Math.max(0, state.pages.length - state.pageIndex - (state.phase === "DESK" ? 0 : 1));
  if (remaining > 0) {
    const sx = view.isPortrait ? 210 : 56;
    ctx.save();
    for (let i = 0; i < Math.min(remaining, 7); i++) {
      const yOff = i * 3;
      ctx.fillStyle = i === Math.min(remaining, 7) - 1 ? pal.paper : pal.paperAlt;
      ctx.strokeStyle = pal.frame;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(sx, 514 - yOff);
      ctx.lineTo(sx + 115, 504 - yOff);
      ctx.lineTo(sx + 132, 558 - yOff);
      ctx.lineTo(sx + 12, 570 - yOff);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    ctx.strokeStyle = pal.frame;
    ctx.lineWidth = 1.6;
    const topOff = Math.min(remaining, 7) * 3;
    for (let ln = 0; ln < 3; ln++) {
      ctx.beginPath();
      ctx.moveTo(sx + 18 + ln * 3, 524 - topOff + ln * 10);
      ctx.lineTo(sx + 92 + ln * 3, 517 - topOff + ln * 10);
      ctx.stroke();
    }
    ctx.restore();
  }
}

function drawDeskFanAndWind() {
  if (Math.abs(state.windAccel) < 4) return;
  const pal = getCanvasPalette();

  const isRightBlow = state.windAccel > 0;
  const fanMargin = view.isPortrait ? Math.max(235, view.leftWorld + 54) : 94;
  const fanX = isRightBlow ? fanMargin : LOGICAL_W - fanMargin;
  const fanY = 408;

  // Crisp air stream dashes
  ctx.save();
  ctx.strokeStyle = pal.windLine;
  ctx.lineWidth = 2.2;
  state.windParticles.forEach((p) => {
    ctx.globalAlpha = p.alpha * Math.min(1, Math.abs(state.windAccel) / 48);
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    ctx.lineTo(p.x + (isRightBlow ? p.len : -p.len), p.y);
    ctx.stroke();
  });
  ctx.restore();

  // Flat retro-vector desk fan
  ctx.save();
  ctx.fillStyle = pal.paperAlt;
  ctx.strokeStyle = pal.frame;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.ellipse(fanX, fanY + 72, 32, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillRect(fanX - 5, fanY + 34, 10, 38);
  ctx.strokeRect(fanX - 5, fanY + 34, 10, 38);

  // Fan cage
  ctx.fillStyle = pal.fanCage;
  ctx.beginPath();
  ctx.arc(fanX, fanY, 40, 0, Math.PI * 2);
  ctx.fill();

  // Spinning blades
  ctx.save();
  ctx.translate(fanX, fanY);
  ctx.rotate(state.fanAngle);
  ctx.fillStyle = pal.fanBlade;
  ctx.strokeStyle = pal.frame;
  ctx.lineWidth = 2;
  for (let i = 0; i < 4; i++) {
    ctx.rotate(Math.PI / 2);
    ctx.beginPath();
    ctx.ellipse(16, 0, 17, 7, 0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();

  // Outer cage ring & center hub
  ctx.strokeStyle = pal.frame;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(fanX, fanY, 40, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = pal.fanHub;
  ctx.beginPath();
  ctx.arc(fanX, fanY, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawAimTrajectoryPreview() {
  if (state.phase !== "AIMING") return;
  const pal = getCanvasPalette();

  const vx0 = state.aimX * 265;
  const vz0 = 320 + state.power * 430;
  const vy0 = 275 + state.power * 235;

  ctx.save();
  const steps = 11;
  for (let i = 1; i <= steps; i++) {
    const t = i * 0.044;
    const x = vx0 * t;
    const y = 62 + vy0 * t + 0.5 * GRAVITY * t * t;
    const z = vz0 * t;
    const p = project(x, y, z);

    const alpha = (1 - i / (steps + 2)) * 0.95;
    const rad = Math.max(2.6, 5.8 * p.scale);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = pal.dotFill;
    ctx.strokeStyle = pal.dotStroke;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(p.x, p.y, rad, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

function drawPaperBall() {
  const b = state.ball;
  if (!b.visible) return;
  const pal = getCanvasPalette();

  // Floor shadow directly below ball
  if (!b.scored) {
    const shadowP = project(b.x, 0, b.z);
    const heightFade = Math.max(0.14, 0.44 - b.y / 520);
    const sr = Math.max(4, b.radius * shadowP.scale * (1 + b.y / 420));
    ctx.save();
    ctx.fillStyle = `rgba(10, 20, 15, ${heightFade.toFixed(2)})`;
    ctx.beginPath();
    ctx.ellipse(shadowP.x, shadowP.y, sr, sr * 0.36, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Ball itself — crisp retro-vector crumpled paper wad
  const p = project(b.x, b.y, b.z);
  const r = Math.max(4, b.radius * p.scale * 1.45);

  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(b.rot);

  ctx.beginPath();
  b.facets.forEach((f, idx) => {
    const px = Math.cos(f.angle) * r * f.rad;
    const py = Math.sin(f.angle) * r * f.rad;
    if (idx === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  });
  ctx.closePath();

  ctx.fillStyle = pal.paper;
  ctx.fill();

  ctx.strokeStyle = pal.frame;
  ctx.lineWidth = Math.max(1.5, 2.3 * p.scale);
  ctx.stroke();

  // Bold paper crease lines
  ctx.strokeStyle = pal.frame;
  ctx.lineWidth = Math.max(1, 1.5 * p.scale);
  ctx.beginPath();
  ctx.moveTo(-r * 0.52, -r * 0.2);
  ctx.lineTo(r * 0.08, r * 0.14);
  ctx.lineTo(r * 0.48, -r * 0.28);
  ctx.moveTo(-r * 0.22, r * 0.48);
  ctx.lineTo(r * 0.08, r * 0.14);
  ctx.lineTo(r * 0.34, r * 0.42);
  ctx.stroke();

  ctx.restore();
}

function drawConfettiAndFloats() {
  state.confetti.forEach((c) => {
    ctx.save();
    ctx.translate(c.x, c.y);
    ctx.rotate(c.rot);
    ctx.globalAlpha = Math.max(0, Math.min(1, c.life));
    ctx.fillStyle = c.color;
    ctx.fillRect(-c.size / 2, -c.size / 3, c.size, c.size * 0.66);
    ctx.restore();
  });

  state.floatingTexts.forEach((ft) => {
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, ft.life));
    ctx.font = "900 22px sans-serif";
    ctx.textAlign = "center";
    ctx.fillStyle = ft.color;
    ctx.strokeStyle = "rgba(0,0,0,0.65)";
    ctx.lineWidth = 4;
    ctx.strokeText(ft.text, ft.x, ft.y);
    ctx.fillText(ft.text, ft.x, ft.y);
    ctx.restore();
  });
}

function render() {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  ctx.save();
  ctx.scale(view.dpr, view.dpr);
  ctx.translate(view.offsetX, view.offsetY);
  ctx.scale(view.scale, view.scale);

  drawOfficeBackground();
  drawTrashBinBack();

  // Depth-sort ball against front of trash basket
  const b = state.ball;
  const ballBehindOrInsideBin =
    b.visible && (b.scored || (b.z >= state.bin.z && b.y < state.bin.rimY + 18));

  if (ballBehindOrInsideBin) {
    drawPaperBall();
    drawTrashBinFront();
  } else {
    drawTrashBinFront();
  }

  drawDeskFanAndWind();
  drawDeskAndStack();
  drawAimTrajectoryPreview();

  if (!ballBehindOrInsideBin) {
    drawPaperBall();
  }

  drawConfettiAndFloats();
  ctx.restore();
}

// ---------- MAIN LOOP ----------

let lastTime = performance.now();

function tick(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;

  // Fan spin & wind particles
  const windSpeedFactor = Math.abs(state.windAccel) / 40;
  state.fanAngle += dt * (4 + windSpeedFactor * 10);
  if (Math.abs(state.windAccel) >= 4) {
    const dir = state.windAccel > 0 ? 1 : -1;
    state.windParticles.forEach((p) => {
      p.x += dir * (110 + Math.abs(state.windAccel) * 2.2) * dt;
      if (dir > 0 && p.x > LOGICAL_W + 60) p.x = -60;
      if (dir < 0 && p.x < -60) p.x = LOGICAL_W + 60;
    });
  }

  // Backboard flash decay
  if (state.backboardFlash > 0) {
    state.backboardFlash = Math.max(0, state.backboardFlash - dt * 1.6);
  }

  // Confetti physics
  for (let i = state.confetti.length - 1; i >= 0; i--) {
    const c = state.confetti[i];
    c.vy += 420 * dt;
    c.x += c.vx * dt;
    c.y += c.vy * dt;
    c.rot += c.vrot * dt;
    c.life -= dt;
    if (c.life <= 0) state.confetti.splice(i, 1);
  }

  // Floating text
  for (let i = state.floatingTexts.length - 1; i >= 0; i--) {
    const ft = state.floatingTexts[i];
    ft.y -= 42 * dt;
    ft.life -= dt;
    if (ft.life <= 0) state.floatingTexts.splice(i, 1);
  }

  // Phase updates
  if (state.phase === "READING" && !isModalOpen()) {
    state.readLeftSec -= dt;
    state.readElapsedSec += dt;

    const ceilSec = Math.ceil(state.readLeftSec);
    if (ceilSec < state.lastTickSec && ceilSec >= 1 && ceilSec <= 5) {
      sfx.playTick(ceilSec <= 3);
      state.lastTickSec = ceilSec;
    }

    updateReadingTimerUI();

    if (state.readLeftSec <= 0) {
      state.readLeftSec = 0;
      updateReadingTimerUI();
      triggerCrumple(false);
    }
  } else if (state.phase === "AIMING") {
    const aimRate = 1.25;
    const powerRate = 0.72;
    let changed = false;

    if (state.keys.left) {
      state.aimX = Math.max(-1, state.aimX - aimRate * dt);
      changed = true;
    }
    if (state.keys.right) {
      state.aimX = Math.min(1, state.aimX + aimRate * dt);
      changed = true;
    }
    if (state.keys.up) {
      state.power = Math.min(0.95, state.power + powerRate * dt);
      changed = true;
    }
    if (state.keys.down) {
      state.power = Math.max(0.15, state.power - powerRate * dt);
      changed = true;
    }

    // Subtle desk preview shift with aim
    state.ball.x = state.aimX * 36;
    state.ball.y = 62 + (state.power - 0.5) * 14;
    if (changed) updateAimHud();
  } else if (state.phase === "FLYING" || state.phase === "SCORED") {
    stepPhysics(dt);
  } else if (state.phase === "WALK_OF_SHAME") {
    state.shameAnim.t += dt * 1.6;
    const t = Math.min(1, state.shameAnim.t);
    const ease = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;

    // Arc the picked-up ball over and drop it into the bin
    state.ball.x = state.shameAnim.startX + (state.bin.x - state.shameAnim.startX) * ease;
    state.ball.z = state.shameAnim.startZ + (state.bin.z - state.shameAnim.startZ) * ease;
    const arcLift = Math.sin(t * Math.PI) * 145;
    state.ball.y = state.shameAnim.startY * (1 - t) + 36 * t + arcLift;
    state.ball.rot += dt * 6;

    if (t >= 1) {
      const p = project(state.bin.x, state.bin.rimY + 25, state.bin.z);
      spawnFloatText("0 PTS — CLEANED UP", p.x, p.y, "#cbd5e1");
      state.ballsInBin += 1;
      state.ball.visible = false;
      state.phase = "TRANSITION";
      sfx.playFloorBounce();

      setTimeout(() => {
        startReadingPage(state.pageIndex + 1);
      }, 420);
    }
  }

  render();
  requestAnimationFrame(tick);
}

// ---------- INPUT & EVENT LISTENERS ----------

function isModalOpen() {
  return !els.pagesModal.classList.contains("hidden");
}

function clearInputKeys() {
  state.keys.left = false;
  state.keys.right = false;
  state.keys.up = false;
  state.keys.down = false;
  updateAimHud();
}

function nudgeAimOrPower(dir) {
  const aimNudge = 0.045;
  const powerNudge = 0.03;
  if (dir === "left") state.aimX = Math.max(-1, state.aimX - aimNudge);
  if (dir === "right") state.aimX = Math.min(1, state.aimX + aimNudge);
  if (dir === "up") state.power = Math.min(0.95, state.power + powerNudge);
  if (dir === "down") state.power = Math.max(0.15, state.power - powerNudge);
  state.ball.x = state.aimX * 36;
  state.ball.y = 62 + (state.power - 0.5) * 14;
  updateAimHud();
}

window.addEventListener("blur", clearInputKeys);

window.addEventListener("keydown", (e) => {
  if (isModalOpen()) {
    if (e.key === "Escape") closePagesModal();
    return;
  }

  const key = e.key;
  if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", " "].includes(key)) {
    e.preventDefault();
  }

  if (state.phase === "AIMING") {
    if (key === "ArrowLeft" || key === "a" || key === "A") {
      if (!state.keys.left) nudgeAimOrPower("left");
      state.keys.left = true;
      updateAimHud();
    } else if (key === "ArrowRight" || key === "d" || key === "D") {
      if (!state.keys.right) nudgeAimOrPower("right");
      state.keys.right = true;
      updateAimHud();
    } else if (key === "ArrowUp" || key === "w" || key === "W") {
      if (!state.keys.up) nudgeAimOrPower("up");
      state.keys.up = true;
      updateAimHud();
    } else if (key === "ArrowDown" || key === "s" || key === "S") {
      if (!state.keys.down) nudgeAimOrPower("down");
      state.keys.down = true;
      updateAimHud();
    } else if (key === " " || key === "Enter") {
      launchBall();
    }
    return;
  }

  if (key === " " || key === "Enter") {
    if (state.phase === "DESK") {
      startReadingPage(0);
    } else if (state.phase === "READING") {
      triggerCrumple(true);
    } else if (state.phase === "SCORED" && !els.scoreOverlay.classList.contains("hidden")) {
      startReadingPage(state.pageIndex + 1);
    } else if (state.phase === "MISSED" && !els.missOverlay.classList.contains("hidden")) {
      startWalkOfShame();
    } else if (state.phase === "SUMMARY") {
      resetGame();
    }
  }
});

window.addEventListener("keyup", (e) => {
  const key = e.key;
  if (key === "ArrowLeft" || key === "a" || key === "A") state.keys.left = false;
  if (key === "ArrowRight" || key === "d" || key === "D") state.keys.right = false;
  if (key === "ArrowUp" || key === "w" || key === "W") state.keys.up = false;
  if (key === "ArrowDown" || key === "s" || key === "S") state.keys.down = false;
  if (state.phase === "AIMING") updateAimHud();
});

// On-screen D-pad hold & click support
function bindDpadButton(btn, keyName) {
  const down = (e) => {
    e.preventDefault();
    if (state.phase !== "AIMING") return;
    nudgeAimOrPower(keyName);
    state.keys[keyName] = true;
    updateAimHud();
  };
  const up = () => {
    if (!state.keys[keyName]) return;
    state.keys[keyName] = false;
    updateAimHud();
  };
  btn.addEventListener("pointerdown", down);
  btn.addEventListener("pointerup", up);
  btn.addEventListener("pointercancel", up);
  btn.addEventListener("pointerleave", up);
  window.addEventListener("pointerup", up);
}

bindDpadButton(els.btnLeft, "left");
bindDpadButton(els.btnRight, "right");
bindDpadButton(els.btnUp, "up");
bindDpadButton(els.btnDown, "down");

// Touch & mouse swipe-to-aim-and-toss directly on the canvas during AIMING
canvas.addEventListener("pointerdown", (e) => {
  if (state.phase !== "AIMING") return;
  e.preventDefault();
  canvas.setPointerCapture?.(e.pointerId);
  const rect = canvas.getBoundingClientRect();
  state.drag.active = true;
  state.drag.startX = e.clientX - rect.left;
  state.drag.startY = e.clientY - rect.top;
});

canvas.addEventListener("pointermove", (e) => {
  if (!state.drag.active || state.phase !== "AIMING") return;
  e.preventDefault();
  const rect = canvas.getBoundingClientRect();
  const curX = e.clientX - rect.left;
  const curY = e.clientY - rect.top;
  const dx = (curX - state.drag.startX) / Math.max(90, rect.width * 0.34);
  const dy = (state.drag.startY - curY) / Math.max(120, rect.height * 0.42);
  state.aimX = Math.max(-1, Math.min(1, dx));
  state.power = Math.max(0.15, Math.min(0.95, 0.28 + dy * 0.68));
  state.ball.x = state.aimX * 36;
  state.ball.y = 62 + (state.power - 0.5) * 14;
  updateAimHud();
});

function finishCanvasSwipe(e) {
  if (!state.drag.active) return;
  const rect = canvas.getBoundingClientRect();
  const dy = state.drag.startY - (e.clientY - rect.top);
  state.drag.active = false;
  if (state.phase === "AIMING" && dy > 32) {
    launchBall();
  }
}

canvas.addEventListener("pointerup", finishCanvasSwipe);
canvas.addEventListener("pointercancel", () => {
  state.drag.active = false;
});

// Action buttons
els.btnGrabFirst.addEventListener("click", () => startReadingPage(0));
els.btnFinishRead.addEventListener("click", () => triggerCrumple(true));
els.btnToss.addEventListener("click", () => launchBall());
els.btnNextAfterScore.addEventListener("click", () => startReadingPage(state.pageIndex + 1));
els.btnWalkOfShame.addEventListener("click", () => startWalkOfShame());
els.btnPlayAgain.addEventListener("click", () => resetGame());

els.paceSelect.addEventListener("change", () => {
  state.paceMultiplier = parseFloat(els.paceSelect.value) || 1.0;
});

els.btnMute.addEventListener("click", () => {
  const nextMuted = !sfx.muted;
  sfx.setMuted(nextMuted);
  els.btnMute.textContent = nextMuted ? "SFX: OFF" : "SFX: ON";
});

// Theme toggle (Light / Dark retro-pc palettes)
function applyTheme(isDark) {
  els.osRoot.classList.toggle("dark", isDark);
  if (els.btnTheme) els.btnTheme.textContent = isDark ? "Light" : "Dark";
  try {
    localStorage.setItem(THEME_KEY, isDark ? "dark" : "light");
  } catch {
    // ignore
  }
}

function toggleTheme() {
  applyTheme(!els.osRoot.classList.contains("dark"));
}

try {
  applyTheme(localStorage.getItem(THEME_KEY) === "dark");
} catch {
  applyTheme(false);
}

els.btnTheme?.addEventListener("click", toggleTheme);
els.icoTheme?.addEventListener("click", toggleTheme);
els.icoNewGame?.addEventListener("click", resetGame);
els.btnWinReset?.addEventListener("click", resetGame);
els.icoPages?.addEventListener("click", openPagesModal);
els.btnWinPages?.addEventListener("click", openPagesModal);
els.dockPagesChip?.addEventListener("click", openPagesModal);

// Live retro menu bar clock
function updateMenuClock() {
  if (!els.menuClock) return;
  const now = new Date();
  els.menuClock.textContent = now.toLocaleTimeString([], {
    hour: "numeric",
    minute: "2-digit"
  });
}
updateMenuClock();
setInterval(updateMenuClock, 15000);

// ---------- PAGES CONTENT MANAGER MODAL ----------

function serializePagesToText(pages) {
  return pages
    .map((p) => {
      const secPart = p.readSeconds ? ` [${p.readSeconds}s]` : "";
      return `${p.title || "Untitled"}${secPart}\n\n${(p.content || "").trim()}`;
    })
    .join("\n\n---\n\n");
}

function parseTextToPages(rawText) {
  const blocks = rawText
    .split(/\n\s*---\s*\n/)
    .map((b) => b.trim())
    .filter(Boolean);

  return blocks.map((block, i) => {
    const lines = block.split("\n");
    const firstLine = (lines[0] || `Page ${i + 1}`).trim();
    const secMatch = firstLine.match(/\[(\d+(?:\.\d+)?)s\]\s*$/i);
    const readSeconds = secMatch ? parseFloat(secMatch[1]) : undefined;
    const title = firstLine.replace(/\[(\d+(?:\.\d+)?)s\]\s*$/i, "").trim() || `Page ${i + 1}`;
    const body = lines.slice(1).join("\n").trim() || firstLine;
    return {
      id: i + 1,
      tag: "CUSTOM PAGE",
      title,
      readSeconds,
      content: body
    };
  });
}

function openPagesModal() {
  els.pagesTextarea.value = serializePagesToText(state.pages);
  els.pagesModal.classList.remove("hidden");
  els.pagesTextarea.focus();
}

function closePagesModal() {
  els.pagesModal.classList.add("hidden");
}

els.btnPages.addEventListener("click", openPagesModal);
els.btnSummaryPages.addEventListener("click", openPagesModal);
els.btnClosePages.addEventListener("click", closePagesModal);
els.btnCancelPages.addEventListener("click", closePagesModal);

els.btnResetDefaultPages.addEventListener("click", () => {
  els.pagesTextarea.value = serializePagesToText(DEFAULT_PAGES);
});

els.btnSavePages.addEventListener("click", () => {
  const parsed = parseTextToPages(els.pagesTextarea.value);
  if (parsed.length === 0) return;
  state.pages = parsed;
  saveStoredPages(parsed);
  closePagesModal();
  resetGame();
});

// Keep canvas crisp on resize & orientation changes
const canvasWrapEl = document.getElementById("canvasWrap");
if (window.ResizeObserver && canvasWrapEl) {
  new ResizeObserver(() => syncCanvasViewport()).observe(canvasWrapEl);
}
window.addEventListener("resize", syncCanvasViewport);
window.addEventListener("orientationchange", () => setTimeout(syncCanvasViewport, 120));

// Boot!
syncCanvasViewport();
resetGame();
requestAnimationFrame(tick);
