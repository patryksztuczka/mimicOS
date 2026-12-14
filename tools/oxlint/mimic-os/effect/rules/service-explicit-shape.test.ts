import { tester } from "../../../rule-tester.ts";
import { serviceExplicitApiRule } from "./service-explicit-shape.ts";

const error = { messageId: "missingApi" };

tester.run("@mimic-os/effect/service-explicit-shape", serviceExplicitApiRule, {
  valid: [
    'import { Context, Effect } from "effect"; export class TodoCatalog extends Context.Service<TodoCatalog, { readonly find: (id: string) => Effect.Effect<number> }>()("mimic-os/todos/TodoCatalog") {}',
    'import { Context } from "effect"; export const Db = Context.Service<DbApi>("mimic-os/database/Db");',
    'const Context = { Service: () => () => class {} }; class X extends Context.Service<X>()("x") {}',
  ],
  invalid: [
    {
      code: 'import { Context, Effect } from "effect"; export class TodoCatalog extends Context.Service<TodoCatalog>()("mimic-os/todos/TodoCatalog", { make: Effect.succeed({}) }) {}',
      errors: [error],
    },
    {
      code: 'import { Context } from "effect"; class X extends Context.Service()("x") {}',
      errors: [error],
    },
  ],
});
