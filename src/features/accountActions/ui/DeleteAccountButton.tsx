import { Icon } from '@/shared/ui';
import type { AccountActions } from '../model/useAccountActions';
import { texts } from '../texts';

export function DeleteAccountButton({ actions }: { actions: AccountActions }) {
  return (
    <button
      type="button"
      className="btn danger"
      onClick={() => actions.open('delete')}
      disabled={actions.pending}
    >
      <Icon name="trash" size="s" />{texts.udalitAkkauntIDannye}</button>
  );
}
