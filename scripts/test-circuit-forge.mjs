import assert from "node:assert/strict";
import test from "node:test";
import { resistorValues } from "../lib/circuit-forge/resistors.ts";
import {
  board,
  checkCircuit,
  connectWire,
  emptyCircuit,
  flipPart,
  getMission,
  movePart,
  missions,
  parseCircuit,
  partPins,
  placePart,
  removeWire,
  setPartValue,
} from "../lib/circuit-forge/model.ts";

const ledMission = getMission("light-the-led");

function logicFixture(kind, a, b) {
  let circuit = placePart(emptyCircuit, "battery", "A9");
  circuit = placePart(circuit, kind, "B2");
  for (const [from, to] of [["A9", "P1"], ["A10", "N1"], ["C2", "P2"], ["B8", "N2"], ["B2", a ? "P3" : "N3"], ["B3", b ? "P4" : "N4"]]) {
    circuit = connectWire(circuit, from, to);
  }
  return circuit;
}

test("DIP-14 placement reserves both rows and rotates the pinout", () => {
  const circuit = placePart(emptyCircuit, "hc08", "B2");
  assert.equal(partPins(circuit.parts[0]).length, 14);
  assert.equal(partPins(circuit.parts[0])[13], "C2");
  assert.equal(partPins(flipPart(circuit, "p1").parts[0])[0], "C8");
  assert.equal(placePart(circuit, "led", "C3"), circuit);
  assert.equal(placePart(emptyCircuit, "hc08", "B5"), emptyCircuit);
  assert.deepEqual(parseCircuit(JSON.parse(JSON.stringify(circuit))), circuit);
});

test("74HC08 and 74HC00 produce all four truth-table outputs on the breadboard", () => {
  for (const kind of ["hc08", "hc00"]) {
    for (const a of [false, true]) {
      for (const b of [false, true]) {
        const result = checkCircuit(logicFixture(kind, a, b));
        assert.equal(result.ok, true, errorText(result));
        const high = kind === "hc08" ? a && b : !(a && b);
        near(result.holeVoltages.B4, high ? 4.5 : 0);
      }
    }
  }
});

test("IC outputs drive another gate and supply a measured passive load", () => {
  let circuit = logicFixture("hc08", true, true);
  circuit = connectWire(circuit, "B4", "B5");
  circuit = connectWire(circuit, "B6", "P5");
  circuit = placePart(circuit, "resistor10k", "D9");
  circuit = connectWire(circuit, "B7", "D9");
  circuit = connectWire(circuit, "D10", "N6");
  const result = checkCircuit(circuit);
  assert.equal(result.ok, true, errorText(result));
  near(result.holeVoltages.B7, 4.5 * 10_000 / 10_100);
  assert.ok(result.currentMa > 0.4);
});

test("IC wiring reports missing supply, floating inputs, and rail-tied outputs", () => {
  const circuit = logicFixture("hc08", true, true);
  assert.match(errorText(checkCircuit(cut(circuit, "C2", "P2"))), /pin 14 \(VCC\)/);
  const floating = connectWire(cut(circuit, "B3", "P4"), "B4", "C10");
  assert.match(errorText(checkCircuit(floating)), /floating input/);
  assert.match(errorText(checkCircuit(connectWire(circuit, "B4", "N9"))), /output is tied/);
});

function near(actual, expected, tolerance = 0.001) {
  assert.ok(Math.abs(actual - expected) < tolerance, `Expected ${actual} near ${expected}`);
}

function errorText(result) {
  return result.logs.filter(({ type }) => type === "error").map(({ text }) => text).join(" ");
}

function cut(circuit, from, to) {
  const wire = circuit.wires.find((wire) => wire.from === from && wire.to === to);
  assert.ok(wire, `Fixture contains jumper ${from} → ${to}`);
  return removeWire(circuit, wire.id);
}

test("breadboard groups share columns within each strip and keep the two halves separate", () => {
  const group = (id) => board.find((hole) => hole.id === id)?.group;
  assert.equal(board.length, 60);
  assert.equal(new Set(board.map(({ id }) => id)).size, 60);
  assert.equal(group("A4"), group("B4"));
  assert.equal(group("C4"), group("D4"));
  assert.notEqual(group("B4"), group("C4"));
  assert.notEqual(group("A4"), group("A5"));
  assert.equal(group("P1"), group("P10"));
  assert.equal(group("N1"), group("N10"));
  assert.notEqual(group("P1"), group("N1"));
});

test("placement reserves both leads, disallows edge and rail anchors, and preserves polarity when moved", () => {
  const placed = placePart(emptyCircuit, "led", "A5");
  assert.deepEqual(partPins(placed.parts[0]), ["A5", "A6"]);
  assert.equal(placePart(placed, "resistor220", "A4"), placed);
  assert.equal(placePart(placed, "resistor220", "P3"), placed);
  assert.equal(placePart(placed, "resistor220", "A10"), placed);
  const flipped = flipPart(placed, placed.parts[0].id);
  const moved = movePart(flipped, flipped.parts[0].id, "D5");
  assert.deepEqual(partPins(moved.parts[0]), ["D6", "D5"]);
  assert.deepEqual(partPins(placed.parts[0]), ["A5", "A6"]);
});

test("jumpers reject invalid holes and duplicate or redundant endpoint pairs", () => {
  const wired = connectWire(emptyCircuit, "P1", "A1");
  assert.equal(wired.wires.length, 1);
  assert.equal(connectWire(wired, "A1", "P1"), wired);
  assert.equal(connectWire(wired, "A1", "B1"), wired);
  assert.equal(connectWire(wired, "A3", "A3"), wired);
  assert.equal(connectWire(wired, "P1", "X1"), wired);
});

test("all mission solutions pass and the scrambled states never award completion", () => {
  assert.ok(missions.some(({ id }) => id === "light-sensor"));
  for (const mission of missions) {
    const closed = checkCircuit(mission.solution, mission.id);
    const opened = checkCircuit(mission.solution, mission.id, false);
    assert.equal(closed.solved, true, `${mission.id}: ${errorText(closed)}`);
    assert.equal(opened.solved, true, `${mission.id}: ${errorText(opened)}`);
    assert.ok(closed.outputs.every(({ active }) => active));
    assert.ok(opened.outputs.every(({ active }) => !active));
    near(opened.currentMa, 0);
    assert.equal(checkCircuit(mission.starter, mission.id).solved, false);
  }
});

test("all precision resistor values are unique and survive saving a circuit", () => {
  assert.equal(resistorValues.length, 1056);
  assert.equal(new Set(resistorValues).size, 1056);
  for (const ohms of resistorValues) {
    const circuit = placePart(emptyCircuit, "resistorCustom", "A1", false, ohms);
    assert.equal(parseCircuit(JSON.parse(JSON.stringify(circuit)))?.parts[0]?.setting, ohms);
  }
  assert.equal(placePart(emptyCircuit, "resistorCustom", "A1", false, 0), emptyCircuit);
});

test("the light sensor changes real output current", () => {
  const mission = getMission("light-sensor");
  const sensor = mission.solution.parts.find(({ kind }) => kind === "photoresistor");
  const bright = checkCircuit(setPartValue(mission.solution, sensor.id, 100), mission.id);
  const dark = checkCircuit(setPartValue(mission.solution, sensor.id, 0), mission.id);
  assert.equal(bright.solved, true);
  assert.equal(dark.solved, true);
  assert.ok(bright.currentMa > dark.currentMa * 5);
});

test("the first mission computes supply, LED voltage, and signed current for all three wire roles", () => {
  const live = checkCircuit(ledMission.solution, ledMission.id);
  const expectedCurrent = (4.5 - 2) / (220 + 5) * 1_000;
  near(live.voltage, 4.5);
  near(live.currentMa, expectedCurrent);
  near(live.holeVoltages.P8, 4.5);
  near(live.holeVoltages.N8, 0);
  near(live.outputs[0].voltage, 2 + 5 * expectedCurrent / 1_000);
  const signal = ledMission.solution.wires.find(({ from, to }) => from === "B5" && to === "C5");
  assert.equal(live.wireReadings[signal.id].role, "signal");
  near(live.wireReadings[signal.id].currentMa, expectedCurrent);
  assert.ok(live.wireReadings.w2.currentMa < 0);
  assert.deepEqual(new Set(Object.values(live.wireReadings).filter(({ active }) => active).map(({ role }) => role)),
    new Set(["power", "ground", "signal"]));
  const open = checkCircuit(ledMission.solution, ledMission.id, false);
  assert.ok(Object.values(open.wireReadings).every(({ active }) => !active));
});

test("missing return, missing bridge and reversed LED each give useful diagnostics", () => {
  const boardWithoutGround = cut(ledMission.solution, "C6", "N6");
  const disconnected = cut(ledMission.solution, "B5", "C5");
  const reversed = flipPart(ledMission.solution, ledMission.solution.parts.find(({ kind }) => kind === "led").id);
  assert.match(errorText(checkCircuit(boardWithoutGround, ledMission.id)), /return to ground/i);
  assert.match(errorText(checkCircuit(disconnected, ledMission.id)), /open or bypassed/i);
  assert.match(errorText(checkCircuit(reversed, ledMission.id)), /LED is reversed/i);
});

test("power-ground shorts through multiple jumpers are blocked before measurements", () => {
  const one = connectWire(ledMission.solution, "P8", "D9");
  const two = connectWire(one, "C9", "N8");
  const result = checkCircuit(two, ledMission.id);
  assert.match(errorText(result), /short circuit/i);
  assert.equal(result.ok, false);
  assert.equal(result.solved, false);
  assert.equal(result.currentMa, null);
  assert.deepEqual(result.wireReadings, {});
});

test("an unused resistor does not make an over-current LED safe", () => {
  const bypass = connectWire(ledMission.solution, "B4", "A5");
  const result = checkCircuit(bypass, ledMission.id);
  assert.match(errorText(result), /exceeds 20 mA.*resistor/i);
  assert.equal(result.solved, false);
  assert.ok(Object.values(result.wireReadings).every(({ active }) => !active));
});

test("bypassing the input contact cannot win a switchable mission", () => {
  const bypass = connectWire(ledMission.solution, "A3", "A4");
  assert.match(errorText(checkCircuit(bypass, ledMission.id)), /still on with the input open/i);
});

test("parallel branches add currents and cannot be replaced by a series arrangement", () => {
  const mission = getMission("two-leds");
  const parallel = checkCircuit(mission.solution, mission.id);
  near(parallel.currentMa, (4.5 - 2) / 225 * 2_000);
  near(parallel.outputs[0].currentMa, parallel.outputs[1].currentMa);
  const withoutReturn = cut(mission.solution, "A6", "N6");
  const withoutBridge = cut(withoutReturn, "A4", "D4");
  const series = connectWire(withoutBridge, "A6", "D4");
  const serialResult = checkCircuit(series, mission.id);
  near(serialResult.currentMa, (4.5 - 4) / 450 * 1_000);
  assert.match(errorText(serialResult), /each LED needs its own/i);
});

test("the dimmer shows reduced current and validates the worst-case dial setting", () => {
  const mission = getMission("potentiometer-dimmer");
  const pot = mission.solution.parts.find(({ kind }) => kind === "potentiometer");
  const bright = checkCircuit(setPartValue(mission.solution, pot.id, 0), mission.id);
  const dim = checkCircuit(setPartValue(mission.solution, pot.id, 100), mission.id);
  near(bright.currentMa, 2.5 / 325 * 1_000);
  near(dim.currentMa, 2.5 / 1_225 * 1_000);
  const bypassed = connectWire(mission.solution, "B4", "A5");
  assert.match(errorText(checkCircuit(bypassed, mission.id)), /lowest setting/i);
});

test("own-circuit checks never award a guided mission and reject rail reversal", () => {
  assert.equal(checkCircuit(ledMission.solution).ok, true);
  assert.equal(checkCircuit(ledMission.solution).solved, false);
  const battery = ledMission.solution.parts.find(({ kind }) => kind === "battery");
  assert.match(errorText(checkCircuit(flipPart(ledMission.solution, battery.id))), /rail polarity is reversed/i);
});

test("saved boards are bounded, normalized and reject injected or colliding identifiers", () => {
  assert.deepEqual(parseCircuit(JSON.parse(JSON.stringify(ledMission.solution))), ledMission.solution);
  assert.equal(parseCircuit({ parts: Array(19).fill({}), wires: [] }), null);
  assert.equal(parseCircuit({ parts: [], wires: Array(31).fill({}) }), null);
  assert.equal(parseCircuit({ parts: [{ id: "__proto__", kind: "battery", anchor: "A1", flipped: false }], wires: [] }), null);
  assert.equal(parseCircuit({ parts: [
    { id: "p1", kind: "battery", anchor: "A1", flipped: false },
    { id: "p2", kind: "led", anchor: "A2", flipped: false },
  ], wires: [] }), null);
  assert.equal(parseCircuit({ parts: [{ id: "p1", kind: "battery", anchor: "A1", flipped: false, setting: 50 }], wires: [] }), null);
  assert.equal(parseCircuit({ parts: [], wires: [{ id: "constructor", from: "P1", to: "N1" }] }), null);
  assert.deepEqual(parseCircuit({ parts: [{ id: "p1", kind: "battery", anchor: "A1", flipped: false, html: "<img>" }], wires: [] }),
    { parts: [{ id: "p1", kind: "battery", anchor: "A1", flipped: false }], wires: [] });
});
