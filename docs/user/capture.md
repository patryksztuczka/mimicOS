# Capture

Capture shows the picture from your camera with your skeleton drawn over it, and a knight beside it that moves as you do. Use it to check that mimicOS follows your body.

## Start and stop

1. On the home page, choose **Open capture**.
2. Choose **Start capture**. In a browser, allow the camera when the browser asks. The desktop app does not ask, but your system may ask once whether the app may use the camera.
3. Stand where the camera sees your whole body. The preview shows a dot on every body point and a line for every bone, and the knight takes your pose.
4. Choose **Stop capture** to turn the camera off.

The first start takes a few seconds while the pose model and the knight load. Leaving the page stops capture and turns the camera off.

The picture stays on your machine. Capture records nothing and sends nothing.

## The numbers under the preview

- **Frame rate**: how many camera frames mimicOS tracks each second. It cannot exceed what the camera delivers, which is 30 on most cameras.
- **Tracking time**: how long it takes to find your pose in one frame.
- **Skipped frames**: camera frames that arrived while the frame before was still being tracked. mimicOS drops them, so the skeleton never falls behind the picture. The count runs from the start of the session.

When the frame rate stays well under the camera's and the skipped frames keep growing, the machine cannot keep up. Close other apps that use the graphics card.

## The character

The knight stands beside the preview and follows your arms, your legs, the lean and turn of your body and your head. It is not a mirror: it faces you the way the picture shows you, so its right arm follows your right arm.

- The knight stays in one place with its lower foot on the ground. It does not walk or jump when you do.
- It does not turn its forearms or its hands, and its fingers do not move.
- Its arms are shorter than yours, so its hands may not touch when yours do.
- A part of your body the camera cannot see keeps the position the knight last had for it. When you step out of the picture the knight holds still until you come back.
- One camera sees no depth, so how far you lean toward or away from it is an estimate. The knight is closest to you when you face the camera.

## Limits

- Capture follows one person. With several people in the picture it picks one of them.
- A body point the camera cannot see is not drawn, and neither are the bones that end in it.
- Capture uses the camera your browser or system offers first. You cannot choose another one yet.

## When capture does not start

- **mimicOS may not use the camera**: allow the camera for the page in your browser's site settings, or for the app in your system settings, then choose **Try again**.
- **No camera was found**: connect a camera, then choose **Try again**.
- **The camera stopped or another app is using it**: close the other app or reconnect the camera, then choose **Try again**.
- **The pose model did not load**: reload the page.

When the knight cannot be shown, the place beside the preview says why and capture carries on without it. Reload the page. If it says your browser cannot draw the character, turn on hardware acceleration in the browser's settings.
