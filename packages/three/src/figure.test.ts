import { describe, expect, it } from "vite-plus/test";

import { castFigure } from "./figure.ts";
import { figure, FIGURE_RIG } from "./testing/index.ts";

describe("castFigure", () => {
  it("leaves out what the rig hides and keeps the joints", () => {
    const cast = castFigure(figure({ limbsRestAlong: "y" }), FIGURE_RIG.hidden);

    expect(cast.getObjectByName("sword")).toBeUndefined();
    expect(cast.getObjectByName("wristr")).toBeDefined();
  });

  it("leaves the model as it was, for the next figure cast from it", () => {
    const model = figure({ limbsRestAlong: "y" });

    castFigure(model, FIGURE_RIG.hidden);

    expect(model.getObjectByName("sword")).toBeDefined();
  });

  it("poses one figure without moving another cast from the same model", () => {
    const model = figure({ limbsRestAlong: "y" });
    const first = castFigure(model, FIGURE_RIG.hidden);
    const second = castFigure(model, FIGURE_RIG.hidden);

    first.getObjectByName("head")?.rotateX(1);

    expect(second.getObjectByName("head")?.quaternion.x).toBe(0);
  });
});
