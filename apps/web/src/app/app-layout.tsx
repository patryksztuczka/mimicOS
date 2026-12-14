import { Link, Outlet } from "react-router";

import { m } from "../paraglide/messages.js";
import { REPOSITORY_URL } from "../shared/brand/links.ts";
import { Wordmark } from "../shared/brand/wordmark.tsx";

export const AppLayout = () => (
  <div className="mx-auto flex min-h-svh max-w-[768px] flex-col gap-10 px-6 py-9">
    <header className="flex items-center justify-between gap-4">
      <h1>
        <Link to="/" className="text-[30px]">
          <Wordmark />
        </Link>
      </h1>
      <nav className="flex items-center gap-5">
        <a
          href={REPOSITORY_URL}
          className="text-[15px] font-medium text-muted-foreground transition-colors hover:text-foreground"
        >
          {m.nav_github()}
        </a>
      </nav>
    </header>
    <main className="flex-1">
      <Outlet />
    </main>
  </div>
);
