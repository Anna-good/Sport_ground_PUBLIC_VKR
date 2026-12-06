import { refreshSession } from './session';
import { texts } from './texts';

export class AuthRequestError extends Error {
  constructor(readonly status: number, message: string) {
    super(message);
  }
}

export async function authRequest<T>(path: string, options?: RequestInit): Promise<T> {
  const send = () => fetch(path, { credentials: 'same-origin', ...options });
  let response = await send();
  if (response.status === 401 && (await refreshSession()).ok) response = await send();
  if (response.status === 204) return undefined as T;
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    const detail = data?.detail;
    const errorList = Array.isArray(detail) ? detail.map((entry) => {
      const path = Array.isArray(entry.loc) ? entry.loc.slice(1).join('.') : '';
      return (path ? path + ' · ' : '') + entry.msg;
    }).join('; ') : undefined;
    throw new AuthRequestError(response.status,
      typeof detail === 'string' ? detail : errorList || texts.neUdalosVypolnitZapros);
  }
  if (data === null) throw new Error(texts.serverVernulPustoyOtvet);
  return data;
}

export function jsonBody(method: 'POST' | 'PUT', payload: unknown): RequestInit {
  return { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) };
}
