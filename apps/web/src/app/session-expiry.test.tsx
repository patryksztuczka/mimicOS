import { RegistryContext } from "@effect/atom-react";
import { sessionExpiries } from "@mimic-os/client-runtime/session";
import { render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { useContext } from "react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { describe, expect, it } from "vite-plus/test";

import { SignedInLayout } from "./signed-in-layout.tsx";

const PrivatePage = () => {
  const registry = useContext(RegistryContext);

  return (
    <button type="button" onClick={() => registry.update(sessionExpiries, (count) => count + 1)}>
      lose the session
    </button>
  );
};

const renderPrivatePage = () => {
  const router = createMemoryRouter(
    [
      { element: <SignedInLayout />, children: [{ path: "private", element: <PrivatePage /> }] },
      { path: "sign-in", element: <p>sign in</p> },
    ],
    { initialEntries: ["/private?x=1"] },
  );

  render(<RouterProvider router={router} />);

  return router;
};

describe("session expiry", () => {
  it("sends the user to sign in when the session is gone", async () => {
    const router = renderPrivatePage();

    await userEvent.click(await screen.findByRole("button", { name: "lose the session" }));

    expect(await screen.findByText("sign in")).toBeInTheDocument();
    expect(router.state.location.search).toBe("?redirectTo=%2Fprivate%3Fx%3D1&expired=1");
  });

  it("stays on the page while the session holds", async () => {
    const router = renderPrivatePage();

    expect(await screen.findByRole("button", { name: "lose the session" })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe("/private");
  });
});
