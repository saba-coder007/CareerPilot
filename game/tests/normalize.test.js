import { test } from "node:test";
import assert from "node:assert/strict";
import { normalize } from "../src/engine/normalize.js";

const cases = [
  ["მანქანური სწავლება", "მანქანურისწავლება"],
  ["C++", "c++"],
  ["C#", "c#"],
  ["C", "c"],
  ["Node.js", "nodejs"],
  ["scikit-learn", "scikitlearn"],
  ["scikit learn", "scikitlearn"],
  ["café", "cafe"],
  ["R&D & QA", "randdandqa"],
  ["ＡＩ ２", "ai2"],
  ["数据 ٣", "数据٣"],
  [" !?_🎯 ", ""],
  ["", ""],
];

for (const [input, expected] of cases) {
  test(`normalize("${input}")`, () => {
    assert.equal(normalize(input), expected);
  });
}
