import "server-only";

// The answer key lives in a server-only module. The page sends the prompt and
// the options to the browser; the key is read only after an attempt arrives.

export const demoExercise = {
  id: "demo-mcq-jugement-arret",
  version: 1,
  status: "demo_awaiting_review" as const,
  jurisdiction: "BE" as const,
  promptFr: "En Belgique, quelle juridiction rend un arrêt ?",
  options: [
    { id: "a", fr: "le tribunal de première instance" },
    { id: "b", fr: "la cour d'appel" },
    { id: "c", fr: "le juge de paix" },
  ],
} as const;

const ANSWER_KEY = "b";

export type OptionId = (typeof demoExercise.options)[number]["id"];

export function isOptionId(value: unknown): value is OptionId {
  return demoExercise.options.some((option) => option.id === value);
}

export function checkDemoAnswer(choice: OptionId): { correct: boolean; correctId: OptionId } {
  return { correct: choice === ANSWER_KEY, correctId: ANSWER_KEY };
}
