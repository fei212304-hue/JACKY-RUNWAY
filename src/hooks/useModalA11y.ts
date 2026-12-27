import { useEffect, type RefObject } from "react";

const FOCUSABLE =
  'button:not([disabled]), a[href], input:not([disabled]), textarea:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * Small focus trap for the right-hand drawers: focus moves to [data-autofocus]
 * (or the first focusable), Tab cycles inside, Escape closes, and the element
 * that opened the drawer receives focus again afterwards.
 */
export function useModalA11y(
  dialogRef: RefObject<HTMLElement | null>,
  onClose: () => void,
): void {
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const previous = document.activeElement as HTMLElement | null;

    const getFocusable = () =>
      Array.from(dialog.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
        (element) => element.getClientRects().length > 0,
      );

    const first =
      dialog.querySelector<HTMLElement>("[data-autofocus]") ?? getFocusable()[0];
    const focusTimer = window.setTimeout(() => first?.focus({ preventScroll: true }), 30);

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
        return;
      }
      if (event.key !== "Tab") return;
      const focusable = getFocusable();
      if (focusable.length === 0) {
        event.preventDefault();
        return;
      }
      const firstNode = focusable[0];
      const lastNode = focusable[focusable.length - 1];
      const active = document.activeElement;
      if (event.shiftKey && (active === firstNode || !dialog.contains(active))) {
        event.preventDefault();
        lastNode.focus();
      } else if (!event.shiftKey && active === lastNode) {
        event.preventDefault();
        firstNode.focus();
      }
    };

    document.addEventListener("keydown", onKeyDown);
    return () => {
      window.clearTimeout(focusTimer);
      document.removeEventListener("keydown", onKeyDown);
      if (previous && document.contains(previous)) {
        window.setTimeout(() => previous.focus({ preventScroll: true }), 0);
      }
    };
  }, [dialogRef, onClose]);
}
