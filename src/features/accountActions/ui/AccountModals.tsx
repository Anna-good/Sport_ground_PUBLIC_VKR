import { Inline, Banner, Modal } from '@/shared/ui';
import type { AccountAction, AccountActions } from '../model/useAccountActions';
import { texts } from '../texts';

export function AccountModals({
  actions,
  onSuccess,
}: {
  actions: AccountActions;
  onSuccess: (action: AccountAction) => void;
}) {
  if (actions.modal === null) return null;

  const deleting = actions.modal === 'delete';

  async function handleConfirm() {
    const action = await actions.confirm();

    if (action !== null) {
      onSuccess(action);
    }
  }

  return (
    <Modal
      title={deleting ? texts.udalitAkkaunt : texts.otozvatSoglasie}
      role="alertdialog"
      onClose={actions.close}
    >
      <p className="small muted">
        {deleting
          ? texts.akkauntAnketaIVybrannyeIsklyucheniyaBudut
          : texts.anketaIVybrannyeIsklyucheniyaBudutUdaleny}
      </p>

      {actions.error && (
        <Banner tone="err" icon="info" role="alert">
          {actions.error}
        </Banner>
      )}

      <Inline className="wrap g8">
        <button
          type="button"
          className="btn danger grow"
          onClick={() => void handleConfirm()}
          disabled={actions.pending}
        >
          {actions.pending ? texts.vypolnyaem : deleting ? texts.udalitNavsegda : texts.otozvat}
        </button>

        <button
          type="button"
          className="btn ghost"
          onClick={actions.close}
          disabled={actions.pending}
        >{texts.otmena}</button>
      </Inline>
    </Modal>
  );
}
