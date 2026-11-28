import assert from "node:assert/strict";
import test from "node:test";
import { checkCube, initialCube, openPorts, rotateTile, swapTiles } from "../lib/circuit-forge/cube.ts";
import { calculateReward, clockReading, parseProfile, profileSummary, startClock, togglePause } from "../lib/circuit-forge/session.ts";

test("custom timers use the selected duration while Relaxed keeps only elapsed time", () => {
  assert.deepEqual(clockReading(startClock(100, "custom", 5, 8), 60_100), { elapsed: 60_000, remaining: 240_000 });
  assert.deepEqual(clockReading(startClock(100, "relaxed", 5, 8), 60_100), { elapsed: 60_000, remaining: null });
});

test("pausing freezes elapsed time and charges ten seconds in Exam", () => {
  const exam = startClock(0, "exam", 5, 8);
  const paused = togglePause(exam, 50_000, "exam");
  assert.deepEqual(clockReading(paused, 90_000), { elapsed: 50_000, remaining: 420_000 });
  const resumed = togglePause(paused, 90_000, "exam");
  assert.deepEqual(clockReading(resumed, 100_000), { elapsed: 60_000, remaining: 410_000 });
  assert.equal(togglePause(exam, 50_000, "standard"), exam);
  const expired = togglePause(exam, 475_000, "exam");
  assert.equal(expired.pausedAt, null);
  assert.equal(clockReading(expired, 475_000).remaining, 0);
});

test("Speedrun awards an early bonus and timeout ends scoring", () => {
  const speedrun = startClock(0, "speedrun", 5, 8);
  assert.deepEqual(calculateReward(speedrun, 30_000, "speedrun"), { experience: 100, coins: 35 });
  assert.deepEqual(calculateReward(speedrun, 479_000, "speedrun"), { experience: 100, coins: 20 });
  assert.deepEqual(calculateReward(speedrun, 480_000, "speedrun"), { experience: 0, coins: 0 });
});

test("local reward storage bounds malformed or oversized input", () => {
  const saved = '{"light-the-led":{"experience":100,"coins":25},"wrong":{"experience":900,"coins":900},"__proto__":{"experience":100,"coins":25}}';
  assert.deepEqual(profileSummary(parseProfile(saved)), { completed: 1, coins: 25, experience: 100, rank: "Builder" });
  assert.deepEqual(parseProfile("not-json"), {});
  assert.deepEqual(parseProfile(" ".repeat(6001)), {});
  assert.equal(Object.prototype.coins, undefined);
});

test("Circuit Cube starts disconnected and rotation updates the module ports", () => {
  assert.equal(checkCube(initialCube, true).linked, false);
  assert.deepEqual(openPorts(initialCube[0]), [3]);
  assert.deepEqual(openPorts(rotateTile(initialCube, 0)[0]), [0]);
  assert.equal(swapTiles(initialCube, 8, 0), initialCube);
});

test("Circuit Cube routes power through input and logic and honours LOW", () => {
  const block = (id) => ({ id, turns: 0 });
  const board = [block("power"), block("trace"), null, null, block("input"), block("relay"), null, block("output"), block("logic")];
  assert.deepEqual(checkCube(board, true), { path: [0, 1, 4, 5, 8, 7], linked: true, output: true, reached: 6 });
  assert.equal(checkCube(board, false).output, false);
  assert.equal(checkCube(rotateTile(board, 4), true).linked, false);
});
