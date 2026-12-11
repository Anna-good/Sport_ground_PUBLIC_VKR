import { refreshSession } from '@/shared/api/session';
import { rememberOwner, requestWorkoutSync } from '@/shared/offline';
import { texts } from '../texts';

export type CurrentUser = {
  id: number;
  email: string;
  display_name: string | null;
  role: 'user' | 'content_admin' | 'customer_representative';
};

type LoginData = {
  email: string;
  password: string;
};

type RegisterData = LoginData & {
  consent_accepted: boolean;
  terms_accepted: boolean;
};

async function post(path: string, body?: LoginData | RegisterData) {
  return fetch(path, {
    method: 'POST',
    credentials: 'same-origin',
    ...(body === undefined
      ? {}
      : {
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        }),
  });
}

async function apiError(response: Response, fallback: string) {
  if (response.status === 429) {
    return new Error(texts.slishkomMnogoPopytokPodozhditeMinutuI);
  }

  const data = await response.json().catch(() => null);

  return new Error(typeof data?.detail === 'string' ? data.detail : fallback);
}

export async function registerAccount(data: RegisterData) {
  const response = await post('/api/auth/register', data);

  if (!response.ok) {
    throw await apiError(response, texts.neUdalosZaregistrirovatsyaProverteDannyeFormy);
  }
}

export async function loginAccount(data: LoginData) {
  const response = await post('/api/auth/login', data);

  if (response.status === 401) {
    throw new Error(texts.nevernyyEmailIliParol);
  }

  if (!response.ok) {
    throw await apiError(response, texts.neUdalosVoytiPoprobuyteEschyoRaz);
  }
  const user = await response.json() as CurrentUser;
  await rememberOwner(user.id).catch(() => {});
  requestWorkoutSync();
}


function requestCurrentUser(signal?: AbortSignal) {
  return fetch('/api/me', { credentials: 'same-origin', signal });
}

export async function loadCurrentUser(signal?: AbortSignal): Promise<CurrentUser | null> {
  let response = await requestCurrentUser(signal);

  if (response.status === 401) {
    const refresh = await refreshSession();

    if (refresh.status === 401) {
      return null;
    }

    if (!refresh.ok) {
      throw await apiError(refresh, texts.neUdalosObnovitSessiyu);
    }

    response = await requestCurrentUser(signal);
  }

  if (response.status === 401) {
    return null;
  }

  if (!response.ok) {
    throw await apiError(response, texts.neUdalosZagruzitProfil);
  }

  return response.json();
}

export async function logoutAccount() {
  const response = await post('/api/auth/logout');

  if (!response.ok) {
    throw await apiError(response, texts.neUdalosVyytiIzAkkaunta);
  }
  await rememberOwner(null).catch(() => {});
}