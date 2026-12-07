// The screenshot scenes behind ?shot=start|play|goal|end. Each one is a state the
// real game reaches, rendered by the game's own code, and the same seed always gives
// the same frame. The clock is frozen at a fixed moment, so the players and the ball
// sit still for the camera.
//
// start: kickoff — 0 : 0, clock 2:00, both teams in formation.
// play: open play — the captain dribbled up the pitch and shot at the far corner.
// goal: a goal just scored — the ball in the net, the GOAL banner up, 1 : 0.
// end: full time — the final panel over a 2 : 1 win.

import { SCREEN_END, SCREEN_PLAY } from './world.js';

const SHOT_TIME = 2.5;

function stepFor(world, seconds) {
  for (let i = 0; i < Math.ceil(seconds * 60); i += 1) world.step(1 / 60);
}

/**
 * Set `world` to the named scene (start, play, goal or end; any other name is start)
 * and return the screen to draw over it.
 */
export function stageShot(name, world) {
  world.reset();
  world.start();
  if (name === 'play') {
    // Dribble up the pitch, go around the containing defender, then shoot
    // at the far bottom corner.
    world.setKeys({ right: true });
    stepFor(world, 0.9);
    world.setKeys({ right: true, up: true });
    stepFor(world, 0.5);
    world.setKeys({});
    world.click(1240, 300);
    stepFor(world, 0.35);
    world.state.time = SHOT_TIME;
    return { screen: SCREEN_PLAY };
  }
  if (name === 'goal') {
    // A point-blank shot to the top corner: the ball beats the keeper through
    // the real kick and goal rules, and the celebration banner is up.
    const ball = world.state.ball;
    const captain = world.state.players[0];
    ball.x = 1080;
    ball.y = 260;
    ball.vx = 0;
    ball.vy = 0;
    captain.x = 1052;
    captain.y = 260;
    captain.vx = 0;
    captain.vy = 0;
    world.click(1240, 225);
    for (let i = 0; i < 120; i += 1) {
      world.step(1 / 60);
      if (world.state.goalBanner > 0) break;
    }
    world.state.goalBanner = SHOT_TIME;
    world.state.time = SHOT_TIME;
    return { screen: SCREEN_PLAY };
  }
  if (name === 'end') {
    // The last seconds of a 2 : 1 win, played out to the final whistle.
    world.state.scoreHome = 2;
    world.state.scoreAway = 1;
    world.state.clock = 0.2;
    for (let i = 0; i < 60; i += 1) {
      world.step(1 / 60);
      if (world.state.screen === SCREEN_END) break;
    }
    world.state.time = SHOT_TIME;
    return { screen: SCREEN_END };
  }
  // start (the cover): kickoff, 0 : 0, clock 2:00.
  world.state.time = SHOT_TIME;
  return { screen: SCREEN_PLAY };
}
