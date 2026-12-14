import { assert, describe, it } from "@effect/vitest";
import { Option } from "effect";

import { skippedBetween } from "./skipped-frames.ts";

describe("skippedBetween", () => {
  it("skips nothing before the first tracked frame", () => {
    assert.strictEqual(skippedBetween(Option.none(), 7), 0);
  });

  it("skips nothing when the next camera frame is tracked", () => {
    assert.strictEqual(skippedBetween(Option.some(7), 8), 0);
  });

  it("counts the camera frames that came and went while tracking was busy", () => {
    assert.strictEqual(skippedBetween(Option.some(7), 11), 3);
  });

  it("never goes below zero when the camera's count starts over", () => {
    assert.strictEqual(skippedBetween(Option.some(7), 1), 0);
  });
});
