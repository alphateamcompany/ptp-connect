"use client";

import React, { createContext, useCallback, useContext, useEffect, useRef } from "react";
import { cn } from "@/lib/utils";

const SidePanelContext = createContext<(() => void) | null>(null);

/**
 * Returns a callback that plays the slide-out exit animation before calling `onClose`.
 * Falls back to a no-op if used outside `<SidePanel>`.
 */
export function useSidePanelClose() {
  return useContext(SidePanelContext);
}

interface SidePanelProps {
  isOpen: boolean;
  onClose: () => void;
  ariaLabelledBy?: string;
  ariaLabel?: string;
  disableClose?: boolean;
  className?: string;
  children: React.ReactNode;
}

/**
 * Reusable right-hand slide-over side panel backed by the native `<dialog>`
 * top-layer element with light-dismiss, Esc support, and smooth slide transitions.
 */
export function SidePanel({
  isOpen,
  onClose,
  ariaLabelledBy,
  ariaLabel,
  disableClose = false,
  className,
  children,
}: SidePanelProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const isClosingRef = useRef(false);
  const onCloseRef = useRef(onClose);
  const disableCloseRef = useRef(disableClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    disableCloseRef.current = disableClose;
  }, [disableClose]);

  const finishClose = useCallback(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (dialog.open) {
      dialog.close();
    }
    dialog.removeAttribute("data-closing");
    isClosingRef.current = false;
  }, []);

  const animateAndClose = useCallback(
    async (notifyParent: boolean) => {
      const dialog = dialogRef.current;
      if (!dialog || !dialog.open || isClosingRef.current || disableCloseRef.current) {
        return;
      }

      isClosingRef.current = true;
      dialog.setAttribute("data-closing", "");

      const animations = dialog.getAnimations({ subtree: true });
      if (animations.length > 0) {
        await Promise.race([
          Promise.allSettled(animations.map((a) => a.finished)),
          new Promise((resolve) => setTimeout(resolve, 400)),
        ]);
      }

      finishClose();
      if (notifyParent) {
        onCloseRef.current();
      }
    },
    [finishClose]
  );

  // Sync `isOpen` prop with native top-layer `<dialog>` state
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (isOpen) {
      dialog.removeAttribute("data-closing");
      isClosingRef.current = false;
      if (!dialog.open) {
        dialog.showModal();
      }
    } else if (dialog.open) {
      void animateAndClose(false);
    }
  }, [isOpen, animateAndClose]);

  // Handle native `cancel` (Esc / closedby light-dismiss) + Safari pointer light-dismiss fallback
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const handleCancel = (e: Event) => {
      e.preventDefault();
      if (!disableCloseRef.current) {
        void animateAndClose(true);
      }
    };

    const isOutside = (e: PointerEvent) => {
      const rect = dialog.getBoundingClientRect();
      return (
        e.clientX < rect.left ||
        e.clientX > rect.right ||
        e.clientY < rect.top ||
        e.clientY > rect.bottom
      );
    };

    let pressedOutside = false;

    const handlePointerDown = (e: PointerEvent) => {
      pressedOutside = isOutside(e);
    };

    const handlePointerUp = (e: PointerEvent) => {
      if (pressedOutside && isOutside(e) && !disableCloseRef.current) {
        void animateAndClose(true);
      }
      pressedOutside = false;
    };

    dialog.addEventListener("cancel", handleCancel);
    dialog.addEventListener("pointerdown", handlePointerDown);
    dialog.addEventListener("pointerup", handlePointerUp);

    return () => {
      dialog.removeEventListener("cancel", handleCancel);
      dialog.removeEventListener("pointerdown", handlePointerDown);
      dialog.removeEventListener("pointerup", handlePointerUp);
    };
  }, [animateAndClose]);

  const requestClose = useCallback(() => {
    void animateAndClose(true);
  }, [animateAndClose]);

  return (
    <SidePanelContext.Provider value={requestClose}>
      <dialog
        ref={dialogRef}
        aria-labelledby={ariaLabelledBy}
        aria-label={ariaLabel}
        {...({ closedby: disableClose ? "none" : "any" } as Record<string, unknown>)}
        className={cn(
          "side-panel-dialog fixed inset-y-0 right-0 z-50 h-dvh max-h-dvh w-full sm:max-w-xl bg-white shadow-2xl border-l border-slate-200/90 flex-col overflow-hidden focus:outline-none",
          className
        )}
      >
        {children}
      </dialog>
    </SidePanelContext.Provider>
  );
}
