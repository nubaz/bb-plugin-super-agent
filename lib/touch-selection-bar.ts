/**
 * Makes bb's bar over selected text ("Add to chat", "Reply in side chat")
 * work under a finger. In bb 0.52 a tap on it often does nothing
 * (get-bb/bb#10387): iOS may drop the selection, and with it the bar, before
 * the finger lifts, and its own Copy callout covers the bar.
 *
 * Here the action runs as soon as the finger lands, the buttons are finger
 * sized, and on iOS the bar sits below the selection, away from the callout.
 * Remove this once bb handles these taps itself.
 */
import { showPageNotice } from "./page-notice.ts";

const BAR_SELECTOR = '[role="group"][data-touch-selection-passthrough]';
const COMPOSER_SELECTOR = '[data-promptbox] [contenteditable="true"]';
const ADD_TO_CHAT_LABEL = "Add to chat";
const STYLE_TEXT = `@media (pointer: coarse) {
  ${BAR_SELECTOR} button { min-height: 44px; padding: 0 12px; font-size: 14px; }
}`;
/** Room for the selection handle between the text and the bar. */
const HANDLE_GAP_PX = 24;
const EDGE_GAP_PX = 8;
/** bb draws the bar a few frames after the selection settles, then animates it in. */
const PLACE_DELAYS_MS = [50, 200, 500] as const;
const COMPOSER_CHECK_MS = 300;
const IOS_DEVICE_PATTERN = /\b(?:iPad|iPhone|iPod)\b/u;

/** iPadOS calls itself a Mac, but a Mac has no touch points. */
function isIos(device: { userAgent: string; platform: string; maxTouchPoints: number }): boolean {
  return (
    IOS_DEVICE_PATTERN.test(device.userAgent) ||
    (device.platform === "MacIntel" && device.maxTouchPoints > 1)
  );
}

/** The bar's top edge: under the selection, but always inside the window. */
function barTop(selectionBottom: number, barHeight: number, windowHeight: number): number {
  const lowest = windowHeight - barHeight - EDGE_GAP_PX;
  return Math.max(EDGE_GAP_PX, Math.min(selectionBottom + HANDLE_GAP_PX, lowest));
}

function barButton(target: EventTarget | null): HTMLButtonElement | null {
  const button = target instanceof Element ? target.closest("button") : null;
  return button?.closest(BAR_SELECTOR) ? button : null;
}

function placeBelowSelection(root: Document): void {
  const bar = root.querySelector<HTMLElement>(BAR_SELECTOR);
  const selection = root.getSelection();
  if (bar === null || selection === null || selection.rangeCount === 0 || selection.isCollapsed) {
    return;
  }
  const selected = selection.getRangeAt(0).getBoundingClientRect();
  const current = bar.getBoundingClientRect();
  const shift = Number.parseFloat(bar.style.translate.split(" ")[1] ?? "0");
  const wanted = barTop(selected.bottom, current.height, root.documentElement.clientHeight);
  bar.style.translate = `0px ${Math.round(shift + wanted - current.top)}px`;
}

function composerText(root: Document): string {
  return Array.from(root.querySelectorAll(COMPOSER_SELECTOR), (editor) => editor.textContent).join(
    "",
  );
}

/** On a phone the folded composer hides an added quote, so say that it arrived. */
function confirmQuote(root: Document, textBefore: string): void {
  setTimeout(() => {
    if (composerText(root) !== textBefore) {
      showPageNotice(root, "Added to your message");
    }
  }, COMPOSER_CHECK_MS);
}

function installTouchSelectionBar(root: Document): () => void {
  const view = root.defaultView;
  if (view === null) {
    return () => undefined;
  }
  const style = root.createElement("style");
  style.textContent = STYLE_TEXT;
  root.head.append(style);

  let timers: ReturnType<typeof setTimeout>[] = [];
  const clearTimers = () => {
    for (const timer of timers) {
      clearTimeout(timer);
    }
    timers = [];
  };
  const schedulePlacement = () => {
    clearTimers();
    timers = PLACE_DELAYS_MS.map((delay) => setTimeout(() => placeBelowSelection(root), delay));
  };
  // bb arms its own tap handling on pointerdown and would then ignore the click made below.
  const onPointerDown = (event: PointerEvent) => {
    if (event.pointerType === "touch" && barButton(event.target) !== null) {
      event.stopImmediatePropagation();
    }
  };
  const onTouchStart = (event: TouchEvent) => {
    const button = barButton(event.target);
    if (button === null || button.disabled) {
      return;
    }
    // Keeps the selection, and stops a late click on whatever is under the closed bar.
    event.preventDefault();
    event.stopImmediatePropagation();
    const textBefore = composerText(root);
    const addsQuote = button.textContent?.trim() === ADD_TO_CHAT_LABEL;
    button.click();
    if (addsQuote) {
      confirmQuote(root, textBefore);
    }
  };

  const movesBar = isIos(view.navigator);
  view.addEventListener("pointerdown", onPointerDown, { capture: true });
  view.addEventListener("touchstart", onTouchStart, { capture: true, passive: false });
  if (movesBar) {
    root.addEventListener("selectionchange", schedulePlacement);
    root.addEventListener("touchend", schedulePlacement, { passive: true });
  }
  return () => {
    clearTimers();
    style.remove();
    view.removeEventListener("pointerdown", onPointerDown, { capture: true });
    view.removeEventListener("touchstart", onTouchStart, { capture: true });
    root.removeEventListener("selectionchange", schedulePlacement);
    root.removeEventListener("touchend", schedulePlacement);
  };
}

export { barTop, installTouchSelectionBar, isIos };
