import { render, screen } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { describe, expect, it, vi } from "vite-plus/test";

import { redirectSignedInWith, requireSessionWith } from "./session.ts";

const renderAt = (path: string, signedIn: boolean) => {
  const router = createMemoryRouter(
    [
      {
        middleware: [requireSessionWith({ isSignedIn: () => Promise.resolve(signedIn) })],
        children: [{ path: "private", element: <p>private page</p> }],
      },
      { path: "sign-in", element: <p>sign in page</p> },
    ],
    { initialEntries: [path] },
  );

  render(<RouterProvider router={router} />);

  return router;
};

describe("requireSession", () => {
  it("blocks a protected loader before it can fetch private data", async () => {
    const loadPrivateData = vi.fn<() => null>(() => null);

    const router = createMemoryRouter(
      [
        {
          middleware: [requireSessionWith({ isSignedIn: () => Promise.resolve(false) })],
          children: [{ path: "private", loader: loadPrivateData, element: <p>private page</p> }],
        },
        { path: "sign-in", element: <p>sign in page</p> },
      ],
      { initialEntries: ["/private"] },
    );

    render(<RouterProvider router={router} />);

    expect(await screen.findByText("sign in page")).toBeInTheDocument();
    expect(loadPrivateData).not.toHaveBeenCalled();
  });

  it("sends a visitor to sign-in and remembers where they were going", async () => {
    const router = renderAt("/private?x=1", false);

    expect(await screen.findByText("sign in page")).toBeInTheDocument();
    expect(router.state.location.search).toBe("?redirectTo=%2Fprivate%3Fx%3D1");
  });

  it("lets a signed-in user through", async () => {
    renderAt("/private", true);

    expect(await screen.findByText("private page")).toBeInTheDocument();
  });
});

describe("redirectSignedIn", () => {
  const renderSignInAt = (path: string) => {
    const router = createMemoryRouter(
      [
        {
          path: "sign-in",
          loader: redirectSignedInWith({ isSignedIn: () => Promise.resolve(true) }),
          element: <p>sign in page</p>,
        },
        { path: "private", element: <p>private page</p> },
      ],
      { initialEntries: [path] },
    );

    render(<RouterProvider router={router} />);

    return router;
  };

  it("sends a signed-in user on to where they were going", async () => {
    renderSignInAt("/sign-in?redirectTo=%2Fprivate");

    expect(await screen.findByText("private page")).toBeInTheDocument();
  });
});
