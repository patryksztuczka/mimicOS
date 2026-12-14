import * as Docker from "@alchemy.run/docker";
import { postgresState } from "@alchemy.run/sql/PostgresState";
import * as Alchemy from "alchemy";
import { Config, Effect, Option } from "effect";

const CONTAINER_PORT = 3000;

const Target = Effect.gen(function* () {
  const host = yield* Config.String("DEPLOY_DOCKER_HOST").pipe(Config.option);

  return yield* Option.match(host, {
    onNone: () => Effect.succeed({}),
    onSome: (docker) =>
      Effect.map(Docker.Context("Target", { docker: `host=${docker}` }), (context) => ({
        context,
      })),
  });
});

export default Alchemy.Stack(
  "MimicOs",
  {
    providers: Docker.providers(),
    state: postgresState({ url: Config.Redacted("DATABASE_URL") }),
  },
  Effect.gen(function* () {
    const target = yield* Target;
    const port = yield* Config.Port("API_PORT").pipe(Config.withDefault(CONTAINER_PORT));

    const image = yield* Docker.Image("ApiImage", {
      ...target,
      build: { context: "../..", dockerfile: "apps/infra/api.Dockerfile" },
    });

    const api = yield* Docker.Container("Api", {
      ...target,
      image,
      start: true,
      restart: "unless-stopped",
      ports: [{ external: port, internal: CONTAINER_PORT }],
      environment: {
        PORT: String(CONTAINER_PORT),
        DATABASE_URL: yield* Config.Redacted("DATABASE_URL"),
      },
    });

    return { container: api.name, port };
  }),
);
