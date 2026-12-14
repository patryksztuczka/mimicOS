# Pose Source

The [Pose Source](./GLOSSARY.md) port and its MediaPipe adapter. Why there is a port, and why the adapter has a package of its own, is Capture ADR 0001. This file holds what the code does not show.

## The port

[The port](../../../packages/client-runtime/src/capture/pose-source.ts) lists the Cameras and opens a Capture Session with Capture Settings. It has no stop and no refresh. Closing the scope stops a session, and `cameras` is a stream that gives the list now and again each time it changes.

A session says which Rotation it runs with and how big the turned picture is. The Preview is the camera's own `MediaStream` and stays unturned, so whoever shows it turns it with those two.

## Cameras

A browser keeps the names of the cameras back until the user has allowed a camera once, and Chrome lists a single camera with no id until then. The adapter leaves out a camera with no id, because nobody can choose it. It lists the cameras again each time a session opens, because that is when the names appear and no event announces it. Do not remove that second listing. It also lists them again when the system reports a device change.

The adapter asks for a chosen Camera with `exact`. When that Camera is gone, opening fails and says no camera was found. Another camera never stands in for it.

## Rotation

The adapter gives MediaPipe the picture as the camera sends it and turns each Landmark afterwards. It does not use `rotationDegrees`, the option `detectForVideo` has for this. We measured the option with `@mediapipe/tasks-vision` 1.4.0 on one clip of a standing person, turned to all four sides, ten frames each:

| `rotationDegrees` | Frames with a person | Visibility   | Nose to ankles, averaged       |
| ----------------- | -------------------- | ------------ | ------------------------------ |
| not set           | 10 of 10             | 0.95 to 0.96 | 1.4 m                          |
| 90                | 10 of 10             | 0.83 to 0.88 | 0.8 to 0.9 m                   |
| 180               | 5 to 10 of 10        | 0.87 to 0.91 | 0.5 to 0.9 m, into the picture |
| 270               | 1 to 5 of 10         | 0.90 to 0.92 | 0.3 to 0.6 m                   |

The rows hold for every side the person was turned to, also the one where the option should have stood them upright. With the option set, the Landmarks still came back in the unturned picture and the positions in space still lay down with the person. Without it the detector finds a person lying on any side as well as a standing one.

A quarter turn moves a point exactly, so [`picture-turn.ts`](../../../packages/client-runtime/src/capture/picture-turn.ts) holds the three rules: the size of the picture, a point in the picture, a point in space. On the same clip the page showed 30.0 frames per second and 10 to 11 ms of Tracking Time with a Rotation of 270 and without one.

A Rotation is clockwise, as CSS `rotate()` is, so the web feature turns the Preview with the same number. Measure the option again before a newer MediaPipe replaces the turn.

## New settings in a running session

The `capture` atom reads the Capture Settings as a stream and switches: it closes the running session and opens one with the new settings. A function atom does not run again when an atom it read changes, so reading the settings once inside it would never restart anything.
