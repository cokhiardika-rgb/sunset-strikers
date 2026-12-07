// Paints the world on a canvas: a golden-hour sky over the stands, a striped pitch
// with two goals, two teams of three, the ball, and the scoreboard with its clock.
// The playfield is a fixed 1280x480 logical area; the renderer scales it to the
// window, so the frame a screenshot takes is the frame the player sees.

import { BALL, BANDS, FIELD, GOAL, PALETTE, PITCH, PLAYER, TEAMS } from './config.js';
import { SCREEN_END, SCREEN_PLAY, SCREEN_TITLE } from './world.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');

  function fit() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(canvas.clientWidth * dpr);
    canvas.height = Math.floor(canvas.clientHeight * dpr);
  }

  function scale() {
    const s = Math.min(canvas.width / FIELD.width, canvas.height / FIELD.height);
    const ox = (canvas.width - FIELD.width * s) / 2;
    const oy = (canvas.height - FIELD.height * s) / 2;
    return { s, ox, oy };
  }

  /** Convert a client point to logical coordinates. */
  function toLogical(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const { s, ox, oy } = scale();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    return {
      x: ((clientX - rect.left) * dpr - ox) / s,
      y: ((clientY - rect.top) * dpr - oy) / s,
    };
  }

  function drawSky(state) {
    const g = ctx.createLinearGradient(0, 0, 0, BANDS.hud);
    g.addColorStop(0, PALETTE.skyTop);
    g.addColorStop(0.55, PALETTE.skyMid);
    g.addColorStop(1, PALETTE.skyLow);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, FIELD.width, BANDS.hud);
    // Low sun over the stands.
    ctx.fillStyle = PALETTE.sun;
    ctx.beginPath();
    ctx.arc(1080, 34, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,217,138,0.25)';
    ctx.beginPath();
    ctx.arc(1080, 34, 30, 0, Math.PI * 2);
    ctx.fill();
    // The crowd: seeded dots in the stands.
    for (const c of state.crowd) {
      ctx.fillStyle = c.c < 0.33 ? '#e8b64c' : c.c < 0.66 ? '#7fe0d8' : '#f6efdd';
      ctx.globalAlpha = 0.5 + c.s * 0.4;
      ctx.fillRect(c.x, c.y, 3 * c.s, 3 * c.s);
    }
    ctx.globalAlpha = 1;
  }

  function drawPitch() {
    // Striped grass.
    const stripes = 12;
    const sw = PITCH.width / stripes;
    for (let i = 0; i < stripes; i += 1) {
      ctx.fillStyle = i % 2 === 0 ? PALETTE.pitchA : PALETTE.pitchB;
      ctx.fillRect(PITCH.x + i * sw, PITCH.y, sw + 1, PITCH.height);
    }
    ctx.strokeStyle = PALETTE.line;
    ctx.lineWidth = 2;
    ctx.strokeRect(PITCH.x, PITCH.y, PITCH.width, PITCH.height);
    // Halfway line and centre circle.
    ctx.beginPath();
    ctx.moveTo(PITCH.x + PITCH.width / 2, PITCH.y);
    ctx.lineTo(PITCH.x + PITCH.width / 2, PITCH.y + PITCH.height);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(PITCH.x + PITCH.width / 2, PITCH.y + PITCH.height / 2, 62, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = PALETTE.line;
    ctx.beginPath();
    ctx.arc(PITCH.x + PITCH.width / 2, PITCH.y + PITCH.height / 2, 4, 0, Math.PI * 2);
    ctx.fill();
    // Penalty boxes.
    ctx.strokeRect(PITCH.x, PITCH.y + 96, 130, 200);
    ctx.strokeRect(PITCH.x + PITCH.width - 130, PITCH.y + 96, 130, 200);
    // Corner arcs.
    ctx.beginPath();
    ctx.arc(PITCH.x, PITCH.y, 18, 0, Math.PI / 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(PITCH.x + PITCH.width, PITCH.y, 18, Math.PI / 2, Math.PI);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(PITCH.x, PITCH.y + PITCH.height, 18, -Math.PI / 2, 0);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(PITCH.x + PITCH.width, PITCH.y + PITCH.height, 18, Math.PI, Math.PI * 1.5);
    ctx.stroke();
    // Goals: white posts and a net behind each mouth.
    const midY = PITCH.y + PITCH.height / 2;
    for (const side of [0, 1]) {
      const gx = side === 0 ? PITCH.x : PITCH.x + PITCH.width;
      const dir = side === 0 ? -1 : 1;
      ctx.fillStyle = 'rgba(255,255,255,0.16)';
      ctx.fillRect(Math.min(gx, gx + dir * GOAL.depth), midY - GOAL.halfHeight, GOAL.depth, GOAL.halfHeight * 2);
      ctx.strokeStyle = 'rgba(255,255,255,0.35)';
      ctx.lineWidth = 1;
      for (let i = 1; i < 4; i += 1) {
        ctx.beginPath();
        ctx.moveTo(gx + dir * (GOAL.depth * i) / 4, midY - GOAL.halfHeight);
        ctx.lineTo(gx + dir * (GOAL.depth * i) / 4, midY + GOAL.halfHeight);
        ctx.stroke();
      }
      for (let i = 1; i < 5; i += 1) {
        ctx.beginPath();
        ctx.moveTo(gx, midY - GOAL.halfHeight + (GOAL.halfHeight * 2 * i) / 5);
        ctx.lineTo(gx + dir * GOAL.depth, midY - GOAL.halfHeight + (GOAL.halfHeight * 2 * i) / 5);
        ctx.stroke();
      }
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(gx, midY - GOAL.halfHeight);
      ctx.lineTo(gx, midY + GOAL.halfHeight);
      ctx.stroke();
    }
  }

  function drawPlayer(p, state) {
    const team = TEAMS[p.team];
    const controlled = p.team === 'home' && p.index === state.controlled && state.screen === SCREEN_PLAY;
    // Shadow.
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath();
    ctx.ellipse(p.x + 2, p.y + PLAYER.r - 2, PLAYER.r, PLAYER.r * 0.35, 0, 0, Math.PI * 2);
    ctx.fill();
    // Ring for the player you control.
    if (controlled) {
      ctx.strokeStyle = PALETTE.gold;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(p.x, p.y, PLAYER.r + 5, 0, Math.PI * 2);
      ctx.stroke();
    }
    const bounce = p.celebrate > 0 ? -Math.abs(Math.sin(p.celebrate * 8)) * 8 : 0;
    ctx.fillStyle = team.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y + bounce, PLAYER.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = team.dark;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 15px ' + 'system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(p.index + 1), p.x, p.y + bounce + 0.5);
    // Facing tick.
    const fx = p.vx !== 0 || p.vy !== 0 ? p.vx : (p.team === 'home' ? 1 : -1);
    const fy = p.vx !== 0 || p.vy !== 0 ? p.vy : 0;
    const fl = Math.hypot(fx, fy) || 1;
    ctx.strokeStyle = team.dark;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(p.x, p.y + bounce);
    ctx.lineTo(p.x + (fx / fl) * (PLAYER.r + 5), p.y + bounce + (fy / fl) * (PLAYER.r + 5));
    ctx.stroke();
  }

  function drawBall(state) {
    const b = state.ball;
    ctx.fillStyle = PALETTE.ballShadow;
    ctx.beginPath();
    ctx.ellipse(b.x + 3, b.y + BALL.r - 1, BALL.r, BALL.r * 0.4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.ball;
    ctx.beginPath();
    ctx.arc(b.x, b.y, BALL.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#2b2b2b';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = '#2b2b2b';
    ctx.beginPath();
    ctx.arc(b.x - 2, b.y - 1, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(b.x + 3.5, b.y + 3, 1.8, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawHud(state) {
    ctx.fillStyle = PALETTE.hud;
    ctx.fillRect(0, 0, FIELD.width, BANDS.hud);
    ctx.fillStyle = PALETTE.hudEdge;
    ctx.fillRect(0, BANDS.hud - 2, FIELD.width, 2);
    ctx.textBaseline = 'middle';
    // Home side.
    ctx.fillStyle = TEAMS.home.color;
    roundRect(ctx, 24, 10, 150, 36, 8);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('STRIKERS', 99, 29);
    // Away side.
    ctx.fillStyle = TEAMS.away.color;
    roundRect(ctx, 1106, 10, 150, 36, 8);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.fillText('EMBERS', 1181, 29);
    // Score (left of centre) and clock (right of centre).
    ctx.fillStyle = PALETTE.text;
    ctx.font = 'bold 30px system-ui, sans-serif';
    ctx.fillText(`${state.scoreHome} : ${state.scoreAway}`, 540, 28);
    const secs = Math.max(0, Math.ceil(state.clock));
    const mm = String(Math.floor(secs / 60)).padStart(1, '0');
    const ss = String(secs % 60).padStart(2, '0');
    ctx.font = 'bold 26px system-ui, sans-serif';
    ctx.fillStyle = PALETTE.gold;
    ctx.fillText(`${mm}:${ss}`, 740, 28);
    ctx.font = '13px system-ui, sans-serif';
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText('SUNSET STRIKERS · GOLDEN HOUR DERBY', 640, 47);
    // Ticker line under the pitch.
    ctx.fillStyle = PALETTE.text;
    ctx.font = '15px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(state.ticker, 48, 470);
    ctx.textAlign = 'right';
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText('WASD / arrows move · Space or click to shoot · R restart', 1232, 470);
    ctx.textAlign = 'center';
  }

  function drawBanner(state) {
    if (state.goalBanner <= 0) return;
    ctx.fillStyle = 'rgba(20,16,31,0.55)';
    ctx.fillRect(0, 150, FIELD.width, 110);
    ctx.fillStyle = PALETTE.banner;
    ctx.font = 'bold 52px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(state.goalText, 640, 205);
  }

  function drawTitle(state) {
    ctx.fillStyle = 'rgba(20,16,31,0.62)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.fillStyle = PALETTE.panel;
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 3;
    roundRect(ctx, 340, 110, 600, 250, 16);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = PALETTE.gold;
    ctx.font = 'bold 54px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('SUNSET STRIKERS', 640, 168);
    ctx.fillStyle = PALETTE.text;
    ctx.font = '20px system-ui, sans-serif';
    ctx.fillText('A golden-hour derby — three a side, two minutes,', 640, 216);
    ctx.fillText('one ball, and a match that has to end.', 640, 242);
    ctx.fillStyle = TEAMS.home.color;
    ctx.font = 'bold 18px system-ui, sans-serif';
    ctx.fillText('You are the Strikers (teal) — gold ring marks your player.', 640, 282);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = '16px system-ui, sans-serif';
    ctx.fillText('WASD / arrows to move · Space or click to shoot · R to restart', 640, 316);
    ctx.fillStyle = PALETTE.gold;
    ctx.font = 'bold 18px system-ui, sans-serif';
    ctx.fillText('Click or press Space to kick off', 640, 342);
  }

  function drawEnd(state) {
    ctx.fillStyle = 'rgba(20,16,31,0.62)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.fillStyle = PALETTE.panel;
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 3;
    roundRect(ctx, 360, 120, 560, 230, 16);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = PALETTE.gold;
    ctx.font = 'bold 44px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('FULL TIME', 640, 172);
    ctx.fillStyle = PALETTE.text;
    ctx.font = 'bold 34px system-ui, sans-serif';
    ctx.fillText(`Strikers ${state.scoreHome} : ${state.scoreAway} Embers`, 640, 228);
    ctx.font = '19px system-ui, sans-serif';
    const result =
      state.scoreHome > state.scoreAway
        ? 'The Strikers take the derby at golden hour.'
        : state.scoreAway > state.scoreHome
          ? 'The Embers steal it at the death.'
          : 'Honours even under the setting sun.';
    ctx.fillText(result, 640, 268);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = '16px system-ui, sans-serif';
    ctx.fillText('Press R or click to play again', 640, 312);
  }

  function draw(state, screen) {
    fit();
    const { s, ox, oy } = scale();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = PALETTE.backdrop;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(s, 0, 0, s, ox, oy);
    drawSky(state);
    drawPitch();
    for (const p of state.players) drawPlayer(p, state);
    drawBall(state);
    drawHud(state);
    drawBanner(state);
    if (screen === SCREEN_TITLE) drawTitle(state);
    if (screen === SCREEN_END) drawEnd(state);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
  }

  return { draw, toLogical };
}
