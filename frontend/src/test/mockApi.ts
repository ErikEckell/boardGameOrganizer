import { vi } from 'vitest';

export interface MockedAnswer {
  status?: number;
  body?: unknown;
}

type MockedRoute = MockedAnswer | ((body: unknown, parameters: URLSearchParams) => MockedAnswer);

/** Keys look like `POST /auth/login`. A request nobody expected answers 404, as the API would. */
export type MockedRoutes = Record<string, MockedRoute>;

const NO_CONTENT_STATUS = 204;

export const LOGGED_OUT: MockedAnswer = {
  status: 401,
  body: { message: 'Inicia sesión para continuar.', field_errors: {} },
};
export const ERIK = { id: 1, username: 'erik', email: 'erik@example.com' };

/** Answers requests as the API would. Routes can be changed while the test runs. */
export function mockApi(routes: MockedRoutes) {
  const fetchMock = vi.fn((url: string, options: RequestInit = {}) => {
    const [path = '', query = ''] = url.replace(/^\/api/, '').split('?');
    const route = routes[`${options.method ?? 'GET'} ${path}`] ?? { status: 404, body: null };
    const requestBody: unknown =
      typeof options.body === 'string' ? JSON.parse(options.body) : undefined;
    const { status = 200, body = null } =
      typeof route === 'function' ? route(requestBody, new URLSearchParams(query)) : route;
    return Promise.resolve(
      status === NO_CONTENT_STATUS
        ? new Response(null, { status })
        : Response.json(body, { status }),
    );
  });
  vi.stubGlobal('fetch', fetchMock);
  return { routes, fetchMock };
}
