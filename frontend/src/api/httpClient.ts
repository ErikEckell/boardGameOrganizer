const API_BASE_PATH = '/api';
const NO_CONTENT_STATUS = 204;
const CONNECTION_ERROR_STATUS = 0;

const CONNECTION_ERROR_MESSAGE =
  'No pudimos conectarnos. Revisa tu internet y vuelve a intentarlo.';
const UNKNOWN_ERROR_MESSAGE = 'Algo salió mal. Vuelve a intentarlo en un momento.';

export const UNAUTHORIZED_STATUS = 401;

type FieldErrors = Readonly<Record<string, string>>;
type HttpMethod = 'POST' | 'PUT' | 'PATCH' | 'DELETE';

interface ErrorBody {
  message: string;
  field_errors?: FieldErrors;
}

/** Its message can always be shown to the person using the app. */
export class ApiError extends Error {
  readonly status: number;
  readonly fieldErrors: FieldErrors;

  constructor(status: number, message = UNKNOWN_ERROR_MESSAGE, fieldErrors: FieldErrors = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.fieldErrors = fieldErrors;
  }
}

function isErrorBody(body: unknown): body is ErrorBody {
  return (
    typeof body === 'object' &&
    body !== null &&
    'message' in body &&
    typeof body.message === 'string'
  );
}

async function buildApiError(response: Response): Promise<ApiError> {
  // A crash or a proxy can answer with something that is not JSON.
  const body: unknown = await response.json().catch(() => null);
  return isErrorBody(body)
    ? new ApiError(response.status, body.message, body.field_errors)
    : new ApiError(response.status);
}

async function requestFromApi<ResponseBody>(
  path: string,
  options: RequestInit,
): Promise<ResponseBody> {
  let response: Response;
  try {
    response = await fetch(`${API_BASE_PATH}${path}`, options);
  } catch (error) {
    if (options.signal?.aborted) {
      throw error;
    }
    throw new ApiError(CONNECTION_ERROR_STATUS, CONNECTION_ERROR_MESSAGE);
  }
  if (!response.ok) {
    throw await buildApiError(response);
  }
  if (response.status === NO_CONTENT_STATUS) {
    return undefined as ResponseBody;
  }
  return (await response.json()) as ResponseBody;
}

export function getFromApi<ResponseBody>(
  path: string,
  signal?: AbortSignal,
): Promise<ResponseBody> {
  return requestFromApi<ResponseBody>(path, { signal: signal ?? null });
}

export function sendToApi<ResponseBody>(
  method: HttpMethod,
  path: string,
  body?: unknown,
): Promise<ResponseBody> {
  return requestFromApi<ResponseBody>(path, {
    method,
    ...(body === undefined
      ? {}
      : { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }),
  });
}

export function getErrorMessage(error: unknown): string {
  return error instanceof ApiError ? error.message : UNKNOWN_ERROR_MESSAGE;
}
