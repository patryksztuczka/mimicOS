import { RegistryProvider } from "@effect/atom-react";
import { clientLayer } from "@mimic-os/client-runtime/atom-runtime";
import { PoseSource } from "@mimic-os/client-runtime/capture";
import {
  CharacterModelLoadError,
  CharacterRenderer,
  CharacterViewUnavailableError,
} from "@mimic-os/client-runtime/character";
import type { CharacterRendererApi, ShownCharacter } from "@mimic-os/client-runtime/character";
import { render, screen, waitForElementToBeRemoved } from "@testing-library/react";
import { Effect, Layer } from "effect";
import { Atom } from "effect/reactivity";
import { describe, expect, it } from "vite-plus/test";

import { CharacterView } from "./character-view.tsx";

const still: ShownCharacter = { follow: () => Effect.void };

const renderView = (show: CharacterRendererApi["show"]) =>
  render(
    <RegistryProvider
      initialValues={[
        Atom.initialValue(
          clientLayer,
          Layer.mergeAll(
            Layer.mock(PoseSource, {}),
            Layer.succeed(CharacterRenderer, CharacterRenderer.of({ show })),
          ),
        ),
      ]}
    >
      <CharacterView />
    </RegistryProvider>,
  );

describe("CharacterView", () => {
  it("gives its canvas to the character renderer when it mounts", async () => {
    const given = Promise.withResolvers<HTMLCanvasElement>();

    const { container } = renderView((canvas) =>
      Effect.sync(() => {
        given.resolve(canvas);

        return still;
      }),
    );

    expect(await given.promise).toBe(container.querySelector("canvas"));
  });

  it("says it is loading until the character is shown", async () => {
    const shown = Promise.withResolvers<ShownCharacter>();

    renderView(() => Effect.promise(() => shown.promise));

    expect(await screen.findByRole("status")).toHaveTextContent("Loading the character.");

    shown.resolve(still);
    await waitForElementToBeRemoved(() => screen.queryByRole("status"));

    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("says what to do when the character file does not load", async () => {
    renderView(() =>
      Effect.fail(new CharacterModelLoadError({ asset: "/models/soldier.glb", cause: "404" })),
    );

    expect(await screen.findByRole("alert")).toHaveTextContent(/character did not load/);
  });

  it("says what to do when the browser cannot draw the character", async () => {
    renderView(() => Effect.fail(new CharacterViewUnavailableError({ cause: "no WebGL" })));

    expect(await screen.findByRole("alert")).toHaveTextContent(/hardware acceleration/);
  });

  it("closes the shown character when it unmounts", async () => {
    const opened = Promise.withResolvers<void>();
    const closed = Promise.withResolvers<string>();

    const { unmount } = renderView(() =>
      Effect.acquireRelease(
        Effect.sync(() => {
          opened.resolve();

          return still;
        }),
        () => Effect.sync(() => closed.resolve("closed")),
      ),
    );

    await opened.promise;
    unmount();

    expect(await closed.promise).toBe("closed");
  });
});
