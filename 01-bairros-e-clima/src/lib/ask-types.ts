export type AskMessage = { role: "user" | "assistant"; content: string };
export type AskRequest = { question: string; history?: AskMessage[] };
export type AnswerBlock =
  | { type: "stat_grid"; title?: string; items: { label: string; value: string }[] }
  | { type: "pillar_bars"; title?: string; items: { label: string; value: number | null; weight: number }[] }
  | { type: "ranking_list"; title?: string; items: { id: string; name: string; value: number; formatted: string }[] }
  | { type: "comparison_table"; title?: string; columns: string[]; rows: { label: string; values: string[] }[] };
export type AskResponse = { answer: string; mode: "local" | "gemini"; blocks?: AnswerBlock[]; followUps?: string[]; links: { label: string; href: string }[]; sources: string[] };
