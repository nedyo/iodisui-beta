// Bulgarian PR report: one comment, created or updated in place. No LLM, plain string templates.
// Inputs: NEEDS (JSON of the `needs` context), STORYBOOK_URL, and status files downloaded to STATUS_DIR.
import { readFileSync, readdirSync, existsSync } from "node:fs";
import { join } from "node:path";
import { gh, ghAll, findPullRequest } from "./github.mjs";

const MARK = "<!-- iodisui-report -->";
const sha = process.env.HEAD_SHA;
const needs = JSON.parse(process.env.NEEDS || "{}");
const dir = process.env.STATUS_DIR || "status";
const runUrl = `${process.env.GITHUB_SERVER_URL}/${process.env.GITHUB_REPOSITORY}/actions/runs/${process.env.GITHUB_RUN_ID}`;

const statuses = existsSync(dir)
  ? readdirSync(dir).filter((f) => f.endsWith(".json")).map((f) => JSON.parse(readFileSync(join(dir, f), "utf8")))
  : [];
const pick = (check, engine) => statuses.find((s) => s.check === check && s.engine === engine);
const mark = (ok) => (ok === true ? "✅" : ok === false ? "❌" : "⚪");
const ok = (outcome) => (outcome === undefined ? undefined : outcome === "success");

const engines = ["chromium", "firefox", "webkit"];
const rows = [];
const add = (name, good, note = "") => rows.push(`| ${mark(good)} | ${name} | ${note} |`);

add("Валидация на токените", ok(needs.tokens?.result), needs.tokens?.result === "success" ? "" : `[лог](${runUrl})`);
add("Storybook build", ok(needs.build?.result), process.env.STORYBOOK_URL ? `[Storybook артефакт](${process.env.STORYBOOK_URL})` : "");

add("Lint (Stylelint, ESLint)", ok(needs.lint?.result));
add("React тестове (Link)", ok(needs.react?.result));
add("Registry build (@iodis)", ok(needs.registry?.result));
add("Smoke приложение (Next.js)", ok(needs.smoke?.result), needs.smoke?.result === "success" ? "" : `[лог](${runUrl})`);

// Preview and registry deploy: ⚠ (not ❌) until the repository is public, so the report says why it was skipped.
const dep = pick("deploy", "preview");
if (dep?.state === "success") rows.push(`| ✅ | Storybook преглед и @iodis registry | [отвори прегледа](${dep.url}) |`);
else if (dep?.state === "skipped") rows.push("| ⚠ | Storybook преглед и @iodis registry | пропуснато: репото още не е публично или PR е от fork (виж стъпките в описанието на PR) |");
else add("Storybook преглед и @iodis registry", dep ? false : undefined, dep ? `[лог](${runUrl})` : "");

let axeViolations = 0;
for (const e of engines) {
  const s = pick("storybook", e);
  axeViolations += s?.axeViolations ?? 0;
  add(`Axe и клавиатура (${e})`, s ? ok(s.axe) : undefined, s && s.axe !== "success" ? `нарушения: ${s.axeViolations ?? "?"}` : "");
}
for (const e of engines) {
  const s = pick("storybook", e);
  add(`Page-terms (${e})`, s ? ok(s.pageTerms) : undefined);
}

let changed = 0;
for (const e of ["chromium", "webkit"]) {
  const s = pick("visual", e);
  changed += s?.changed ?? 0;
  const link = s?.diffUrl ? ` · [diff артефакт](${s.diffUrl})` : "";
  add(`Визуален тест (${e})`, s ? ok(s.status) : undefined, s && s.status !== "success" ? `променени екрани: ${s.changed ?? "?"}${link}` : "");
}

const gg = needs["gate-guard"]?.outputs?.result ? JSON.parse(needs["gate-guard"].outputs.result) : null;
add("gate-guard", gg ? gg.ok : ok(needs["gate-guard"]?.result));

const lines = [
  MARK,
  "## Отчет за проверките",
  "",
  `Комит \`${sha.slice(0, 7)}\` · [изпълнение](${runUrl})`,
  "",
  "| | Проверка | Бележка |",
  "|---|---|---|",
  ...rows,
  "",
  `- **Axe нарушения:** ${axeViolations}`,
  `- **Променени екрани (визуален тест):** ${changed}${changed ? " — виж diff артефакта по-горе" : ""}`,
  `- **Storybook преглед:** ${dep?.state === "success" ? `[${dep.url}](${dep.url})` : "няма (деплоят е пропуснат или неуспешен)"}`,
  `- **Storybook артефакт:** ${process.env.STORYBOOK_URL ? `[сваляне](${process.env.STORYBOOK_URL})` : "няма"}`,
];
if (gg) {
  const none = !gg.gates.length && !gg.snapshots.length;
  lines.push(
    `- **Променени проверки или baseline-и?** ${none ? "Не." : "Да."}`,
  );
  if (gg.gates.length) lines.push(`  - Конфигурация на CI/тестове/линтери: ${gg.gates.map((f) => `\`${f}\``).join(", ")}`);
  if (gg.snapshots.length) lines.push(`  - Визуални baseline-и: ${gg.snapshots.length} файла`);
  if (!gg.ok) lines.push("  - ❌ Липсва етикет за одобрение (`gates-approved` или `baselines-approved`).");
}
lines.push("", "_Генерирано автоматично от скрипт, без езиков модел._");
const body = lines.join("\n");
console.log(body);

try {
  const pr = await findPullRequest(sha);
  if (!pr) { console.log("No open PR for this commit; report not posted."); process.exit(0); }
  const existing = (await ghAll(`/issues/${pr.number}/comments`)).find((c) => c.body?.startsWith(MARK));
  if (existing) await gh(`/issues/comments/${existing.id}`, { method: "PATCH", body: { body } });
  else await gh(`/issues/${pr.number}/comments`, { method: "POST", body: { body } });
} catch (err) {
  // A read-only token (fork PR) cannot comment; the report is then only in the job log.
  console.error(`::warning::Report comment not posted: ${err.message}`);
}
