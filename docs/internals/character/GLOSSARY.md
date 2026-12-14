# Character

Character shows a 3D figure and makes it take the Pose that Capture finds, frame by frame. It reads Poses and produces a picture. Nothing leaves it.

## Language

**Character**:
A 3D figure that can follow a Pose: a model file and its Rig. The soldier is the only one.
_Avoid_: Avatar, puppet, model, mesh

**Joint**:
A named part of a Character: the hips, the chest, the head, each upper and lower arm, each hand, each upper and lower leg, each foot and its toes. Every Character has the same set. Retargeting turns every Joint that has an Aim. The hands and the toes have none: they mark where a forearm and a foot end. A Joint is on the Character; a Body Point is on the person.
_Avoid_: Bone (in Capture a Bone is a line between two Body Points), node

**Rig**:
What mimicOS knows about one Character's model file: which named part of the file is each Joint, and whether the figure in the file faces forward, toward the viewer, or back. It is data. How a Joint rests is read from the file. A Character whose file faces back is turned when it is shown, so every Shown Character faces the viewer.
_Avoid_: Skeleton (Capture's drawing), armature, mapping

**Aim**:
The rule that says where a Joint points in a Pose: along the line from one Body Point to another, with a second line that fixes its roll. The left upper arm points from the left shoulder to the left elbow and rolls with the forearm. The Aims are the same for every Character.
_Avoid_: Constraint, target, mapping

**Retargeting**:
Turning a Pose into the turn of every Joint by its Aim. Only the Character Renderer does it, and the turns never leave it: what is passed around and recorded is the Pose. A Joint whose Body Points the camera cannot see keeps the turn it had.
_Avoid_: Solving, IK, mapping

**Smoothing**:
Steadying the Body Points from one Pose to the next before Retargeting, so that jitter in the Landmarks does not shake the Character.
_Avoid_: Filtering, damping

**Character Renderer**:
Whatever shows a Character and makes it follow Poses. three.js in the browser is one.
_Avoid_: Engine, scene, stage (a stage is a deployment)

**Shown Character**:
A Character on the page, from the moment the Character Renderer shows it until its view closes. It follows each Pose it is given and holds still between them. It stands where it was put, with its lower foot on the ground.
_Avoid_: Instance, session
