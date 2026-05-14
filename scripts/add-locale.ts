/**
 * Add a new locale to the project in one step.
 *
 *   npx tsx scripts/add-locale.ts <code> "<name>" "<native>" "<flag>" [ltr|rtl]
 *
 * Example:
 *   npx tsx scripts/add-locale.ts de German Deutsch 🇩🇪
 *   npx tsx scripts/add-locale.ts ar Arabic العربية 🇸🇦 rtl
 *
 * Updates:
 *   1. i18n/config.ts — appends to the LOCALES registry.
 *   2. proxy.ts       — regenerates the matcher line.
 *   3. messages/<code>.json — scaffolds from messages/en.json (values
 *      flagged with [TODO:<code>] so missing translations are easy to grep).
 */

import { promises as fs } from "node:fs";
import path from "node:path";
import process from "node:process";

const ROOT = path.resolve(__dirname, "..");
const CONFIG_PATH = path.join(ROOT, "i18n", "config.ts");
const PROXY_PATH = path.join(ROOT, "proxy.ts");
const MESSAGES_DIR = path.join(ROOT, "messages");

interface Args {
  code: string;
  name: string;
  native: string;
  flag: string;
  dir: "ltr" | "rtl";
}

function parseArgs(argv: string[]): Args {
  const [code, name, native, flag, dirArg] = argv;
  if (!code || !name || !native || !flag) {
    console.error(
      "Usage: npx tsx scripts/add-locale.ts <code> \"<name>\" \"<native>\" \"<flag>\" [ltr|rtl]",
    );
    process.exit(1);
  }
  if (!/^[a-z]{2}(-[A-Z]{2})?$/.test(code)) {
    console.error(`Invalid locale code: ${code} (expected e.g. 'de' or 'pt-BR')`);
    process.exit(1);
  }
  const dir = dirArg === "rtl" ? "rtl" : "ltr";
  return { code, name, native, flag, dir };
}

async function updateConfig(args: Args): Promise<void> {
  const src = await fs.readFile(CONFIG_PATH, "utf8");
  if (src.includes(`code: '${args.code}'`) || src.includes(`code: "${args.code}"`)) {
    console.log(`[add-locale] ${args.code} already in i18n/config.ts — skipping registry update`);
    return;
  }
  const entry = `  { code: '${args.code}', name: '${args.name}', native: '${args.native}', flag: '${args.flag}', dir: '${args.dir}' },`;
  const updated = src.replace(
    /(export const LOCALES: readonly LocaleDefinition\[\] = \[\n)([\s\S]*?)(\n\] as const;)/,
    (_match, head, body, tail) => `${head}${body}\n${entry}${tail}`,
  );
  if (updated === src) {
    throw new Error("Could not locate LOCALES block in i18n/config.ts");
  }
  await fs.writeFile(CONFIG_PATH, updated, "utf8");
  console.log(`[add-locale] i18n/config.ts updated (+${args.code})`);
}

async function updateProxy(): Promise<void> {
  const config = await fs.readFile(CONFIG_PATH, "utf8");
  const codeMatches = [...config.matchAll(/code: '([a-z]{2}(?:-[A-Z]{2})?)'/g)];
  const codes = codeMatches.map((m) => m[1]);
  if (codes.length === 0) {
    throw new Error("No locale codes found in i18n/config.ts");
  }
  const matcherLine = `    '/(${codes.join("|")})/:path*',`;

  const proxy = await fs.readFile(PROXY_PATH, "utf8");
  const updated = proxy.replace(
    /(\/\/ LOCALE_MATCHER:START\n)[\s\S]*?(\n\s*\/\/ LOCALE_MATCHER:END)/,
    (_match, start, end) => `${start}${matcherLine}${end}`,
  );
  if (updated === proxy) {
    throw new Error("Could not locate LOCALE_MATCHER markers in proxy.ts");
  }
  await fs.writeFile(PROXY_PATH, updated, "utf8");
  console.log(`[add-locale] proxy.ts matcher regenerated → /(${codes.join("|")})/:path*`);
}

function tagStrings(value: unknown, code: string): unknown {
  if (typeof value === "string") return `[TODO:${code}] ${value}`;
  if (Array.isArray(value)) return value.map((item) => tagStrings(item, code));
  if (value && typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value)) out[k] = tagStrings(v, code);
    return out;
  }
  return value;
}

async function scaffoldMessages(args: Args): Promise<void> {
  const target = path.join(MESSAGES_DIR, `${args.code}.json`);
  try {
    await fs.access(target);
    console.log(`[add-locale] messages/${args.code}.json already exists — skipping scaffold`);
    return;
  } catch {
    // expected
  }
  const enRaw = await fs.readFile(path.join(MESSAGES_DIR, "en.json"), "utf8");
  const en = JSON.parse(enRaw) as Record<string, unknown>;
  const tagged = tagStrings(en, args.code);
  await fs.writeFile(target, `${JSON.stringify(tagged, null, 2)}\n`, "utf8");
  console.log(`[add-locale] messages/${args.code}.json scaffolded from en.json`);
}

async function main(): Promise<void> {
  const args = parseArgs(process.argv.slice(2));
  await updateConfig(args);
  await updateProxy();
  await scaffoldMessages(args);
  console.log(`\n✓ Locale ${args.code} added.`);
  console.log(`  Next: translate strings in messages/${args.code}.json (search for [TODO:${args.code}]).`);
  console.log(`  Then: restart dev server.`);
}

main().catch((err) => {
  console.error("[add-locale] Failed:", err);
  process.exit(1);
});
