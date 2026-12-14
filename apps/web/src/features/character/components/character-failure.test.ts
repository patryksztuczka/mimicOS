import {
  CharacterModelLoadError,
  CharacterRigError,
  CharacterViewUnavailableError,
} from "@mimic-os/client-runtime/character";
import { describe, expect, it } from "vite-plus/test";

import { characterFailureMessage } from "./character-failure.ts";

describe("characterFailureMessage", () => {
  it("tells the user what to do for each way the character can fail", () => {
    expect(
      characterFailureMessage(
        new CharacterModelLoadError({ asset: "/models/soldier.glb", cause: "404" }),
      ),
    ).toMatch(/character did not load/);
    expect(
      characterFailureMessage(
        new CharacterRigError({ asset: "/models/soldier.glb", missing: ["head"] }),
      ),
    ).toMatch(/Download the models again/);
    expect(
      characterFailureMessage(new CharacterViewUnavailableError({ cause: "no WebGL" })),
    ).toMatch(/hardware acceleration/);
  });
});
