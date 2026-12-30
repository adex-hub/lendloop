"use client";

import { Dialog as BaseDialog } from "@base-ui/react/dialog";
import { type ReactNode, useRef } from "react";
import type { Action } from "@/lib/errors";
import { useAction } from "@/lib/use-action";
import { ErrorNote } from "./ui";

type DialogProps = {
  title: string;
  onClose: () => void;
  children: ReactNode;
};

// Render it only while it should be open. A click outside does not close it,
// so nobody loses a half-filled form by accident.
export function Dialog({ title, onClose, children }: DialogProps) {
  const popup = useRef<HTMLDivElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  return (
    <BaseDialog.Root
      open
      disablePointerDismissal
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <BaseDialog.Portal>
        <BaseDialog.Backdrop className="backdrop" />
        <BaseDialog.Popup
          ref={popup}
          className="dialog"
          // Start on the first field, or on the title, so that Enter pressed
          // too soon cannot confirm something that can't be undone.
          initialFocus={() =>
            popup.current?.querySelector<HTMLElement>("input[type=text]") ??
            heading.current
          }
        >
          <BaseDialog.Title ref={heading} tabIndex={-1}>
            {title}
          </BaseDialog.Title>
          {children}
        </BaseDialog.Popup>
      </BaseDialog.Portal>
    </BaseDialog.Root>
  );
}

type ConfirmDialogProps = {
  title: string;
  children: ReactNode;
  confirm: string;
  busy: string;
  keep?: string;
  danger?: boolean;
  action?: Action;
  onConfirm: () => Promise<unknown>;
  onDone: () => void;
  onClose: () => void;
};

export function ConfirmDialog({
  title,
  children,
  confirm,
  busy: busyLabel,
  keep = "Keep it",
  danger = false,
  action,
  onConfirm,
  onDone,
  onClose,
}: ConfirmDialogProps) {
  const { busy, error, run } = useAction(action);
  return (
    <Dialog title={title} onClose={onClose}>
      {children}
      <ErrorNote error={error} />
      <div className="foot">
        <button
          type="button"
          className={`btn ${danger ? "btn-danger" : "btn-primary"}`}
          aria-disabled={busy}
          onClick={async () => {
            if (await run(onConfirm)) onDone();
          }}
        >
          {busy ? busyLabel : confirm}
        </button>
        <button type="button" className="btn" onClick={onClose}>
          {keep}
        </button>
      </div>
    </Dialog>
  );
}
