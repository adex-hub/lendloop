"use client";

import { Dialog as BaseDialog } from "@base-ui/react/dialog";
import { type ReactNode, useRef } from "react";
import type { Action } from "@/lib/errors";
import { useAction } from "@/lib/use-action";
import { button } from "./button";
import { ErrorNote } from "./ui";

type DialogProps = {
  title: string;
  onClose: () => void;
  // For forms, so that a stray click outside can't lose what was typed.
  ignoreClicksOutside?: boolean;
  children: ReactNode;
};

// Render it only while it should be open.
export function Dialog({
  title,
  onClose,
  ignoreClicksOutside = false,
  children,
}: DialogProps) {
  const popup = useRef<HTMLDivElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  return (
    <BaseDialog.Root
      open
      disablePointerDismissal={ignoreClicksOutside}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <BaseDialog.Portal>
        <BaseDialog.Backdrop className="fixed inset-0 z-20 bg-ink/50" />
        <BaseDialog.Popup
          ref={popup}
          className="fixed inset-0 z-21 m-auto grid h-fit max-h-[calc(100dvh-24px)] w-[min(540px,calc(100vw-24px))] animate-pop gap-4 overflow-auto overscroll-contain rounded-pic bg-white p-5 wrap-anywhere shadow-[0_24px_80px_#0005] md:p-6.5"
          // Start on the first field, or on the title, so that Enter pressed
          // too soon cannot confirm something that can't be undone.
          initialFocus={() =>
            popup.current?.querySelector<HTMLElement>("input[type=text]") ??
            heading.current
          }
        >
          <BaseDialog.Title ref={heading} tabIndex={-1} className="text-[23px]">
            {title}
          </BaseDialog.Title>
          {children}
        </BaseDialog.Popup>
      </BaseDialog.Portal>
    </BaseDialog.Root>
  );
}

// On the right, with the main button last. On phones they share the full width.
export function DialogActions({ children }: { children: ReactNode }) {
  return (
    <div className="flex flex-wrap justify-end gap-2.5 max-sm:*:flex-1">
      {children}
    </div>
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
      <DialogActions>
        <button type="button" className={button()} onClick={onClose}>
          {keep}
        </button>
        <button
          type="button"
          className={button({ tone: danger ? "danger" : "primary" })}
          aria-disabled={busy}
          onClick={async () => {
            if (await run(onConfirm)) onDone();
          }}
        >
          {busy ? busyLabel : confirm}
        </button>
      </DialogActions>
    </Dialog>
  );
}
