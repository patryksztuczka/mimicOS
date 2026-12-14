import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const MODEL = {
  url: "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_full/float16/1/pose_landmarker_full.task",
  sha256: "5134a3aad27a58b93da0088d431f366da362b44e3ccfbe3462b3827a839011b1",
  path: "apps/web/public/models/pose_landmarker_full.task",
};

const DOWNLOAD_TIMEOUT_MS = 120_000;

const sha256 = (bytes) => createHash("sha256").update(bytes).digest("hex");

const isCurrent = (file) => existsSync(file) && sha256(readFileSync(file)) === MODEL.sha256;

async function download(file) {
  const response = await fetch(MODEL.url, { signal: AbortSignal.timeout(DOWNLOAD_TIMEOUT_MS) });

  if (!response.ok) throw new Error(`${MODEL.url} answered ${String(response.status)}`);

  const bytes = Buffer.from(await response.arrayBuffer());
  const actual = sha256(bytes);

  if (actual !== MODEL.sha256) {
    throw new Error(`${MODEL.url} has SHA-256 ${actual}, expected ${MODEL.sha256}`);
  }

  const partial = `${file}.partial`;

  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(partial, bytes);
  renameSync(partial, file);
}

async function main() {
  const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
  const file = join(root, MODEL.path);

  if (isCurrent(file)) {
    process.stdout.write(`fetch-pose-model: ${MODEL.path} is up to date\n`);

    return 0;
  }

  rmSync(file, { force: true });

  try {
    await download(file);
  } catch (error) {
    process.stderr.write(
      `fetch-pose-model: ${error instanceof Error ? error.message : String(error)}\n` +
        `fetch-pose-model: capture cannot track without ${MODEL.path}. Connect to the network and run node scripts/fetch-pose-model.mjs.\n`,
    );

    return 1;
  }

  process.stdout.write(`fetch-pose-model: downloaded ${MODEL.path}\n`);

  return 0;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exitCode = await main();
}
