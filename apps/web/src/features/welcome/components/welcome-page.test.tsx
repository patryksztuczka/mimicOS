import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { describe, expect, it } from "vite-plus/test";

import { WelcomePage } from "./welcome-page.tsx";

const renderPage = () =>
  render(
    <MemoryRouter>
      <WelcomePage />
    </MemoryRouter>,
  );

describe("WelcomePage", () => {
  it("shows what the project is", () => {
    renderPage();

    expect(screen.getByRole("heading", { name: /Mistakes stop at the dam/ })).toBeInTheDocument();
  });

  it("lets keyboard users poke the beaver", () => {
    renderPage();

    expect(screen.getByRole("button", { name: "Poke the beaver" })).toBeInTheDocument();
  });
});
