'use client';

import { useActionState, useId, useRef } from 'react';
import { deleteSession, type DeleteState } from './actions';

const START: DeleteState = {};

export function DeleteSession({ id, name }: { id: string; name: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [state, action, pending] = useActionState(deleteSession, START);
  const fieldId = useId();

  return (
    <>
      <button type="button" className="delete-open" aria-haspopup="dialog" aria-label={`Delete ${name}`} onClick={() => dialog.current?.showModal()}>
        Delete
      </button>
      <dialog ref={dialog} className="results" aria-labelledby={`${fieldId}-title`}>
        <form action={action} className="confirm">
          <h2 className="block-title" id={`${fieldId}-title`}>
            Delete {name}?
          </h2>
          <p>This removes its scores and standings from the server and can’t be undone. The copy on the phone stays, and syncing it again brings it back.</p>
          <input type="hidden" name="id" value={id} />
          <label htmlFor={`${fieldId}-password`}>Password</label>
          <input
            id={`${fieldId}-password`}
            className="confirm-password"
            type="password"
            name="password"
            inputMode="numeric"
            autoComplete="off"
            required
            aria-invalid={state.error ? true : undefined}
            aria-describedby={`${fieldId}-error`}
          />
          <p className="confirm-error" id={`${fieldId}-error`} role="alert">
            {state.error}
          </p>
          <div className="confirm-actions">
            <button type="button" className="refresh" onClick={() => dialog.current?.close()}>
              Cancel
            </button>
            <button type="submit" className="delete-confirm" disabled={pending}>
              {pending ? 'Deleting' : 'Delete session'}
            </button>
          </div>
        </form>
      </dialog>
    </>
  );
}
