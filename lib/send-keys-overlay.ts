import { useSettings } from "@get-bb/plugin-sdk/app";
// biome-ignore lint/correctness/noUndeclaredDependencies: bb's plugin host provides react at runtime; package.json deliberately lists only @types/react.
import { useEffect } from "react";
import { installSendKeys } from "@/lib/composer-keys.ts";

const SEND_KEYS_OVERLAY_ID = "send-keys";

/** Holds the app-wide send keys for as long as the `appWideSendKeys` setting is on. Renders nothing. */
function SendKeysOverlay(): null {
  const { values, isLoading } = useSettings();
  const isOn = !isLoading && values?.["appWideSendKeys"] !== false;
  useEffect(() => (isOn ? installSendKeys(document) : undefined), [isOn]);
  return null;
}

export { SEND_KEYS_OVERLAY_ID, SendKeysOverlay };
