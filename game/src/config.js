// Every tuning number and colour in one place. The playfield is a fixed 1280x480 logical
// area — the same size as the screenshots — so the frame a screenshot takes is the frame
// the player sees, with no letterboxing. The renderer scales it to the window.

export const FIELD = { width: 1280, height: 480 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** A match lasts two minutes of play. */
export const MATCH_SECONDS = 120;

/** The pitch rectangle, in logical coordinates. */
export const PITCH = { x: 40, y: 64, width: 1200, height: 392 };

/** The goal mouths: centred on the pitch's middle line. */
export const GOAL = { halfHeight: 52, depth: 26 };

/** The HUD strip at the top and the controls strip at the bottom. */
export const BANDS = { hud: 56, pitchBottom: 456, controls: 480 };

export const BALL = { r: 9, maxSpeed: 780 };

export const PLAYER = { r: 14, speed: 235, aiSpeed: 205, kick: 420, shoot: 640 };

export const TEAMS = {
  home: { name: 'Strikers', short: 'STR', color: '#19a7a0', dark: '#0e6f6a', light: '#7fe0d8', attack: 1 },
  away: { name: 'Embers', short: 'EMB', color: '#e2603f', dark: '#a03a20', light: '#ffb08a', attack: -1 },
};

/** Kickoff formation: [x, y] for captain, midfielder, keeper, per team. The home
 *  captain stands close to the ball: the Strikers kick off, so he wins it. The
 *  away team stays outside the centre circle, as at a real kickoff. */
export const FORMATION = {
  home: [
    { x: 600, y: 260 },
    { x: 420, y: 170 },
    { x: 46, y: 260 },
  ],
  away: [
    { x: 800, y: 260 },
    { x: 900, y: 350 },
    { x: 1234, y: 260 },
  ],
};

export const PALETTE = {
  backdrop: '#1a1430',
  skyTop: '#2b1d5e',
  skyMid: '#c95f3d',
  skyLow: '#f2a65e',
  sun: '#ffd98a',
  standFar: '#241a4a',
  standNear: '#1c1438',
  pitchA: '#3f9e4d',
  pitchB: '#379144',
  line: 'rgba(255,255,255,0.85)',
  chalk: 'rgba(255,255,255,0.55)',
  hud: '#14101f',
  hudEdge: '#e8b64c',
  panel: '#1d1830',
  panelEdge: '#e8b64c',
  text: '#f6efdd',
  muted: '#b9aec4',
  gold: '#e8b64c',
  ball: '#f8f4e8',
  ballShadow: 'rgba(0,0,0,0.35)',
  banner: '#e8b64c',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';
