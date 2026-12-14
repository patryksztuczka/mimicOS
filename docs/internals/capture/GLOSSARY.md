# Capture

Capture turns what a camera sees into the pose of the person in front of it, frame by frame. Everything that later draws a body, drives a character or records a take starts from the poses this context produces.

## Language

### Session

**Capture Session**:
One run of capture, from the moment the user starts it until they stop it or it fails. While it is open it holds one Camera, turns its picture by one Rotation and yields a Tracked Frame for every camera frame it tracks.
_Avoid_: Recording, stream, run

**Camera**:
A video input the system offers: a built-in camera, a webcam, a phone used as one. It has an id and a name, and the system may keep the name back until the user allows cameras. A Capture Session tracks the picture of one Camera.
_Avoid_: Webcam, device, input

**Rotation**:
How far a Capture Session turns the Camera's picture: 0, 90, 180 or 270 degrees clockwise. Its Preview and its Landmarks are in the turned picture, so with the right Rotation the person stands upright when the Camera stands on its side.
_Avoid_: Orientation, angle, flip

**Capture Settings**:
What the user chooses for a Capture Session: the Camera, or none to take the one the system picks, and the Rotation.
_Avoid_: Options, config, preferences

**Preview**:
The live picture from the Camera, shown turned by the Rotation so the user can see what is being tracked.
_Avoid_: Feed, viewfinder

**Pose Source**:
Whatever lists the Cameras and opens a Capture Session on one of them. It finds the Pose in the Camera's frames. A model running in the browser is one Pose Source; a phone or a native detector would be another.
_Avoid_: Detector, tracker, engine

### Pose

**Pose**:
Where one person's body is at one instant: a Landmark for every Body Point.
_Avoid_: Body, figure, detection

**Body Point**:
A named place on the body that a Pose locates, such as the left wrist or the right hip. Every Pose Source reports the same set (Capture ADR 0001).
_Avoid_: Joint, keypoint

**Landmark**:
Where one Body Point is in one Pose. It gives the position twice, in the picture as the Rotation turned it and in space around the person's hips, with a Visibility. The position in space is in metres from the middle of the hips, with x toward the right edge of the turned picture, y down and z away from the Camera. Every Pose Source reports it this way.
_Avoid_: Keypoint, coordinate

**Visibility**:
How sure the Pose Source is that a Body Point can be seen in the picture, from 0 to 1. A point that is hidden or outside the picture has a low Visibility and a guessed position.
_Avoid_: Confidence, score, presence

**Bone**:
A line between two Body Points that are connected on the body, such as elbow to wrist.
_Avoid_: Connection, edge, limb

**Skeleton**:
The drawing of a Pose over the Preview: a line for every Bone and a dot for every Body Point that is visible.
_Avoid_: Overlay, wireframe, rig

### Frames

**Tracked Frame**:
One camera frame after the Pose Source has looked at it. It says when the frame was captured, how long tracking took, and the Pose, or none when nobody is in the picture.
_Avoid_: Result, detection, sample

**Skipped Frame**:
A camera frame that arrived while the Pose Source was still busy with an earlier one. It is dropped, never queued, so a Tracked Frame is always about the newest picture.
_Avoid_: Dropped frame, lost frame

**Frame Rate**:
How many Tracked Frames a Capture Session yields per second.
_Avoid_: FPS, refresh rate

**Tracking Time**:
How long the Pose Source spends on one camera frame.
_Avoid_: Latency, inference time
