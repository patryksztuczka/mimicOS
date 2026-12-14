import { McpAuthenticationLayer } from "@mimic-os/auth";
import { toToolkitHandlers } from "@mimic-os/capability";
import { toCodeMode, toCodeModeHandlers } from "@mimic-os/capability/code-mode";
import { CurrentUser } from "@mimic-os/domain/identity/current-user";
import { TodosToolkit } from "@mimic-os/domain/todos/todos.contracts";
import { Layer } from "effect";
import { McpProtocol, McpServer } from "effect/ai";

import { TodosCapabilities } from "../capabilities/todos.capabilities.ts";

const McpTransportLayer = McpServer.layerHttpRequestScoped({
  name: "mimic-os",
  version: "1.0.0",
  path: "/api/mcp",
  protocols: [McpProtocol.v2026_07_28],
}).pipe(Layer.orDie, Layer.provide(McpAuthenticationLayer));

const TodosCodeMode = toCodeMode(TodosCapabilities);

export const McpLayer = Layer.mergeAll(
  McpServer.toolkit(TodosToolkit).pipe(
    Layer.provide(toToolkitHandlers(TodosToolkit, TodosCapabilities, [CurrentUser])),
  ),
  McpServer.toolkit(TodosCodeMode.toolkit).pipe(
    Layer.provide(toCodeModeHandlers(TodosCodeMode, [CurrentUser])),
  ),
).pipe(Layer.provide(McpTransportLayer));
