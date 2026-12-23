// Reads questions from a spreadsheet saved as CSV, and says exactly which rows need fixing.
export const IMPORT_COLUMNS = ["test", "subject", "topic", "question", "a", "b", "c", "d", "answer", "explanation", "access"] as const;
export type ImportRow = { test_id: string; subject: string; topic: string; body: string; options: string[]; correct: number; explanation: string; is_premium: boolean };

// Standard CSV: quotes around cells with commas or line breaks, "" for a quote inside. Also accepts
// tabs or semicolons, which Excel uses in some regions.
export function parseCsv(text: string): string[][] {
  const src = text.replace(/^\uFEFF/, "");
  const first = src.split(/\r?\n/, 1)[0];
  const sep = [",", "\t", ";"].sort((x, y) => first.split(y).length - first.split(x).length)[0];
  const rows: string[][] = [];
  let row: string[] = [], cell = "", quoted = false;
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (quoted) {
      if (c === '"' && src[i + 1] === '"') { cell += '"'; i++; } else if (c === '"') quoted = false; else cell += c;
    } else if (c === '"' && cell === "") quoted = true;
    else if (c === sep) { row.push(cell); cell = ""; }
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && src[i + 1] === "\n") i++;
      row.push(cell); rows.push(row); row = []; cell = "";
    } else cell += c;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return rows.filter((r) => r.some((x) => x.trim()));
}

export function readQuestions(text: string, testIds: string[]): { rows: ImportRow[]; errors: string[] } {
  const [head, ...lines] = parseCsv(text);
  if (!head) return { rows: [], errors: ["The file is empty."] };
  const at = Object.fromEntries(IMPORT_COLUMNS.map((c) => [c, head.map((h) => h.trim().toLowerCase()).indexOf(c)])) as Record<(typeof IMPORT_COLUMNS)[number], number>;
  const missing = IMPORT_COLUMNS.filter((c) => at[c] < 0 && !["topic", "explanation", "access"].includes(c));
  if (missing.length) return { rows: [], errors: [`Missing columns: ${missing.join(", ")}. The first row must hold the column names.`] };
  const rows: ImportRow[] = [], errors: string[] = [], seen = new Set<string>();
  lines.forEach((line, i) => {
    const get = (c: (typeof IMPORT_COLUMNS)[number]) => (at[c] < 0 ? "" : line[at[c]] ?? "").trim();
    const bad = (why: string) => errors.push(`Row ${i + 2}: ${why}`);
    const test = get("test").toLowerCase();
    const options = [get("a"), get("b"), get("c"), get("d")];
    const correct = ["A", "B", "C", "D"].indexOf(get("answer").toUpperCase());
    const access = get("access").toLowerCase();
    if (!testIds.includes(test)) return bad(`unknown test "${test}". Use one of: ${testIds.join(", ")}.`);
    if (!get("subject") || !get("question")) return bad("the subject or question is empty.");
    if (options.some((o) => !o)) return bad("all four options are needed.");
    if (new Set(options.map((o) => o.toLowerCase())).size < 4) return bad("two options are the same.");
    if (correct < 0) return bad("the answer must be A, B, C or D.");
    if (access && !["free", "pass"].includes(access)) return bad('access must be "free" or "pass".');
    const key = `${test}|${get("question")}|${options.join("|")}`;
    if (seen.has(key)) return bad("this question is in the file twice.");
    seen.add(key);
    rows.push({ test_id: test, subject: get("subject"), topic: get("topic"), body: get("question"), options, correct, explanation: get("explanation"), is_premium: access !== "free" });
  });
  return { rows, errors };
}
