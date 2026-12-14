import { describe, expect, it } from "vite-plus/test";

import { previewBox, turnedPreview } from "./preview-layout.ts";

const LANDSCAPE = { width: 1280, height: 720 };

const ON_ITS_SIDE = { width: 720, height: 1280 };

describe("previewBox", () => {
  it("takes the shape of the turned picture", () => {
    expect(previewBox(LANDSCAPE).aspectRatio).toBe("1280 / 720");
    expect(previewBox(ON_ITS_SIDE).aspectRatio).toBe("720 / 1280");
  });

  it("fills the width it is given until the picture would be taller than the window allows", () => {
    expect(previewBox(ON_ITS_SIDE).width).toBe("min(100%, calc(70svh * 720 / 1280))");
  });
});

describe("turnedPreview", () => {
  it("fills the box and stays as the camera sends it without a turn", () => {
    expect(turnedPreview(0, LANDSCAPE)).toEqual({
      width: "100%",
      transform: "translate(-50%, -50%) rotate(0deg)",
    });
  });

  it("turns the camera's picture clockwise and makes its long side as long as the box is tall", () => {
    expect(turnedPreview(90, { width: 500, height: 1000 })).toEqual({
      width: "200%",
      transform: "translate(-50%, -50%) rotate(90deg)",
    });
    expect(turnedPreview(270, { width: 500, height: 1000 }).transform).toBe(
      "translate(-50%, -50%) rotate(270deg)",
    );
  });

  it("fills the box upside down for a half turn", () => {
    expect(turnedPreview(180, LANDSCAPE)).toEqual({
      width: "100%",
      transform: "translate(-50%, -50%) rotate(180deg)",
    });
  });
});
