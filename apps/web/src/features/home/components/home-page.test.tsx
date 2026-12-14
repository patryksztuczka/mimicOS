import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { describe, expect, it } from "vite-plus/test";

import { HomePage } from "./home-page.tsx";

const renderPage = () =>
  render(
    <MemoryRouter>
      <HomePage />
    </MemoryRouter>,
  );

describe("HomePage", () => {
  it("shows what the project is", () => {
    renderPage();

    expect(screen.getByRole("heading", { name: /mimicOS/ })).toBeInTheDocument();
    expect(screen.getByText(/Real-time motion capture from ordinary cameras/)).toBeInTheDocument();
  });
});
