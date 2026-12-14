import { createBrowserRouter } from "react-router";
import type { RouteObject } from "react-router";

import { HomePage } from "../features/home/index.ts";
import { loadCaptureAdapters } from "../runtime.ts";
import { AppLayout } from "./app-layout.tsx";
import { NotFoundPage, RouteError } from "./route-error.tsx";

const loadCapturePage = async () => {
  const [{ CapturePage }] = await Promise.all([
    import("../features/capture/index.ts"),
    loadCaptureAdapters(),
  ]);

  return { Component: CapturePage };
};

export const routes: Array<RouteObject> = [
  {
    element: <AppLayout />,
    hydrateFallbackElement: <div className="min-h-svh" />,
    errorElement: <RouteError />,
    children: [
      { index: true, element: <HomePage /> },
      { path: "capture", lazy: loadCapturePage },
      { path: "*", element: <NotFoundPage /> },
    ],
  },
];

export const router = createBrowserRouter(routes);
