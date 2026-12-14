import { createBrowserRouter } from "react-router";
import type { RouteObject } from "react-router";

import { WelcomePage } from "../features/welcome/index.ts";
import { AppLayout } from "./app-layout.tsx";
import { NotFoundPage, RouteError } from "./route-error.tsx";

export const routes: Array<RouteObject> = [
  {
    element: <AppLayout />,
    hydrateFallbackElement: <div className="min-h-svh" />,
    errorElement: <RouteError />,
    children: [
      { index: true, element: <WelcomePage /> },
      { path: "*", element: <NotFoundPage /> },
    ],
  },
];

export const router = createBrowserRouter(routes);
