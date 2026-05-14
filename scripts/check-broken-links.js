/**
 * Check for broken internal navigation links
 * Scans all .tsx/.ts files for href="/path" and validates against app routes
 *
 * Usage: node scripts/check-broken-links.js
 */

const fs = require("fs");
const path = require("path");

const ROOT = process.cwd();
const IGNORED = ["node_modules", ".next", ".git", "dist", "build", "coverage", "scripts", "tests", "docs-archive"];

// 1. Collect valid page routes from app/[locale]
function getRoutes(dir, prefix) {
  prefix = prefix || "";
  const routes = [];
  if (!fs.existsSync(dir)) return routes;
  for (const entry of fs.readdirSync(dir)) {
    if (IGNORED.includes(entry)) continue;
    const full = path.join(dir, entry);
    const stat = fs.statSync(full);
    if (stat.isDirectory()) {
      const routePart = entry.startsWith("(") ? "" : "/" + entry;
      routes.push(...getRoutes(full, prefix + routePart));
    } else if (entry === "page.tsx" || entry === "page.ts") {
      routes.push(prefix || "/");
    }
  }
  return routes;
}

const allRoutes = getRoutes(path.join(ROOT, "app", "[locale]"));
const staticRoutes = allRoutes.filter(function (r) { return r.indexOf("[") === -1; });
const dynamicRoutes = allRoutes.filter(function (r) { return r.indexOf("[") >= 0; });

console.log("=== VALID ROUTES (" + allRoutes.length + ") ===");
allRoutes.sort().forEach(function (r) { console.log("  " + r); });

// 2. Scan files for href links
function scanLinks(dir) {
  var links = [];
  if (!fs.existsSync(dir)) return links;
  for (var i = 0; i < fs.readdirSync(dir).length; i++) {
    var entry = fs.readdirSync(dir)[i];
    if (IGNORED.includes(entry)) continue;
    var full = path.join(dir, entry);
    var stat = fs.statSync(full);
    if (stat.isDirectory()) {
      links = links.concat(scanLinks(full));
    } else if (entry.endsWith(".tsx") || entry.endsWith(".ts")) {
      var content = fs.readFileSync(full, "utf-8");
      var relPath = path.relative(ROOT, full).split(path.sep).join("/");
      // Match href="/something"
      var regex = /href\s*[=:]\s*["'`{]*\s*["'`](\/[a-z][a-z0-9\-\/]*)["'`]/g;
      var m;
      while ((m = regex.exec(content)) !== null) {
        var href = m[1];
        if (href.startsWith("/api/") || href === "/") continue;
        links.push({ href: href, file: relPath });
      }
      // Match getHref("/something")
      var regex2 = /getHref\s*\(\s*["'](\/[a-z][a-z0-9\-\/]*)["']\s*\)/g;
      while ((m = regex2.exec(content)) !== null) {
        var href2 = m[1];
        if (href2.startsWith("/api/") || href2 === "/") continue;
        links.push({ href: href2, file: relPath });
      }
    }
  }
  return links;
}

var allLinks = scanLinks(path.join(ROOT, "app"))
  .concat(scanLinks(path.join(ROOT, "components")))
  .concat(scanLinks(path.join(ROOT, "config")));

// 3. Validate
console.log("\n=== CHECKING " + allLinks.length + " LINKS ===\n");

var broken = {};
var seen = {};

for (var i = 0; i < allLinks.length; i++) {
  var link = allLinks[i];
  var href = link.href;
  var key = href + "|" + link.file;
  if (seen[key]) continue;
  seen[key] = true;

  // Exact static match
  if (staticRoutes.indexOf(href) >= 0) continue;

  // Dynamic route match
  var matchesDynamic = false;
  for (var d = 0; d < dynamicRoutes.length; d++) {
    var pattern = dynamicRoutes[d].replace(/\[[^\]]+\]/g, "[^/]+");
    var re = new RegExp("^" + pattern + "$");
    if (re.test(href)) { matchesDynamic = true; break; }
  }
  if (matchesDynamic) continue;

  if (!broken[href]) broken[href] = [];
  broken[href].push(link.file);
}

var brokenKeys = Object.keys(broken).sort();
if (brokenKeys.length === 0) {
  console.log("  All " + Object.keys(seen).length + " links are valid!");
  process.exit(0);
} else {
  console.log("  Found " + brokenKeys.length + " broken links:\n");
  for (var b = 0; b < brokenKeys.length; b++) {
    var h = brokenKeys[b];
    console.log("  BROKEN: " + h);
    var files = broken[h].filter(function (v, i, a) { return a.indexOf(v) === i; });
    files.forEach(function (f) { console.log("    in: " + f); });
  }
  process.exit(1);
}
