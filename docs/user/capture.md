# Capture

Capture shows the picture from your camera with your skeleton drawn over it, and a soldier beside it that moves as you do. Use it to check that mimicOS follows your body.

## Start and stop

1. On the home page, choose **Open capture**.
2. Choose **Start capture**. In a browser, allow the camera when the browser asks. The desktop app does not ask, but your system may ask once whether the app may use the camera.
3. Stand where the camera sees your whole body. The preview shows a dot on every body point and a line for every bone, and the soldier takes your pose.
4. Choose **Stop capture** to turn the camera off.

The first start takes a few seconds while the pose model and the soldier load. Leaving the page stops capture and turns the camera off.

The picture stays on your machine. Capture records nothing and sends nothing.

## Choose a camera

**Camera** lists the cameras your system offers: the built-in one, a webcam, an iPhone that your Mac uses as a camera. **System default** leaves the choice to your browser or system.

Until you have allowed the camera once, your browser keeps the cameras' names back. The list then holds only **System default**, or it numbers the cameras as **Camera 1**, **Camera 2**. Start capture and the names appear.

You can choose another camera while capture runs. Capture restarts on it. When a camera you chose is unplugged, the list calls it **Camera not connected**. Plug it in again or choose another.

## Turn the picture

A laptop camera is wider than it is tall, so a standing person fills little of its picture. Stand the laptop or the phone on its side and your whole body fits. The picture then shows you lying down. Choose **Turn left** or **Turn right** until you stand upright.

Each one turns the picture a quarter turn, and the number beside them says how far it is turned. The preview, the skeleton and the soldier all follow the turned picture. You can turn the picture before you start and while capture runs. Capture restarts with the new turn.

mimicOS keeps the camera and the turn until you reload the page or close the app. After that, choose them again.

## The numbers under the preview

- **Frame rate**: how many camera frames mimicOS tracks each second. It cannot exceed what the camera delivers, which is 30 on most cameras.
- **Tracking time**: how long it takes to find your pose in one frame.
- **Skipped frames**: camera frames that arrived while the frame before was still being tracked. mimicOS drops them, so the skeleton never falls behind the picture. The count runs from the start of the session.

When the frame rate stays well under the camera's and the skipped frames keep growing, the machine cannot keep up. Close other apps that use the graphics card.

## The character

The soldier stands beside the preview and follows your arms, your legs, the lean and turn of your body and your head. It is not a mirror: it faces you the way the picture shows you, so its right arm follows your right arm.

- The soldier stays in one place with its lower foot on the ground. It does not walk or jump when you do.
- It does not turn its forearms or its hands, and its fingers do not move.
- It copies where each limb points, not where your hands are, and it is broader than you. Its hands may not touch when yours do.
- A part of your body the camera cannot see keeps the position the soldier last had for it. When you step out of the picture the soldier holds still until you come back.
- One camera sees no depth, so how far you lean toward or away from it is an estimate. The soldier is closest to you when you face the camera.

The soldier is the Vanguard character from Adobe Mixamo. mimicOS downloads it when it is installed. Mixamo's terms allow using the character inside a project and do not allow passing its file on, so do not share the file on its own.

## Limits

- Capture follows one person. With several people in the picture it picks one of them.
- A body point the camera cannot see is not drawn, and neither are the bones that end in it.
- Capture uses one camera at a time.

## When capture does not start

- **mimicOS may not use the camera**: allow the camera for the page in your browser's site settings, or for the app in your system settings, then choose **Try again**.
- **No camera was found**: connect a camera or choose another one under **Camera**, then choose **Try again**.
- **The camera stopped or another app is using it**: close the other app or reconnect the camera, then choose **Try again**.
- **The pose model did not load**: reload the page.

When the soldier cannot be shown, the place beside the preview says why and capture carries on without it. Reload the page. If it says your browser cannot draw the character, turn on hardware acceleration in the browser's settings.
