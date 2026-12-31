import { useSettings } from "@get-bb/plugin-sdk/app";
// biome-ignore lint/correctness/noUndeclaredDependencies: bb's plugin host provides react at runtime; package.json deliberately lists only @types/react.
import { useEffect } from "react";
import { installAltEnterSend, installDraftChord, installSendKeys } from "@/lib/composer-keys.ts";
import { showPageNotice } from "@/lib/page-notice.ts";
import { installTouchSelectionBar } from "@/lib/touch-selection-bar.ts";

const SEND_KEYS_OVERLAY_ID = "send-keys";

/** Whether the plugin's send keys apply; off until the settings are read. */
function useAppWideSendKeys(): boolean {
  const { values, isLoading } = useSettings();
  return !isLoading && values?.["appWideSendKeys"] !== false;
}

/** Which keys the settings ask for; the app-wide send keys win when both are on. */
function useSendKeysInstaller(): ((root: Document) => () => void) | null {
  const { values, isLoading } = useSettings();
  const isAppWide = useAppWideSendKeys();
  if (isAppWide) {
    return installSendKeys;
  }
  return !isLoading && values?.["altEnterSends"] === true ? installAltEnterSend : null;
}

function installDraftChordWithNotice(root: Document): () => void {
  return installDraftChord(root, () => showPageNotice(root, "Saved as draft"));
}

/** Holds the input fixes the settings ask for while they are on. Renders nothing. */
function SendKeysOverlay(): null {
  const install = useSendKeysInstaller();
  const { values, isLoading } = useSettings();
  const isAppWide = useAppWideSendKeys();
  const savesDrafts = !(isLoading || isAppWide) && values?.["modEnterSavesDraft"] === true;
  const fixesTouchBar = !isLoading && values?.["touchSelectionBar"] === true;
  useEffect(() => install?.(document), [install]);
  useEffect(() => (savesDrafts ? installDraftChordWithNotice(document) : undefined), [savesDrafts]);
  useEffect(
    () => (fixesTouchBar ? installTouchSelectionBar(document) : undefined),
    [fixesTouchBar],
  );
  return null;
}

export { SEND_KEYS_OVERLAY_ID, SendKeysOverlay, useAppWideSendKeys };
