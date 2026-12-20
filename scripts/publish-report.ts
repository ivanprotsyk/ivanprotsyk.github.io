// Copies the Playwright report into the site and writes the summary the page shows.
import { cp, readFile, writeFile } from "node:fs/promises";

const { stats } = JSON.parse(await readFile("test-results/results.json", "utf8"));
const passed = stats.expected + stats.flaky;
await cp("playwright-report", "dist/report", { recursive: true });
await writeFile(
  "dist/test-summary.json",
  JSON.stringify({ passed, total: passed + stats.unexpected, date: stats.startTime }),
);
console.log(`Published report: ${passed} passed`);
