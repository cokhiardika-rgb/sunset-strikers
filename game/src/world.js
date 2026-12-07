// The game's rules and state, with no drawing and no browser in it: two 3-player teams,
// a ball with real physics, a two-minute clock, goals, kickoffs and a full-time result.
// step() advances the world by one fixed step; shoot() kicks the ball toward a point;
// click() on the pitch shoots toward that point. Events come back as bit flags so the
// caller can react (sounds, announcements) without the world knowing about sound.

import { BALL, FIELD, FORMATION, GOAL, MATCH_SECONDS, PITCH, PLAYER, STEP, TEAMS } from './config.js';

export const EVENT_GOAL = 1;
export const EVENT_KICK = 2;
export const EVENT_WHISTLE = 4;
export const EVENT_END = 8;

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_END = 'end';

const GOAL_PAUSE = 2.5;

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

function makePlayer(team, index, x, y) {
  return {
    team,
    index,
    x,
    y,
    vx: 0,
    vy: 0,
    homeX: x,
    homeY: y,
    kickCooldown: 0,
    celebrate: 0,
  };
}

export function createWorld(random) {
  // Fixed scenery dressing, drawn from the seed: crowd dots in the stands.
  const crowd = [];
  for (let i = 0; i < 260; i += 1) {
    crowd.push({
      x: 30 + random() * (FIELD.width - 60),
      y: 8 + random() * 40,
      c: random(),
      s: 0.6 + random() * 1.1,
    });
  }

  const state = {
    screen: SCREEN_TITLE,
    time: 0,
    clock: MATCH_SECONDS,
    scoreHome: 0,
    scoreAway: 0,
    goalBanner: 0,
    goalText: '',
    ticker: 'Welcome to Sunset Strikers. First to the final whistle wins.',
    players: [],
    ball: { x: 640, y: 260, vx: 0, vy: 0 },
    // Who has the ball: the player who last kicked or trapped it. A challenger
    // cannot just run into a dribbled ball and own it — a fast ball deflects
    // off them instead, and only a slow ball can be trapped.
    owner: null,
    // The keeper reacts to where the ball was a quarter of a second ago, like a
    // human: a hard shot to the corner beats a keeper who stands on the ball's line.
    ballYHist: [],
    controlled: 0,
    keys: {},
    mouse: null,
    crowd,
  };

  function placeFormation() {
    state.players = [];
    for (let i = 0; i < 3; i += 1) {
      const f = FORMATION.home[i];
      state.players.push(makePlayer('home', i, f.x, f.y));
    }
    for (let i = 0; i < 3; i += 1) {
      const f = FORMATION.away[i];
      state.players.push(makePlayer('away', i, f.x, f.y));
    }
    state.ball.x = 640;
    state.ball.y = 260;
    state.ball.vx = 0;
    state.ball.vy = 0;
    state.owner = null;
    state.controlled = 0;
  }

  function reset() {
    state.screen = SCREEN_TITLE;
    state.time = 0;
    state.clock = MATCH_SECONDS;
    state.scoreHome = 0;
    state.scoreAway = 0;
    state.goalBanner = 0;
    state.goalText = '';
    state.ticker = 'Welcome to Sunset Strikers. First to the final whistle wins.';
    state.keys = {};
    state.mouse = null;
    state.owner = null;
    state.ballYHist = [];
    placeFormation();
  }

  function start() {
    state.screen = SCREEN_PLAY;
    state.ticker = 'Kick off! Move with WASD or arrows, Space or click to shoot.';
  }

  function nearestToBall(team) {
    let best = null;
    let bestD = Infinity;
    for (const p of state.players) {
      if (p.team !== team) continue;
      const d = Math.hypot(p.x - state.ball.x, p.y - state.ball.y);
      if (d < bestD) {
        bestD = d;
        best = p;
      }
    }
    return best;
  }

  function kickBall(p, tx, ty, power) {
    const dx = tx - state.ball.x;
    const dy = ty - state.ball.y;
    const d = Math.hypot(dx, dy) || 1;
    const speed = Math.min(power, BALL.maxSpeed);
    state.ball.vx = (dx / d) * speed;
    state.ball.vy = (dy / d) * speed;
    p.kickCooldown = 0.45;
    state.owner = p;
    return EVENT_KICK;
  }

  function shootToward(p) {
    // Aim at the mouse point when the pointer is on the pitch, else at the
    // opponent's goal mouth.
    const goalX = p.team === 'home' ? PITCH.x + PITCH.width : PITCH.x;
    const goalY = PITCH.y + PITCH.height / 2;
    const tx = state.mouse && state.mouse.y > PITCH.y ? state.mouse.x : goalX;
    const ty = state.mouse && state.mouse.y > PITCH.y ? state.mouse.y : goalY + (p.y - goalY) * 0.2;
    return kickBall(p, tx, ty, PLAYER.shoot);
  }

  function goalScored(team) {
    if (team === 'home') state.scoreHome += 1;
    else state.scoreAway += 1;
    const name = team === 'home' ? TEAMS.home.name : TEAMS.away.name;
    state.goalText = `GOAL! ${name} score — ${state.scoreHome} : ${state.scoreAway}`;
    state.ticker = state.goalText;
    state.goalBanner = GOAL_PAUSE;
    for (const p of state.players) if (p.team === team) p.celebrate = GOAL_PAUSE;
    return EVENT_GOAL;
  }

  function endMatch() {
    state.screen = SCREEN_END;
    state.goalBanner = 0;
    const h = state.scoreHome;
    const a = state.scoreAway;
    state.ticker =
      h > a ? `Full time — the Strikers win ${h} : ${a}!` : a > h ? `Full time — the Embers win ${a} : ${h}.` : `Full time — a ${h} : ${a} draw.`;
    return EVENT_WHISTLE | EVENT_END;
  }

  function movePlayer(p, tx, ty, speed, dt) {
    const dx = tx - p.x;
    const dy = ty - p.y;
    const d = Math.hypot(dx, dy);
    if (d < 2) {
      p.vx = 0;
      p.vy = 0;
      return;
    }
    const v = Math.min(speed, (d / dt) * 0.6);
    p.vx = (dx / d) * v;
    p.vy = (dy / d) * v;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
  }

  function aiThink(p, dt) {
    const ball = state.ball;
    const team = TEAMS[p.team];
    const myGoalX = p.team === 'home' ? PITCH.x : PITCH.x + PITCH.width;
    const oppGoalX = p.team === 'home' ? PITCH.x + PITCH.width : PITCH.x;
    const midY = PITCH.y + PITCH.height / 2;
    const ballSpeed = Math.hypot(ball.vx, ball.vy);

    if (p.index === 2) {
      // Keeper: shuffle along the goal line tracking where the ball was a
      // quarter of a second ago — a human reaction time, so a hard shot to
      // the corner beats a keeper standing on the ball's line — and step out
      // to clear a slow ball that comes close. The keeper stands on the line
      // itself (6px in front), not 26px out in the shooting lane.
      const tx = myGoalX + (p.team === 'home' ? 6 : -6);
      const delayedY = state.ballYHist.length > 0 ? state.ballYHist[0] : ball.y;
      const ty = clamp(delayedY, midY - GOAL.halfHeight + 8, midY + GOAL.halfHeight - 8);
      const close = Math.abs(ball.x - myGoalX) < 260 && ballSpeed < 300;
      movePlayer(p, close ? ball.x * 0.25 + tx * 0.75 : tx, ty, PLAYER.aiSpeed, dt);
      if (Math.hypot(p.x - ball.x, p.y - ball.y) < PLAYER.r + BALL.r + 4 && p.kickCooldown <= 0) {
        kickBall(p, ball.x + (ball.x - myGoalX) * 0.6, midY + (ball.y - midY) * 0.5, PLAYER.kick);
      }
      return;
    }

    const nearest = nearestToBall(p.team);
    const chasing = nearest === p;
    if (chasing) {
      // Chase, but stay goal-side: run to a spot between the ball and your own
      // goal and contain the carrier there, instead of charging head-on into a
      // dribbled ball and winning it on contact. Only a slow loose ball is run
      // down directly, to win it.
      const loose = ballSpeed < 120 && state.owner === null;
      const goalSide = p.team === 'home' ? -1 : 1;
      const tx = loose ? ball.x : ball.x + goalSide * 80;
      const ty = loose ? ball.y : ball.y;
      movePlayer(p, tx, ty, PLAYER.aiSpeed * 0.95, dt);
      const distGoal = Math.hypot(ball.x - oppGoalX, ball.y - midY);
      if (Math.hypot(p.x - ball.x, p.y - ball.y) < PLAYER.r + BALL.r + 4 && p.kickCooldown <= 0) {
        if (distGoal < 200 && ballSpeed < 500) {
          const keeper = state.players.find((q) => q.team !== p.team && q.index === 2);
          const farCorner = keeper && keeper.y > midY ? midY - 38 : midY + 38;
          kickBall(p, oppGoalX, farCorner, PLAYER.shoot);
        } else {
          kickBall(p, ball.x + (oppGoalX - ball.x) * 0.2, ball.y + (midY - ball.y) * 0.2, PLAYER.kick);
        }
      }
    } else {
      // Support: hold a formation spot shifted toward the ball.
      const lane = p.index === 0 ? 0.5 : 0.25;
      const tx = clamp(p.homeX + (ball.x - p.homeX) * lane, PITCH.x + 30, PITCH.x + PITCH.width - 30);
      const ty = clamp(p.homeY + (ball.y - p.homeY) * lane, PITCH.y + 30, PITCH.y + PITCH.height - 30);
      movePlayer(p, tx, ty, PLAYER.aiSpeed * 0.85, dt);
    }
  }

  function stepPlayerBall(p) {
    const ball = state.ball;
    const dx = ball.x - p.x;
    const dy = ball.y - p.y;
    const d = Math.hypot(dx, dy);
    const min = PLAYER.r + BALL.r;
    if (d >= min || d < 0.01) return;
    const nx = dx / d;
    const ny = dy / d;
    const vn = ball.vx * nx + ball.vy * ny;
    const speed = Math.hypot(ball.vx, ball.vy);
    if (vn > 300) {
      // The ball is flying away from the player (a kick or a hard shot): let
      // it go, so a shot is never trapped by the shooter or the keeper's
      // clearance. Anything slower is handled below, every step, so the ball
      // can never sink deep into a player and be ejected past them.
      return;
    }
    // Push the ball out to the circle's edge, on the side it came from.
    ball.x = p.x + nx * min;
    ball.y = p.y + ny * min;
    const along = p.vx * nx + p.vy * ny;
    const perp = -p.vx * ny + p.vy * nx;
    if (state.owner === p) {
      // The owner dribbling: the ball moves with the player, glued to their
      // feet just ahead of them in the direction they run, so turning carries
      // the ball around with them.
      const pv = Math.hypot(p.vx, p.vy);
      if (pv > 0) {
        ball.vx = p.vx * 0.98;
        ball.vy = p.vy * 0.98;
        ball.x = p.x + (p.vx / pv) * min;
        ball.y = p.y + (p.vy / pv) * min;
      } else {
        ball.vx *= 0.2;
        ball.vy *= 0.2;
      }
    } else if (speed > 150) {
      // A challenger meeting a fast ball: it deflects off them and stays
      // loose, instead of being won on contact.
      if (vn < 0) {
        ball.vx -= 1.6 * vn * nx;
        ball.vy -= 1.6 * vn * ny;
      }
      state.owner = null;
    } else {
      // A slow ball: the first touch traps it, and this player owns it now.
      ball.vx *= 0.2;
      ball.vy *= 0.2;
      state.owner = p;
    }
  }

  function stepBall(dt) {
    const ball = state.ball;
    ball.x += ball.vx * dt;
    ball.y += ball.vy * dt;
    const damp = Math.exp(-0.9 * dt);
    ball.vx *= damp;
    ball.vy *= damp;
    if (Math.hypot(ball.vx, ball.vy) < 4) {
      ball.vx = 0;
      ball.vy = 0;
    }
    const top = PITCH.y + BALL.r;
    const bottom = PITCH.y + PITCH.height - BALL.r;
    const midY = PITCH.y + PITCH.height / 2;
    if (ball.y < top) {
      ball.y = top;
      ball.vy = Math.abs(ball.vy) * 0.7;
    }
    if (ball.y > bottom) {
      ball.y = bottom;
      ball.vy = -Math.abs(ball.vy) * 0.7;
    }
    const inMouth = Math.abs(ball.y - midY) < GOAL.halfHeight - BALL.r;
    if (!inMouth) {
      if (ball.x < PITCH.x + BALL.r) {
        ball.x = PITCH.x + BALL.r;
        ball.vx = Math.abs(ball.vx) * 0.7;
      }
      if (ball.x > PITCH.x + PITCH.width - BALL.r) {
        ball.x = PITCH.x + PITCH.width - BALL.r;
        ball.vx = -Math.abs(ball.vx) * 0.7;
      }
    }
    // Goals: the ball crossed a goal line inside the mouth.
    if (ball.x < PITCH.x - GOAL.depth) return goalScored('away');
    if (ball.x > PITCH.x + PITCH.width + GOAL.depth) return goalScored('home');
    return 0;
  }

  function step(dt) {
    if (state.screen !== SCREEN_PLAY) return 0;
    state.time += dt;
    state.ballYHist.push(state.ball.y);
    if (state.ballYHist.length > 15) state.ballYHist.shift();
    let events = 0;
    if (state.goalBanner > 0) {
      state.goalBanner -= dt;
      for (const p of state.players) if (p.celebrate > 0) p.celebrate -= dt;
      if (state.goalBanner <= 0) {
        state.goalBanner = 0;
        placeFormation();
        state.ticker = 'Kick off again — the match is back on.';
      }
      // The clock and the players pause for the celebration.
      return events;
    }
    state.clock -= dt;
    if (state.clock <= 0) {
      state.clock = 0;
      return endMatch();
    }

    // The controlled home player follows the keys; auto-switch to the home
    // player nearest the ball when the ball changes hands.
    const controlled = state.players[state.controlled];
    const nearest = nearestToBall('home');
    if (nearest && nearest.index !== state.controlled && Math.hypot(nearest.x - state.ball.x, nearest.y - state.ball.y) < 60) {
      state.controlled = nearest.index;
    }
    const keys = state.keys;
    let mx = 0;
    let my = 0;
    if (keys.left) mx -= 1;
    if (keys.right) mx += 1;
    if (keys.up) my -= 1;
    if (keys.down) my += 1;
    if (mx !== 0 || my !== 0) {
      const len = Math.hypot(mx, my);
      controlled.x = clamp(controlled.x + (mx / len) * PLAYER.speed * dt, PITCH.x + PLAYER.r, PITCH.x + PITCH.width - PLAYER.r);
      controlled.y = clamp(controlled.y + (my / len) * PLAYER.speed * dt, PITCH.y + PLAYER.r, PITCH.y + PITCH.height - PLAYER.r);
      controlled.vx = (mx / len) * PLAYER.speed;
      controlled.vy = (my / len) * PLAYER.speed;
    } else {
      controlled.vx = 0;
      controlled.vy = 0;
    }

    for (const p of state.players) {
      if (p.kickCooldown > 0) p.kickCooldown -= dt;
      if (p.team === 'home' && p.index === state.controlled) continue;
      aiThink(p, dt);
      p.x = clamp(p.x, PITCH.x + PLAYER.r * 0.4, PITCH.x + PITCH.width - PLAYER.r * 0.4);
      p.y = clamp(p.y, PITCH.y + PLAYER.r * 0.4, PITCH.y + PITCH.height - PLAYER.r * 0.4);
    }

    // The owner's dribble: while the ball is owned, close, and not just kicked,
    // it stays glued to the owner's feet, so turning carries it around with them.
    const owner = state.owner;
    if (owner && owner.kickCooldown <= 0) {
      const od = Math.hypot(state.ball.x - owner.x, state.ball.y - owner.y);
      if (od < 45) {
        const pv = Math.hypot(owner.vx, owner.vy);
        const mx = pv > 0 ? owner.vx / pv : (state.ball.x - owner.x) / (od || 1);
        const my = pv > 0 ? owner.vy / pv : (state.ball.y - owner.y) / (od || 1);
        state.ball.x = owner.x + mx * (PLAYER.r + BALL.r);
        state.ball.y = owner.y + my * (PLAYER.r + BALL.r);
        state.ball.vx = owner.vx;
        state.ball.vy = owner.vy;
      }
    }

    for (const p of state.players) stepPlayerBall(p);
    events |= stepBall(dt);
    return events;
  }

  /** Click on the pitch: shoot toward that point. Anywhere else: nothing. */
  function click(x, y) {
    if (state.screen !== SCREEN_PLAY) return 0;
    if (state.goalBanner > 0) return 0;
    if (y < PITCH.y || y > PITCH.y + PITCH.height) return 0;
    const p = state.players[state.controlled];
    if (p.kickCooldown > 0) return 0;
    if (Math.hypot(p.x - state.ball.x, p.y - state.ball.y) > PLAYER.r + BALL.r + 12) return 0;
    state.mouse = { x, y };
    return kickBall(p, x, y, PLAYER.shoot);
  }

  /** Space / Enter: shoot at the opponent's goal. */
  function shoot() {
    if (state.screen !== SCREEN_PLAY) return 0;
    if (state.goalBanner > 0) return 0;
    const p = state.players[state.controlled];
    if (p.kickCooldown > 0) return 0;
    if (Math.hypot(p.x - state.ball.x, p.y - state.ball.y) > PLAYER.r + BALL.r + 12) return 0;
    state.mouse = null;
    return shootToward(p);
  }

  function setKeys(keys) {
    state.keys = keys;
  }

  function setMouse(x, y) {
    state.mouse = x === null || x === undefined ? null : { x, y };
  }

  reset();
  return {
    state,
    reset,
    start,
    step,
    click,
    shoot,
    setKeys,
    setMouse,
    placeFormation,
  };
}
