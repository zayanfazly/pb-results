'use client';

import { useId, useRef, type ReactNode } from 'react';

export function ResultsDialog({ title, context, children }: { title: string; context?: string; children: ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  return (
    <>
      <button
        type="button"
        className="results-open"
        aria-haspopup="dialog"
        aria-label={context ? `Match results, ${context}` : undefined}
        onClick={() => dialog.current?.showModal()}
      >
        Match results
      </button>
      {/* The panel fills the dialog, so a click on the dialog itself is a click on the backdrop. */}
      <dialog
        ref={dialog}
        className="results"
        aria-labelledby={titleId}
        onClick={(event) => {
          if (event.target === event.currentTarget) event.currentTarget.close();
        }}
      >
        <div className="results-panel">
          <header className="results-head">
            <h2 className="block-title" id={titleId}>
              {title}
            </h2>
            <button type="button" className="results-close" onClick={() => dialog.current?.close()}>
              Close
            </button>
          </header>
          <div className="results-body" tabIndex={0} role="region" aria-labelledby={titleId}>
            {children}
          </div>
        </div>
      </dialog>
    </>
  );
}
