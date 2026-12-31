import { test } from "node:test";
import assert from "node:assert/strict";
import { chooseAd } from "./adSelection.mjs";
const base = { placement: "results", priority: 0, is_house: true };
const local = {
  ...base,
  is_house: false,
  priority: 2,
  market_city: "Effingham",
  market_state: "IL",
  radius_miles: 25,
};
const rows = [local, { ...base, id: 1 }, { ...base, id: 2 }];
test("eligible advertisers take the placement, with or without a point", () => {
  assert.equal(chooseAd(rows, "results", "effingham", "IL", null, 0, 0), local);
  assert.equal(
    chooseAd(rows, "results", "", "", [39, -88], 0, 0, () => 25),
    local,
  );
});
test("no market guesses and no placement crossover", () => {
  assert.equal(chooseAd(rows, "results", "", "", null, 0, 0).id, 1);
  assert.equal(chooseAd(rows, "home", "", "", null, 0, 0), null);
  assert.equal(
    chooseAd(rows, "results", "Effingham", "IL", [39, -88], 1, 0, () => 26).id,
    2,
  );
});
test("rotate equal priority, preserve higher paid rank", () => {
  assert.equal(chooseAd(rows, "results", "", "", null, 0, 1).id, 2);
  assert.equal(
    chooseAd(
      [local, { ...base, is_house: false }],
      "results",
      "Effingham",
      "IL",
      null,
      1,
      0,
    ),
    local,
  );
});
