/** The `briefRequests` setting: a worker gets the brief with a link to the user's own words, and only then. */
import assert from "node:assert/strict";
import { orchestratorInstructions, workerPrompt } from "../src/prompts.ts";
import { runSteps, type Step } from "./smoke-support.ts";

const TICKET = {
  id: "ticket",
  title: "Fix the chart",
  request: "Fix the chart.",
  note: null,
  projectName: "radar",
  createdProject: false,
  ownClone: false,
  issues: [],
};

async function briefCarriesTheLink(): Promise<void> {
  const briefed = workerPrompt(TICKET, "thr_chat");
  assert.ok(
    briefed.includes("bb thread log thr_chat"),
    "the brief lost the link to the user's words",
  );
  assert.ok(!briefed.includes("in their own words"), "a brief was presented as the user's words");
  const plain = workerPrompt(TICKET);
  assert.ok(plain.includes("in their own words") && !plain.includes("bb thread log"));
}

function guideIsReadOnlyWithBriefs(): Promise<void> {
  const guide = "/guides/models.md";
  const read = (briefRequests: boolean, briefGuide: string) =>
    orchestratorInstructions("tag", { briefRequests, briefGuide }).includes("prompting guide");
  assert.deepEqual([read(true, guide), read(true, ""), read(false, guide)], [true, false, false]);
  return Promise.resolve();
}

function chatStaysOpenOnRequest(): Promise<void> {
  const stays = (selfArchive?: boolean) =>
    orchestratorInstructions("tag", selfArchive === undefined ? {} : { selfArchive }).includes(
      "This chat stays open",
    );
  assert.deepEqual([stays(false), stays(true), stays()], [true, false, false]);
  return Promise.resolve();
}

function answersItselfOnlyWhenAsked(): Promise<void> {
  const rule = "Answer or pass on";
  const plain = orchestratorInstructions("tag", { reuseThreads: true });
  assert.ok(!plain.includes(rule));
  const direct = orchestratorInstructions("tag", { answerDirectly: true, reuseThreads: true });
  assert.ok(direct.includes("Диспетчер, ..."));
  assert.ok(direct.indexOf(rule) < direct.indexOf("Existing threads"));
  return Promise.resolve();
}

const STEPS: readonly Step[] = [
  ["a brief carries the link to the user's words", briefCarriesTheLink],
  ["the guide is read only for briefs", guideIsReadOnlyWithBriefs],
  ["the chat answers questions to itself only with the setting", answersItselfOnlyWhenAsked],
  ["the chat stays open when the user wants it", chatStaysOpenOnRequest],
];

function runBrief(): Promise<void> {
  return runSteps("briefs", STEPS, async () => undefined);
}

export { runBrief };
