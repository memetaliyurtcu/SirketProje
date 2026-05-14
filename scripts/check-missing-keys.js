/**
 * Check for missing i18n translation keys
 * Scans all .ts/.tsx files for t("key") calls and compares with messages/en.json
 *
 * Usage: node scripts/check-missing-keys.js
 */

const fs = require("fs");
const path = require("path");

const ROOT = process.cwd();
const MESSAGES_FILE = path.join(ROOT, "messages", "en.json");
const SCAN_DIRS = ["app", "components", "config"];
const IGNORED_DIRS = ["node_modules", ".next", ".git", "dist", "build", "coverage", "scripts", "tests"];
const EXTENSIONS = [".ts", ".tsx"];

// ── Load & flatten en.json ──────────────────────────────────────────────────

function flattenKeys(obj, prefix) {
  const keys = new Set();
  for (const key in obj) {
    const full = prefix ? prefix + "." + key : key;
    if (typeof obj[key] === "object" && obj[key] !== null && !Array.isArray(obj[key])) {
      for (const k of flattenKeys(obj[key], full)) keys.add(k);
    } else {
      keys.add(full);
    }
  }
  return keys;
}

// Also track parent paths so t("objectives") resolves if objectives is an object
function flattenParents(obj, prefix) {
  const parents = new Set();
  for (const key in obj) {
    const full = prefix ? prefix + "." + key : key;
    if (typeof obj[key] === "object" && obj[key] !== null) {
      parents.add(full);
      for (const p of flattenParents(obj[key], full)) parents.add(p);
    }
  }
  return parents;
}

// ── Scan source files ───────────────────────────────────────────────────────

function walkDir(dir, files) {
  for (const entry of fs.readdirSync(dir)) {
    if (IGNORED_DIRS.includes(entry)) continue;
    const full = path.join(dir, entry);
    const stat = fs.statSync(full);
    if (stat.isDirectory()) {
      walkDir(full, files);
    } else if (EXTENSIONS.includes(path.extname(entry))) {
      files.push(full);
    }
  }
  return files;
}

function extractKeysFromFile(filePath) {
  const content = fs.readFileSync(filePath, "utf-8");
  const relPath = path.relative(ROOT, filePath).replace(/\\/g, "/");

  // 1) Find namespace → variable mappings
  //    const t = useTranslations("Home")
  //    const t = await getTranslations("Home")
  //    const t = await getTranslations({ locale, namespace: "Home" })
  const nsRegex =
    /(?:const|let)\s+(\w+)\s*=\s*(?:await\s+)?(?:getTranslations|useTranslations)\s*\(\s*(?:\{\s*(?:locale:\s*\w+,\s*)?namespace:\s*["']([^"']+)["']|["']([^"']+)["'])/g;

  const varToNs = {};
  let m;
  while ((m = nsRegex.exec(content)) !== null) {
    const varName = m[1];
    const ns = m[2] || m[3];
    if (varName && ns) varToNs[varName] = ns;
  }

  // 2) Find all t("key") / t('key') / t.raw("key") calls
  const keyRegex = /\b(\w+)(?:\.raw)?\s*\(\s*["']([^"']+)["']/g;
  const found = [];

  while ((m = keyRegex.exec(content)) !== null) {
    const varName = m[1];
    const key = m[2];

    // Skip non-translation function calls
    if (!varToNs[varName]) continue;
    // Skip dynamic keys with template literals
    if (key.includes("${")) continue;
    // Skip if namespace doesn't look like a valid i18n namespace (PascalCase or camelCase word)
    if (!/^[A-Za-z][A-Za-z0-9]*$/.test(varToNs[varName])) continue;

    found.push({
      namespace: varToNs[varName],
      key: key,
      fullKey: varToNs[varName] + "." + key,
      file: relPath,
    });
  }

  return found;
}

// ── Main ────────────────────────────────────────────────────────────────────

function main() {
  // Load messages
  if (!fs.existsSync(MESSAGES_FILE)) {
    console.error("ERROR: messages/en.json not found at", MESSAGES_FILE);
    process.exit(1);
  }

  const messages = JSON.parse(fs.readFileSync(MESSAGES_FILE, "utf-8"));
  const leafKeys = flattenKeys(messages, "");
  const parentKeys = flattenParents(messages, "");
  const allValidKeys = new Set([...leafKeys, ...parentKeys]);

  // Scan files
  const files = [];
  for (const dir of SCAN_DIRS) {
    const dirPath = path.join(ROOT, dir);
    if (fs.existsSync(dirPath)) walkDir(dirPath, files);
  }

  const allUsedKeys = [];
  for (const file of files) {
    const keys = extractKeysFromFile(file);
    allUsedKeys.push(...keys);
  }

  // Find missing
  const missing = [];
  const seen = new Set();

  for (const entry of allUsedKeys) {
    const dedupKey = entry.fullKey + "|" + entry.file;
    if (seen.has(dedupKey)) continue;
    seen.add(dedupKey);

    if (!allValidKeys.has(entry.fullKey)) {
      missing.push(entry);
    }
  }

  // Report
  console.log("=".repeat(60));
  console.log(" i18n Missing Keys Report");
  console.log(" Source: messages/en.json");
  console.log(" Scanned: " + files.length + " files");
  console.log(" Total keys used in code: " + new Set(allUsedKeys.map((k) => k.fullKey)).size);
  console.log(" Keys in en.json: " + leafKeys.size + " (leaf) + " + parentKeys.size + " (parent)");
  console.log("=".repeat(60));

  if (missing.length === 0) {
    console.log("\n  ✓ All translation keys are present in en.json!\n");
    process.exit(0);
  }

  // Group by namespace
  const grouped = {};
  for (const m of missing) {
    if (!grouped[m.namespace]) grouped[m.namespace] = [];
    grouped[m.namespace].push(m);
  }

  console.log("\n  ✗ Found " + missing.length + " missing key(s):\n");

  for (const [ns, entries] of Object.entries(grouped).sort((a, b) => a[0].localeCompare(b[0]))) {
    console.log("  [" + ns + "]");
    // Deduplicate by key, collect files
    const byKey = {};
    for (const e of entries) {
      if (!byKey[e.key]) byKey[e.key] = new Set();
      byKey[e.key].add(e.file);
    }
    for (const [key, filesSet] of Object.entries(byKey)) {
      console.log("    MISSING: " + ns + "." + key);
      for (const f of filesSet) {
        console.log("             └─ " + f);
      }
    }
    console.log("");
  }

  // Suggest JSON patch
  console.log("-".repeat(60));
  console.log(" Suggested additions to en.json:\n");

  for (const [ns, entries] of Object.entries(grouped).sort((a, b) => a[0].localeCompare(b[0]))) {
    const byKey = {};
    for (const e of entries) byKey[e.key] = true;
    console.log('  "' + ns + '": {');
    for (const key of Object.keys(byKey).sort()) {
      // Handle nested keys like "something.nested"
      console.log('    "' + key + '": "[TODO] ' + key + '",');
    }
    console.log("  }\n");
  }

  process.exit(1);
}

main();
