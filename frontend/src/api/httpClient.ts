const API_BASE_PATH = '/api';

export class ApiError extends Error {
  readonly status: number;

  constructor(status: number) {
    super(`The API answered with status ${String(status)}`);
    this.name = 'ApiError';
    this.status = status;
  }
}

export async function getFromApi<ResponseBody>(
  path: string,
  signal?: AbortSignal,
): Promise<ResponseBody> {
  const response = await fetch(`${API_BASE_PATH}${path}`, { signal: signal ?? null });
  if (!response.ok) {
    throw new ApiError(response.status);
  }
  return (await response.json()) as ResponseBody;
}
