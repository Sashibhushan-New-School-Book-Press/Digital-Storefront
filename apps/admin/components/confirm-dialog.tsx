"use client";

import { createContext, useCallback, useContext, useId, useRef, useState } from "react";
import { buttonClass } from "./ui";

/**
 * "Are you sure?" as a pop-up in the middle of the screen, in place of the
 * browser's own `window.confirm`, which Chrome draws at the top of the page
 * in its own style. One dialog for the whole back office, mounted once in
 * app/layout.tsx; any Client Component asks with
 *
 *     const confirm = useConfirm();
 *     if (await confirm("Delete this?", { confirmLabel: "Delete" })) …
 *
 * Esc and "Go back" both answer "no".
 */

export interface ConfirmOptions {
  /** The bold line above the message. */
  title?: string;
  /** The button that says yes. Name the action: "Delete", "Deny order". */
  confirmLabel?: string;
}

type Confirm = (message: string, options?: ConfirmOptions) => Promise<boolean>;

const ConfirmContext = createContext<Confirm | null>(null);

export function useConfirm(): Confirm {
  const confirm = useContext(ConfirmContext);
  if (!confirm) throw new Error("useConfirm() needs a <ConfirmProvider> above it (app/layout.tsx mounts one).");
  return confirm;
}

const CONFIRMED = "confirmed";

export function ConfirmProvider({ children }: { children: React.ReactNode }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const resolveRef = useRef<((answer: boolean) => void) | null>(null);
  const [request, setRequest] = useState<ConfirmOptions & { message: string }>({ message: "" });
  const titleId = useId();
  const messageId = useId();

  const confirm = useCallback<Confirm>((message, options = {}) => {
    const dialog = dialogRef.current;
    if (!dialog) return Promise.resolve(false);
    // A second ask while one is open (it can't normally happen: the dialog
    // blocks the page) answers the first one "no".
    resolveRef.current?.(false);
    setRequest({ ...options, message });
    dialog.returnValue = "";
    if (!dialog.open) dialog.showModal();
    return new Promise<boolean>((resolve) => {
      resolveRef.current = resolve;
    });
  }, []);

  return (
    <ConfirmContext.Provider value={confirm}>
      {children}
      <dialog
        ref={dialogRef}
        aria-labelledby={titleId}
        aria-describedby={messageId}
        onClose={(event) => {
          resolveRef.current?.(event.currentTarget.returnValue === CONFIRMED);
          resolveRef.current = null;
        }}
        className="w-[min(28rem,calc(100vw-2rem))] rounded-tile border border-line-strong bg-ground p-0 text-left text-ink backdrop:bg-ink/30 backdrop:backdrop-blur-sm"
      >
        <div className="p-6">
          <h2 id={titleId} className="font-display text-lg font-bold tracking-[-0.01em] text-ink">
            {request.title ?? "Please confirm"}
          </h2>
          <p id={messageId} className="mt-1.5 text-sm leading-relaxed text-ink-muted">
            {request.message}
          </p>
          {/* "Go back" comes first, so it's what Enter presses when the dialog opens.
              Not "Cancel": next to "Cancel purchase order" that reads both ways. */}
          <div className="mt-6 flex flex-wrap justify-end gap-2.5">
            <button type="button" onClick={() => dialogRef.current?.close()} className={buttonClass("secondary")}>
              Go back
            </button>
            <button
              type="button"
              onClick={() => dialogRef.current?.close(CONFIRMED)}
              className={buttonClass("primary")}
            >
              {request.confirmLabel ?? "Yes, go ahead"}
            </button>
          </div>
        </div>
      </dialog>
    </ConfirmContext.Provider>
  );
}
