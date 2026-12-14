import { RegistryProvider } from "@effect/atom-react";
import { clientLayer } from "@mimic-os/client-runtime/atom-runtime";
import { SignInMethodsClient } from "@mimic-os/client-runtime/identity";
import { TodosClient } from "@mimic-os/client-runtime/todos";
import { SignInMethods } from "@mimic-os/domain/identity/sign-in-methods";
import type { SocialProvider } from "@mimic-os/domain/identity/sign-in-methods";
import { render } from "@testing-library/react";
import { Effect, Layer } from "effect";
import { Atom } from "effect/reactivity";
import type { ReactElement } from "react";
import { createMemoryRouter, RouterProvider } from "react-router";

import type { AuthGateway, AuthOutcome, RedirectOutcome } from "../api/auth-client.ts";
import { AuthGatewayProvider } from "../api/auth-gateway-context.tsx";

const ok = (): Promise<AuthOutcome> => Promise.resolve({ ok: true });

const stay = (): Promise<RedirectOutcome> => Promise.resolve({ ok: true, url: undefined });

export const fakeAuthGateway = (overrides: Partial<AuthGateway> = {}): AuthGateway => ({
  isSignedIn: () => Promise.resolve(false),
  signInEmail: stay,
  signUpEmail: ok,
  signInSocial: stay,
  sendVerificationEmail: ok,
  requestPasswordReset: ok,
  resetPassword: ok,
  followRedirect: () => undefined,
  ...overrides,
});

const clientsFor = (providers: ReadonlyArray<SocialProvider>) =>
  Layer.mergeAll(
    Layer.succeed(
      SignInMethodsClient,
      SignInMethodsClient.of({
        list: Effect.succeed(
          new SignInMethods({ emailVerificationRequired: true, socialProviders: [...providers] }),
        ),
      }),
    ),
    Layer.mock(TodosClient, {}),
  );

export const renderAuthPage = (
  page: ReactElement,
  options: {
    readonly path: string;
    readonly gateway?: AuthGateway;
    readonly providers?: ReadonlyArray<SocialProvider>;
  },
) => {
  const router = createMemoryRouter(
    [
      { path: new URL(options.path, "http://test.invalid").pathname, element: page },
      { path: "*", element: <p>elsewhere</p> },
    ],
    { initialEntries: [options.path] },
  );

  render(
    <RegistryProvider
      initialValues={[Atom.initialValue(clientLayer, clientsFor(options.providers ?? []))]}
    >
      <AuthGatewayProvider gateway={options.gateway ?? fakeAuthGateway()}>
        <RouterProvider router={router} />
      </AuthGatewayProvider>
    </RegistryProvider>,
  );

  return router;
};
