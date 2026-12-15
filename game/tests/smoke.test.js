import { test } from "node:test";
import assert from "node:assert/strict";

test("node version is supported", () => {
  const major = Number(process.versions.node.split(".")[0]);
  assert.ok(major >= 22);
});
