/** What Enter does in the plugin's own composer, with its send keys on and off. */
import assert from "node:assert/strict";
import { altEnterModifiersFor, ownComposerAction, savesDraft } from "../lib/composer-keys.ts";
import { barTop, isIos } from "../lib/touch-selection-bar.ts";
import { runSteps, type Step } from "./smoke-support.ts";

const PLAIN = {
  key: "Enter",
  code: "Enter",
  shiftKey: false,
  ctrlKey: false,
  metaKey: false,
  altKey: false,
};
const COMMAND = { ...PLAIN, metaKey: true };
const CONTROL = { ...PLAIN, ctrlKey: true };
const SHIFT = { ...PLAIN, shiftKey: true };
const ALT = { ...PLAIN, altKey: true };
const LETTER = { ...PLAIN, key: "a", code: "KeyA" };

function enterFollowsTheSetting(): Promise<void> {
  const actions = (usesPluginKeys: boolean) =>
    [PLAIN, COMMAND, CONTROL, SHIFT, LETTER].map((press) =>
      ownComposerAction(press, usesPluginKeys),
    );
  assert.deepEqual(actions(true), [null, "send", "send", null, null]);
  assert.deepEqual(actions(false), ["send", "newline", "newline", null, null]);
  return Promise.resolve();
}

/** Alt+Enter and Cmd/Ctrl+Enter must reach bb untouched; only plain Enter turns into its newline. */
function altEnterPolicyChangesPlainEnterOnly(): Promise<void> {
  assert.deepEqual(altEnterModifiersFor(PLAIN), {
    shiftKey: true,
    ctrlKey: false,
    metaKey: false,
  });
  for (const press of [ALT, COMMAND, CONTROL, SHIFT, LETTER]) {
    assert.equal(altEnterModifiersFor(press), null);
  }
  return Promise.resolve();
}

function draftIsKeptOnlyWhileIdle(): Promise<void> {
  for (const label of ["Submit (Enter)", "Compact 90k tokens, then send (Enter)"]) {
    assert.equal(savesDraft(label), true);
  }
  for (const label of [
    "Steer current run (Enter) or queue",
    "Queue follow-up (Enter)",
    "Queue for after the stop (Enter)",
    "Something new",
    null,
  ]) {
    assert.equal(savesDraft(label), false);
  }
  return Promise.resolve();
}

function selectionBarStaysInTheWindow(): Promise<void> {
  assert.equal(barTop(300, 48, 800), 324);
  assert.equal(barTop(790, 48, 800), 744);
  assert.equal(barTop(-200, 48, 800), 8);
  const mac = { userAgent: "Macintosh", platform: "MacIntel", maxTouchPoints: 0 };
  assert.equal(isIos(mac), false);
  assert.equal(isIos({ ...mac, maxTouchPoints: 5 }), true);
  assert.equal(isIos({ userAgent: "iPhone", platform: "iPhone", maxTouchPoints: 5 }), true);
  return Promise.resolve();
}

const STEPS: readonly Step[] = [
  ["Enter follows the setting", enterFollowsTheSetting],
  ["Alt+Enter policy changes plain Enter only", altEnterPolicyChangesPlainEnterOnly],
  ["Cmd+Enter keeps a draft only while idle", draftIsKeptOnlyWhileIdle],
  ["the touch selection bar stays in the window", selectionBarStaysInTheWindow],
];

function runSendKeys(): Promise<void> {
  return runSteps("send keys", STEPS, async () => undefined);
}

export { runSendKeys };
