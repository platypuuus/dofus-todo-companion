export type CriterionContext = {
  level: number | null;
  isQuestDone: (questId: number) => boolean;
  isQuestStarted: (questId: number) => boolean;
  questName: (questId: number) => string;
};

export type CriterionReason =
  | { kind: "level"; required: string }
  | { kind: "quest"; questId: number; name: string; start: boolean }
  | { kind: "unknown"; term: string };

export type CriterionResult = { state: "ok" | "blocked" | "unknown"; reasons: CriterionReason[] };

type Node =
  | { type: "term"; text: string }
  | { type: "and"; children: Node[] }
  | { type: "or"; children: Node[] };

function tokenize(input: string): string[] {
  const tokens: string[] = [];
  let buffer = "";
  for (const char of input) {
    if (char === "&" || char === "|" || char === "(" || char === ")") {
      if (buffer.trim()) tokens.push(buffer.trim());
      buffer = "";
      tokens.push(char);
    } else {
      buffer += char;
    }
  }
  if (buffer.trim()) tokens.push(buffer.trim());
  return tokens;
}

export function parseCriterion(input: string): Node | null {
  const tokens = tokenize(input);
  let position = 0;
  function parseOr(): Node | null {
    const children: Node[] = [];
    const first = parseAnd();
    if (first) children.push(first);
    while (tokens[position] === "|") {
      position++;
      const next = parseAnd();
      if (next) children.push(next);
    }
    if (children.length === 0) return null;
    return children.length === 1 ? children[0] : { type: "or", children };
  }
  function parseAnd(): Node | null {
    const children: Node[] = [];
    const first = parseAtom();
    if (first) children.push(first);
    while (tokens[position] === "&") {
      position++;
      const next = parseAtom();
      if (next) children.push(next);
    }
    if (children.length === 0) return null;
    return children.length === 1 ? children[0] : { type: "and", children };
  }
  function parseAtom(): Node | null {
    const token = tokens[position];
    if (token === undefined) return null;
    if (token === "(") {
      position++;
      const inner = parseOr();
      if (tokens[position] === ")") position++;
      return inner;
    }
    if (token === ")" || token === "&" || token === "|") return null;
    position++;
    return { type: "term", text: token };
  }
  return parseOr();
}

function compare(value: number, operator: string, target: number): boolean {
  switch (operator) {
    case ">":
      return value > target;
    case "<":
      return value < target;
    case "=":
      return value === target;
    case "!":
      return value !== target;
    default:
      return false;
  }
}

function evaluateTerm(text: string, context: CriterionContext): CriterionResult {
  const match = text.match(/^([A-Za-z]{2})([=<>!~])(.*)$/);
  if (!match) return { state: "unknown", reasons: [{ kind: "unknown", term: text }] };
  const [, key, operator, rawValue] = match;
  if (key === "PL") {
    const target = Number(rawValue);
    if (context.level === null || Number.isNaN(target)) return { state: "unknown", reasons: [{ kind: "unknown", term: text }] };
    const ok = compare(context.level, operator, target);
    const required = operator === ">" ? `${target + 1}` : operator === "<" ? `< ${target}` : `${target}`;
    return ok ? { state: "ok", reasons: [] } : { state: "blocked", reasons: [{ kind: "level", required }] };
  }
  if (key === "Qa" && operator === "=") {
    const questId = Number(rawValue.split(",")[0]);
    if (Number.isNaN(questId)) return { state: "unknown", reasons: [{ kind: "unknown", term: text }] };
    return context.isQuestStarted(questId)
      ? { state: "ok", reasons: [] }
      : { state: "blocked", reasons: [{ kind: "quest", questId, name: context.questName(questId), start: true }] };
  }
  if (key === "Qf") {
    const questId = Number(rawValue.split(",")[0]);
    if (Number.isNaN(questId)) return { state: "unknown", reasons: [{ kind: "unknown", term: text }] };
    const done = context.isQuestDone(questId);
    const ok = operator === "!" ? !done : done;
    return ok
      ? { state: "ok", reasons: [] }
      : { state: "blocked", reasons: [{ kind: "quest", questId, name: context.questName(questId), start: false }] };
  }
  return { state: "unknown", reasons: [{ kind: "unknown", term: text }] };
}

function evaluateNode(node: Node, context: CriterionContext): CriterionResult {
  if (node.type === "term") return evaluateTerm(node.text, context);
  const results = node.children.map((child) => evaluateNode(child, context));
  if (node.type === "and") {
    const blocked = results.filter((result) => result.state === "blocked");
    if (blocked.length > 0) return { state: "blocked", reasons: blocked.flatMap((result) => result.reasons) };
    const unknown = results.filter((result) => result.state === "unknown");
    if (unknown.length > 0) return { state: "unknown", reasons: unknown.flatMap((result) => result.reasons) };
    return { state: "ok", reasons: [] };
  }
  if (results.some((result) => result.state === "ok")) return { state: "ok", reasons: [] };
  const unknown = results.filter((result) => result.state === "unknown");
  if (unknown.length > 0) return { state: "unknown", reasons: unknown.flatMap((result) => result.reasons) };
  return { state: "blocked", reasons: results.flatMap((result) => result.reasons) };
}

export function evaluateCriterion(input: string, context: CriterionContext): CriterionResult {
  const node = parseCriterion(input ?? "");
  if (!node) return { state: "ok", reasons: [] };
  return evaluateNode(node, context);
}

export function levelFromTerm(term: string): number | null {
  const match = term.match(/^PL([>=])(\d+)$/);
  if (!match) return null;
  return match[1] === ">" ? Number(match[2]) + 1 : Number(match[2]);
}

export type UnverifiedConditions = { level: number | null; terms: string[] };

export function splitUnverified(reasons: CriterionReason[], levelMin: number | null): UnverifiedConditions {
  let level = levelMin !== null && levelMin > 1 ? levelMin : null;
  const terms: string[] = [];
  for (const reason of reasons) {
    if (reason.kind !== "unknown") continue;
    const required = levelFromTerm(reason.term);
    if (required !== null) {
      level = level === null ? required : Math.max(level, required);
    } else if (!terms.includes(reason.term)) {
      terms.push(reason.term);
    }
  }
  return { level, terms };
}
