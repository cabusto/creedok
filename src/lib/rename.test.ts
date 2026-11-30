import { test } from "node:test";
import assert from "node:assert/strict";
import { ATTRIBUTION, isDefaultName, nameAt, renamedDescription, withAttribution, withMovedName } from "./rename.ts";

test("withAttribution keeps the athlete's description and adds the line once", () => {
  assert.equal(withAttribution(null), ATTRIBUTION);
  assert.equal(withAttribution(""), ATTRIBUTION);
  assert.equal(withAttribution("Legs felt great\n"), `Legs felt great\n\n${ATTRIBUTION}`);
  assert.equal(withAttribution(`Hi\n\n${ATTRIBUTION}`), `Hi\n\n${ATTRIBUTION}`);
});

test("detects Strava default names", () => {
  for (const n of ["Morning Run", "Lunch Ride", "Evening E-Bike Ride", "Night Walk", "Afternoon Weight Training"])
    assert.ok(isDefaultName(n), n);
  for (const n of ["Morning Run with Sam", "Long run 🏃", "Run", "Tuesday Morning Run", "Morning Run 2"])
    assert.ok(!isDefaultName(n), n);
});

test("nameAt goes in order and wraps", () => {
  assert.equal(nameAt([], 0), null);
  assert.deepEqual([0, 1, 2, 3].map((i) => nameAt(["a", "b", "c"], i)), ["a", "b", "c", "a"]);
});

test("withMovedName puts the other app's name on top, once", () => {
  assert.equal(withMovedName("Easy 5k", null), "Easy 5k");
  assert.equal(withMovedName("Easy 5k", "Legs good"), "Easy 5k\n\nLegs good");
  assert.equal(withMovedName("Easy 5k", "Easy 5k\n\nLegs good"), "Easy 5k\n\nLegs good");
});

test("renamedDescription decides when to rename", () => {
  const lyrics = ["Can you take me higher"];
  assert.equal(renamedDescription("Morning Run", "Hi", false, lyrics), `Hi\n\n${ATTRIBUTION}`);
  assert.equal(renamedDescription("Easy 5k", "Hi", false, lyrics), null);
  assert.equal(renamedDescription("Easy 5k", "Hi", true, lyrics), `Easy 5k\n\nHi\n\n${ATTRIBUTION}`);
  assert.equal(renamedDescription("Can you take me higher", "Hi", true, lyrics), null);
});
