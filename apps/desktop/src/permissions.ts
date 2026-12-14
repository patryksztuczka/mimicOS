export interface PermissionRequest {
  readonly permission: string;
  readonly requestingUrl: string | undefined;
  readonly mediaTypes: ReadonlyArray<"video" | "audio">;
}

const isOwnOrigin = (home: URL, raw: string | undefined) => {
  if (raw === undefined || !URL.canParse(raw)) return false;

  const requesting = new URL(raw);

  return requesting.protocol === home.protocol && requesting.host === home.host;
};

const isCameraOnly = (mediaTypes: ReadonlyArray<"video" | "audio">) =>
  mediaTypes.length > 0 && mediaTypes.every((mediaType) => mediaType === "video");

export const allowsPermission = (home: URL, request: PermissionRequest): boolean =>
  request.permission === "media" &&
  isOwnOrigin(home, request.requestingUrl) &&
  isCameraOnly(request.mediaTypes);
