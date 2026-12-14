import type { OxlintConfig } from "vite-plus/lint";

const skill = ".agents/skills/effect-best-practices/references";

const clientStateMessage =
  "Client state lives in Effect atoms from @mimic-os/client-runtime (root ADR 0010), not React Query.";

const poseSourceMessage =
  "Only apps/web/src/runtime.ts chooses the Pose Source (Capture ADR 0001). Read poses from @mimic-os/client-runtime/capture.";

const characterRendererMessage =
  "Only apps/web/src/runtime.ts chooses the Character Renderer (Character ADR 0001). Show a character through @mimic-os/client-runtime/character.";

const reactQueryImports = {
  paths: [{ name: "@tanstack/react-query", message: clientStateMessage }],
  patterns: [{ group: ["@tanstack/react-query/*"], message: clientStateMessage }],
};

const antiSlopRules = {
  "anti-slop/no-array-filter-map": "error",
  "anti-slop/no-chained-type-assertions": "error",
  "anti-slop/no-conditional-empty-object-spread": "error",
  "anti-slop/no-known-value-widening": "error",
  "anti-slop/no-module-mocking": "error",
  "anti-slop/no-object-parameters": "error",
  "anti-slop/no-reduce-accumulator-copy": "error",
  "anti-slop/no-reflect-apply": "error",
  "anti-slop/no-reflect-get": "error",
  "anti-slop/no-runtime-typeof": "error",
  "anti-slop/no-shape-in-symbol-names": "error",
  "anti-slop/no-unknown-parameters": "error",
  "anti-slop/no-unknown-returns": "error",
  "anti-slop/no-unknown-type-aliases": "error",
  "anti-slop/no-unsafe-dictionary-type": "error",
  "anti-slop/no-widen-then-assert": "error",
  "anti-slop/require-readable-spacing": "error",
  "anti-slop/require-safety-comment-for-type-assertion": "error",
  "anti-slop-effect/no-manual-effect-error-tag": "error",
  "anti-slop-effect/no-manual-tag-comparison": "error",
  "anti-slop-effect/no-manual-tagged-construction": "error",
  "anti-slop-effect/no-service-constructor-imports": "error",
  "anti-slop-effect/prefer-effect-match": "error",
} satisfies OxlintConfig["rules"];

const effectRules = {
  "@mimic-os/effect/branded-ids": "error",
  "@mimic-os/effect/config-in-env-schema": "error",
  "@mimic-os/effect/effect-fn-name": "error",
  "@mimic-os/effect/layer-config-only-in-roots": [
    "error",
    {
      allow: [
        "apps/api/src/server.ts",
        "apps/api/src/app.layer.ts",
        "apps/cli/src/main.ts",
        "apps/cli/src/commands/*.ts",
        "apps/desktop/src/main.ts",
      ],
    },
  ],
  "@mimic-os/effect/layer-naming": "error",
  "@mimic-os/effect/log-literal-message": "error",
  "@mimic-os/effect/module-boundaries": [
    "error",
    {
      sourceRoot: "packages/core/src",
      indexOnly: ["packages/*/src/**"],
      rootFiles: ["apps/*/src/*"],
    },
  ],
  "@mimic-os/effect/no-decode-sync": "error",
  "@mimic-os/effect/no-domain-adapters": "error",
  "@mimic-os/effect/no-domain-sql": "error",
  "@mimic-os/effect/no-error-instanceof": "error",
  "@mimic-os/effect/no-error-subclass": "error",
  "@mimic-os/effect/no-new-promise": "error",
  "@mimic-os/effect/no-store-fakes": "error",
  "@mimic-os/effect/no-throw-in-effect": "error",
  "@mimic-os/effect/no-try-in-tests": "error",
  "@mimic-os/effect/no-untyped-failure": "error",
  "@mimic-os/effect/redacted-secrets": "error",
  "@mimic-os/effect/retry-requires-while": "error",
  "@mimic-os/effect/run-only-in-entry-points": [
    "error",
    {
      allow: [
        "apps/api/src/server.ts",
        "apps/cli/src/main.ts",
        "apps/desktop/src/main.ts",
        "**/vitest.global-setup.ts",
      ],
    },
  ],
  "@mimic-os/effect/service-explicit-shape": "error",
  "@mimic-os/effect/service-id-matches-path": [
    "error",
    {
      prefix: "mimic-os/core",
      sourceRoot: "packages/core/src",
      extraRoots: {
        "packages/*/src": "mimic-os/*",
      },
      idSource: "class",
    },
  ],
  "@mimic-os/effect/tagged-error-naming": ["error", { filePattern: "\\.errors\\.ts$" }],
  "@mimic-os/effect/try-requires-catch": "error",
} satisfies OxlintConfig["rules"];

const testHygieneRules = {
  "@mimic-os/test-hygiene/no-polling-loop-in-tests": "error",
  "@mimic-os/test-hygiene/no-real-time-wait-in-tests": "error",
  "@mimic-os/test-hygiene/no-test-timeout-or-unreasoned-skip": "error",
  "vitest/no-disabled-tests": "off",
  "vitest/no-focused-tests": "off",
} satisfies OxlintConfig["rules"];

const lint = {
  options: { typeAware: true, denyWarnings: true, reportUnusedDisableDirectives: "error" },
  plugins: ["typescript", "oxc", "import", "promise", "vitest"],
  jsPlugins: [
    { name: "anti-slop", specifier: "./tools/oxlint/anti-slop/index.ts" },
    { name: "anti-slop-effect", specifier: "./tools/oxlint/anti-slop/effect/index.ts" },
    { name: "@mimic-os/effect", specifier: "./tools/oxlint/mimic-os/effect/index.ts" },
    {
      name: "@mimic-os/no-comments",
      specifier: "./tools/oxlint/mimic-os/no-comments/index.ts",
    },
    {
      name: "@mimic-os/suppressions",
      specifier: "./tools/oxlint/mimic-os/suppressions/index.ts",
    },
    {
      name: "@mimic-os/test-hygiene",
      specifier: "./tools/oxlint/mimic-os/test-hygiene/index.ts",
    },
    { name: "@mimic-os/frontend", specifier: "./tools/oxlint/mimic-os/frontend/index.ts" },
  ],
  categories: { correctness: "error" },
  env: { builtin: true, es2024: true },
  rules: {
    ...antiSlopRules,
    "@mimic-os/no-comments/no-comments": "error",
    "@mimic-os/suppressions/require-suppression-reason": "error",
    "no-alert": "error",
    "no-debugger": "error",
    "no-unused-vars": "off",
    "typescript/no-unused-vars": "error",
    "import/no-cycle": "error",
    "oxc/no-accumulating-spread": "error",
    "vitest/no-restricted-vi-methods": [
      "error",
      {
        useFakeTimers: `Use TestClock (see ${skill}/01-default-services.md).`,
        setSystemTime: `Use TestClock (see ${skill}/01-default-services.md).`,
      },
    ],
  },
  overrides: [
    {
      files: ["**/*.test.ts", "**/*.test.tsx"],
      rules: testHygieneRules,
    },
    {
      files: ["apps/web/**", "packages/ui/**"],
      plugins: ["react"],
      env: { browser: true },
    },
    {
      files: ["apps/web/src/**"],
      rules: {
        "@mimic-os/frontend/feature-boundaries": [
          "error",
          {
            featuresRoot: "apps/web/src/features",
            layers: ["apps/web/src/shared", "apps/web/src/features", "apps/web/src/app"],
            roots: ["apps/web/src/runtime.ts"],
          },
        ],
      },
    },
    {
      files: ["packages/mediapipe/**", "packages/three/**"],
      env: { browser: true },
    },
    {
      files: ["apps/**", "packages/**"],
      rules: {
        "no-restricted-imports": [
          "error",
          {
            paths: [
              ...reactQueryImports.paths,
              { name: "@mimic-os/mediapipe", message: poseSourceMessage },
              { name: "@mimic-os/three", message: characterRendererMessage },
            ],
            patterns: [
              ...reactQueryImports.patterns,
              { group: ["@mimic-os/mediapipe/*"], message: poseSourceMessage },
              { group: ["@mimic-os/three/*"], message: characterRendererMessage },
            ],
          },
        ],
      },
    },
    {
      files: ["apps/web/src/runtime.ts"],
      rules: { "no-restricted-imports": ["error", reactQueryImports] },
    },
    {
      files: ["apps/api/**", "apps/cli/**", "apps/desktop/**", "apps/infra/**", "packages/**"],
      rules: effectRules,
    },
    {
      files: [
        "apps/api/**",
        "apps/cli/**",
        "apps/desktop/**",
        "apps/infra/**",
        "packages/database/**",
        "scripts/**",
        "tools/**",
        "*.config.ts",
      ],
      env: { node: true },
    },
    {
      files: ["tools/oxlint/**"],
      rules: { "anti-slop/no-runtime-typeof": "off" },
    },
  ],
  ignorePatterns: [
    "**/dist/**",
    "**/node_modules/**",
    "**/coverage/**",
    "tools/oxlint/anti-slop/**",
    "apps/web/src/paraglide/**",
    ".agents/**",
    ".claude/**",
    ".scratch/**",
  ],
} satisfies OxlintConfig;

export default lint;
