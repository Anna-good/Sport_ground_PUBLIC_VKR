import { useState } from 'react';
import { refreshSession } from '@/shared/api/session';
import { forgetAccountData } from '@/shared/offline';
import { texts } from '../texts';

export type AccountAction = 'delete' | 'revoke';
export type AccountModal = AccountAction | null;

const actionPaths: Record<AccountAction, string> = {
  delete: '/api/me/account/delete',
  revoke: '/api/me/consent/revoke',
};

async function requestAccountAction(action: AccountAction) {
  const request = () => fetch(actionPaths[action], {
    method: 'POST',
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ confirm: true }),
  });

  let response = await request();

  if (response.status === 401) {
    const refresh = await refreshSession();

    if (refresh.status === 401) {
      throw new Error(texts.sessiyaZakonchilasVoyditeZanovoIPovtorite);
    }

    if (!refresh.ok) {
      throw new Error(texts.neUdalosObnovitSessiyuPoprobuyteEschyo);
    }

    response = await request();
  }

  if (response.status === 401) {
    throw new Error(texts.sessiyaZakonchilasVoyditeZanovoIPovtorite);
  }

  if (response.status !== 204) {
    const data = await response.json().catch(() => null);

    throw new Error(
      typeof data?.detail === 'string'
        ? data.detail
        : texts.serverNePodtverdilDeystviePoprobuyteEschyo,
    );
  }
}

export function useAccountActions() {
  const [modal, setModal] = useState<AccountModal>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');

  function open(action: AccountAction) {
    if (pending) return;

    setError('');
    setModal(action);
  }

  function close() {
    if (pending) return;

    setError('');
    setModal(null);
  }

  async function confirm(): Promise<AccountAction | null> {
    if (modal === null || pending) return null;

    const action = modal;
    setError('');
    setPending(true);

    try {
      await requestAccountAction(action);
      await forgetAccountData().catch(() => {});
      setModal(null);
      return action;
    } catch (err) {
      setError(
        err instanceof TypeError
          ? texts.neUdalosSvyazatsyaSServeromProverte
          : err instanceof Error ? err.message : texts.neUdalosVypolnitDeystvie,
      );
      return null;
    } finally {
      setPending(false);
    }
  }

  return { modal, pending, error, open, close, confirm };
}

export type AccountActions = ReturnType<typeof useAccountActions>;
