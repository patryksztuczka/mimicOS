# Track poses behind a Pose Source port, with the browser adapter in its own package

**Status:** accepted, 2026-12-14.

The first slice of capture finds a body in the picture of one camera with MediaPipe Pose Landmarker, which runs in the browser. The short path is a session object inside the web feature. Later slices drive a character from the same poses, record them, and replace MediaPipe with a native detector, a phone or several cameras, and those sources deliver poses, not frames for a browser model to look at. Root ADR 0007 has no place for this either: its ports live in `packages/core`, which the browser cannot import, and it says `apps/web` depends on `domain` alone.

Capture is a bounded context. Its pose data (Body Point, Landmark, Pose, Tracked Frame) are Schemas in `packages/domain/src/capture`. The Pose Source is a port in `packages/client-runtime/src/capture` with one scoped operation, `open`, which returns the Preview and a stream of Tracked Frames; closing the scope stops the Camera and the detector, so the port has no stop method and keeps no state. Two atoms sit next to it: `capture` runs a Capture Session and carries its state and statistics, and `latestFrame` holds the newest Tracked Frame for anything that draws, drives or records. MediaPipe is an adapter in its own package, `packages/mediapipe`, which exports a layer for the port. `apps/web/src/runtime.ts` puts that layer into the client layer, and a lint fence lets no other file import the package.

## Consequences

- `apps/web` lists one adapter package. This is the browser's version of root ADR 0007: the port is in `packages/client-runtime` instead of `packages/core`, and the web composition root chooses the adapter. A feature still imports only `@mimic-os/domain`, `@mimic-os/client-runtime` and `@mimic-os/ui`.
- The Body Points are the 33 points of the BlazePose topology, in MediaPipe's order. Only the adapter's result mapping relies on that order. Revisit the set when a second Pose Source with other joints exists.
- The pose Schemas are `Schema.Struct`, not classes, and the adapter builds each Tracked Frame as plain objects of their types. Nothing validates or constructs a class 30 times a second inside one process. Decode at the first edge a pose crosses, such as a saved clip or a phone; there is none yet.
- The port names `MediaStream`, a platform type, as the Preview. `packages/client-runtime` takes the `dom` lib for it, and a Pose Source that cannot produce one, such as a detector in another process, will change the port.
- Frames are newest-wins. A camera frame that arrives while tracking is busy is a Skipped Frame: counted, never queued.
- The WebAssembly files come from the npm package through the bundler, and `scripts/fetch-pose-model.mjs` downloads the model once, checks its SHA-256 and puts it in a gitignored folder of the web app. Nothing is loaded from another origin at run time, so capture works offline and from the desktop bundle.
- The MediaPipe layer has no unit test: it needs a camera and WebGL. Its pure parts are tested, and the layer is proven by running the app on Chromium's fake camera ([development](../../../operations/development.md#capture)).

## Considered options

- The web feature owns the pipeline, as a session object read with `useSyncExternalStore`: a second kind of client state beside the atoms of root ADR 0010, outside the Effect lint rules, and rewritten the day a source delivers poses instead of frames.
- The adapter inside `packages/client-runtime`: every client and every atom test would load the MediaPipe SDK, and a second Pose Source could not replace it by providing another layer.
- The model committed to Git or loaded from Google's storage at run time: a 9 MB binary in history, or capture that needs the network on every start.
