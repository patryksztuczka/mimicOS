# Retarget Poses in the Character Renderer, behind a port, with three.js in its own package

**Status:** accepted, 2026-12-14.

The second slice of capture shows a rigged knight beside the Preview and makes it move as the person does. A Pose says where 33 Body Points are. A rigged model wants a turn for each of its joints, in the axes its own file rests in. Something has to steady the Landmarks, turn one into the other 30 times a second and draw the result. three.js already has the vectors, the quaternions, the glTF loader and the renderer. Two questions were open: where that work lives, and what crosses the boundary to it, a Pose or a set of joint rotations.

Character is a bounded context, and what crosses into it is the Pose. The Character Renderer is a port in `packages/client-runtime/src/character` with one scoped operation, `show(canvas)`. It returns a Shown Character with one method, `follow(pose, capturedAt)`, and closing the scope frees the view and its WebGL context. The `character` atom shows a canvas and gives the Shown Character every Tracked Frame that has a Pose. three.js is an adapter in its own package, `packages/three`. It holds the Rig of each Character as data, the Aims every Character shares, Smoothing, the conversion from Capture's axes and the scene. `apps/web/src/runtime.ts` puts its layer into the client layer, and the lint fence of Capture ADR 0001 covers it: no other file imports the package. The web feature hands over a canvas and shows a failure.

## Consequences

- Joint turns never leave the renderer. A recording will be a clip of Poses, so a better Retargeting can replay an old clip. An export of joint rotations will sample the posed Character on the day an export exists.
- The port names `HTMLCanvasElement`, a platform type, as the Pose Source port names `MediaStream`. A renderer that draws somewhere else, such as a native window, will change the port.
- An Aim points a Joint along one line between Body Points and fixes its roll with a second. How a Joint rests is read from the model file when the Rig is bound, so a Rig is a list of names, and a model whose joints rest along another axis needs no code. The tests pose two hand-built figures with different rest axes and compare them.
- Aims copy directions, not positions. The knight's arms are shorter than a person's, so its hands may not meet when the person's do. No Aim reads the hand's Body Points, so the forearm and the hand do not roll. The hips stay where the Character was put: it does not walk or jump, and after each Pose it moves up or down until its lower foot is on the ground.
- A Joint whose Body Points have a Visibility under 0.5 keeps its turn and travels with its parent. A straight limb keeps its roll, because two parallel lines fix none.
- The head looks straight ahead when the ears are level with the point halfway between the eyes and the nose. On a level head the Pose Source puts the eyes about 18 degrees above the line from the ears to the nose and the mouth about 20 degrees below it, so an Aim at the nose, the eyes or the mouth alone tilts the head. The halfway point sits at the height of the ears.
- Smoothing is a One Euro filter on the position of each Body Point, clocked by the capture time. It runs before Retargeting, so every Joint is aimed at steady points and no rotation is filtered.
- The Character faces the viewer and is not mirrored: its right arm follows the person's right arm, as the Preview shows it. The conversion from Capture's axes is a rotation.
- A Shown Character draws when it is given a Pose, in the frame that tracked it. It has no loop of its own, so with nobody in the picture it draws nothing and holds its last position. Drawing on the next animation frame instead doubled the frames the page renders and added Skipped Frames.
- `/capture` loads on demand. `runtime.ts` imports both adapter packages with a dynamic `import()` inside their layers, and the route loads them with the page. The main chunk of the web build fell from 658 kB to 493 kB, and three.js and MediaPipe are in chunks of their own.
- The knight is not in Git. `scripts/fetch-models.mjs` downloads it with the pose model from a pinned commit and checks its SHA-256. It is the Knight of the KayKit Adventurers pack 1.0 by Kay Lousberg, published under CC0.
- The three.js layer has no unit test, because it needs WebGL. Retargeting, Smoothing, the axis conversion and standing on the ground are tested on hand-built figures, and the layer is proven by running the app on Chromium's fake camera ([development](../../../operations/development.md#capture)).

## Considered options

- Retargeting as pure functions in a shared package that hand joint rotations to a thin renderer. It writes vector and quaternion maths by hand beside three.js, which is two ways to do one job. It keeps WebGL in the web feature, against Capture ADR 0001. And a clip of solved rotations would freeze today's Retargeting into every recording.
- The web feature owning three.js: a browser-only capability outside a port, a page test that loads three.js, and no place for a second renderer.
- Filtering the joint rotations instead of the Body Points: a filter per Joint in quaternion space, and a parent's jitter still moves every child.
- The model committed to Git or loaded from GitHub at run time: a 3.7 MB binary in history, or a character that needs the network on every start.
