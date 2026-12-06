import { RowItem, Icon } from '@/shared/ui';
import type { AccountActions } from '../model/useAccountActions';
import { texts } from '../texts';

export function ConsentRow({ actions }: { actions: AccountActions }) {
  return (
    <RowItem>
      <span className="ico info">
        <Icon name="shield" />
      </span>

      <span className="grow">
        <b>{texts.soglasieNaObrabotkuDannykh}</b>
        <br />
        <span className="small muted">{texts.danoPriRegistratsii}</span>
      </span>

      <button
        type="button"
        className="btn ghost sm"
        onClick={() => actions.open('revoke')}
        disabled={actions.pending}
      >{texts.otozvat}</button>
    </RowItem>
  );
}
