import { createBrowserRouter } from "react-router";
import type { RouteObject } from "react-router";

import { CapturePage } from "../features/capture/index.ts";
import { HomePage } from "../features/home/index.ts";
import { AppLayout } from "./app-layout.tsx";
import { NotFoundPage, RouteError } from "./route-error.tsx";

export const routes: Array<RouteObject> = [
  {
    element: <AppLayout />,
    hydrateFallbackElement: <div className="min-h-svh" />,
    errorElement: <RouteError />,
    children: [
      { index: true, element: <HomePage /> },
      { path: "capture", element: <CapturePage /> },
      { path: "*", element: <NotFoundPage /> },
    ],
  },
];

export const router = createBrowserRouter(routes);
