import { describe, expect, it } from "@effect/vitest";

import { allowsPermission } from "./permissions.ts";
import type { PermissionRequest } from "./permissions.ts";

const home = new URL("https://app.example.com/");

const camera: PermissionRequest = {
  permission: "media",
  requestingUrl: "https://app.example.com/capture",
  mediaTypes: ["video"],
};

describe("allowsPermission", () => {
  it("lets the app's own pages use the camera", () => {
    expect(allowsPermission(home, camera)).toBe(true);
    expect(allowsPermission(home, { ...camera, requestingUrl: "https://app.example.com" })).toBe(
      true,
    );
  });

  it("refuses the microphone, alone or together with the camera", () => {
    expect(allowsPermission(home, { ...camera, mediaTypes: ["audio"] })).toBe(false);
    expect(allowsPermission(home, { ...camera, mediaTypes: ["video", "audio"] })).toBe(false);
  });

  it("refuses a media request that does not say what it wants", () => {
    expect(allowsPermission(home, { ...camera, mediaTypes: [] })).toBe(false);
  });

  it("refuses every other permission, also for the app's own pages", () => {
    for (const permission of ["geolocation", "notifications", "display-capture", "unknown"]) {
      expect(allowsPermission(home, { ...camera, permission })).toBe(false);
    }
  });

  it("refuses the camera to another origin, scheme or port", () => {
    for (const requestingUrl of [
      "https://evil.example.com/capture",
      "http://app.example.com/capture",
      "https://app.example.com:8443/capture",
      "https://app.example.com.evil.test/",
    ]) {
      expect(allowsPermission(home, { ...camera, requestingUrl })).toBe(false);
    }
  });

  it("refuses a request whose page is unknown or does not parse", () => {
    for (const requestingUrl of [undefined, "", "not a url"]) {
      expect(allowsPermission(home, { ...camera, requestingUrl })).toBe(false);
    }
  });
});
