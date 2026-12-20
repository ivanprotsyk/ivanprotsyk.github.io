// Builds the PDF, DOCX and link-preview image from src/data/cv.json into dist/.
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { chromium } from "@playwright/test";
import {
  AlignmentType,
  BorderStyle,
  Document,
  ExternalHyperlink,
  HeadingLevel,
  LevelFormat,
  Packer,
  Paragraph,
  TabStopType,
  TextRun,
} from "docx";
import cv from "../src/data/cv.json" with { type: "json" };
import { FILES } from "../src/data/files.ts";

const GREEN = "0A6E45";
const SOFT = "4B5F55";
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
const list = (items: string[]) =>
  items.length ? `<ul>${items.map((b) => `<li>${esc(b)}</li>`).join("")}</ul>` : "";
const githubText = cv.github.replace("https://", "");
const linkedinText = cv.linkedin.replace(/^https:\/\/www\.|\/$/g, "");

const font = (
  await readFile("node_modules/@fontsource-variable/onest/files/onest-latin-wght-normal.woff2")
).toString("base64");
const fontCss = `@font-face{font-family:Onest;font-weight:100 900;src:url(data:font/woff2;base64,${font}) format('woff2')}`;

const cvHtml = `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${cv.name}, ${cv.role}</title><style>${fontCss}
*{box-sizing:border-box;margin:0}
body{font:400 11pt/1.45 Onest,sans-serif;color:#10231b}
a{color:#${GREEN};text-decoration:none}
h1{font-size:25pt;line-height:1.1;font-weight:650;letter-spacing:-.02em}
h2{font-size:13pt;font-weight:650;color:#${GREEN};margin:15pt 0 5pt;padding-bottom:2pt;border-bottom:1px solid #d3ddd7;break-after:avoid}
h3{font-size:11pt;font-weight:650;display:flex;justify-content:space-between;break-after:avoid}
h3 span{font-weight:400;color:#${SOFT}}
.job{margin-bottom:9pt;break-inside:avoid}
ul{padding-left:13pt;margin-top:2pt}li{margin-top:1.5pt}li::marker{color:#${GREEN}}
.soft{color:#${SOFT}}.summary{margin-top:8pt}p{margin-top:2pt}
</style></head><body>
<h1>${cv.name}</h1><p>${cv.role}</p>
<p class="soft">${cv.location} | <a href="mailto:${cv.email}">${cv.email}</a> | <a href="${cv.linkedin}">${linkedinText}</a> | <a href="${cv.github}">${githubText}</a></p>
<p class="summary">${esc(cv.summary)} ${cv.years}.</p>
<h2>Key results</h2>${list(cv.results)}
<h2>Experience</h2>${cv.experience.map((j) => `<div class="job"><h3>${esc(j.role ? `${j.role}, ${j.company}` : j.company)}<span>${j.start} – ${j.end}</span></h3>${list(j.bullets)}${j.tools.length ? `<p class="soft">Tools: ${j.tools.join(", ")}</p>` : ""}</div>`).join("")}
<h2>Skills</h2>${cv.skills.map((s) => `<p><b>${s.group}:</b> ${s.items.join(", ")}</p>`).join("")}
<h2>Education and languages</h2><h3>${cv.education.degree}, ${cv.education.school}<span>${cv.education.dates}</span></h3>
<p>${cv.languages.map((l) => `<b>${l.name}:</b> ${l.level}`).join(" &nbsp; ")}</p>
</body></html>`;

const ogHtml = `<!doctype html><style>${fontCss}
*{margin:0}body{width:1200px;height:630px;background:#0f231b;color:#eaf3ee;font-family:Onest;display:flex;flex-direction:column;justify-content:center;padding:0 90px;box-sizing:border-box}
h1{font-size:104px;font-weight:650;letter-spacing:-.035em;line-height:1.1}p{font-size:40px;color:#a9beb3;margin-top:18px}
div{height:34px;margin-top:64px;background:repeating-linear-gradient(90deg,#62d39c 0 26px,transparent 26px 34px)}</style>
<h1>${cv.name}</h1><p>${cv.role}</p><div></div>`;

await mkdir("dist/cv", { recursive: true });

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
await page.setContent(cvHtml);
await page.evaluate(() => document.fonts.ready);
await page.pdf({
  path: `dist/${FILES.pdf}`,
  format: "A4",
  tagged: true,
  margin: { top: "17mm", bottom: "17mm", left: "19mm", right: "19mm" },
});
await page.setContent(ogHtml);
await page.evaluate(() => document.fonts.ready);
await page.screenshot({ path: "dist/og.png" });
await browser.close();

// A4 width 11906 minus two 1080 margins = 9746
const TAB = [{ type: TabStopType.RIGHT, position: 9746 }];
const text = (t: string, o = {}) => new TextRun({ text: t, ...o });
const para = (children: (TextRun | ExternalHyperlink)[], after = 40, keepNext = false) =>
  new Paragraph({ children, spacing: { after }, keepNext });
const bullet = (t: string) =>
  new Paragraph({
    children: [text(t)],
    numbering: { reference: "bullets", level: 0 },
    spacing: { after: 30 },
  });
const h2 = (t: string) =>
  new Paragraph({
    heading: HeadingLevel.HEADING_1,
    children: [text(t)],
    border: { bottom: { style: BorderStyle.SINGLE, size: 4, color: "D3DDD7", space: 2 } },
  });
const h3 = (t: string, dates: string) =>
  new Paragraph({
    heading: HeadingLevel.HEADING_2,
    tabStops: TAB,
    children: [text(t), text(`\t${dates}`, { bold: false, color: SOFT })],
  });
const link = (t: string, url: string) =>
  new ExternalHyperlink({ link: url, children: [text(t, { color: GREEN })] });

const doc = new Document({
  title: `${cv.name}, ${cv.role}`,
  creator: cv.name,
  description: cv.summary,
  styles: {
    default: {
      document: {
        run: { font: "Arial", size: 22, color: "10231B" },
        paragraph: { spacing: { line: 264 } },
      },
      title: {
        run: { font: "Arial", size: 48, bold: true, color: "10231B" },
        paragraph: {
          spacing: { before: 0, after: 40 },
          keepNext: true,
          alignment: AlignmentType.LEFT,
        },
      },
      heading1: {
        run: { font: "Arial", size: 26, bold: true, color: GREEN },
        paragraph: { spacing: { before: 280, after: 100 }, keepNext: true },
      },
      heading2: {
        run: { font: "Arial", size: 22, bold: true, color: "10231B" },
        paragraph: { spacing: { before: 140, after: 40 }, keepNext: true },
      },
    },
  },
  numbering: {
    config: [
      {
        reference: "bullets",
        levels: [
          {
            level: 0,
            format: LevelFormat.BULLET,
            text: "•",
            style: { run: { color: GREEN }, paragraph: { indent: { left: 300, hanging: 220 } } },
          },
        ],
      },
    ],
  },
  sections: [
    {
      properties: {
        page: {
          size: { width: 11906, height: 16838 },
          margin: { top: 964, bottom: 964, left: 1080, right: 1080 },
        },
      },
      children: [
        new Paragraph({ heading: HeadingLevel.TITLE, children: [text(cv.name)] }),
        para([text(cv.role)]),
        para(
          [
            text(`${cv.location} | `, { color: SOFT }),
            link(cv.email, `mailto:${cv.email}`),
            text(" | ", { color: SOFT }),
            link(linkedinText, cv.linkedin),
            text(" | ", { color: SOFT }),
            link(githubText, cv.github),
          ],
          140,
        ),
        para([text(`${cv.summary} ${cv.years}.`)]),
        h2("Key results"),
        ...cv.results.map(bullet),
        h2("Experience"),
        ...cv.experience.flatMap((j) => [
          h3(j.role ? `${j.role}, ${j.company}` : j.company, `${j.start} – ${j.end}`),
          ...j.bullets.map(bullet),
          ...(j.tools.length
            ? [para([text(`Tools: ${j.tools.join(", ")}`, { color: SOFT })], 80)]
            : []),
        ]),
        h2("Skills"),
        ...cv.skills.map((s, i) =>
          para(
            [text(`${s.group}: `, { bold: true }), text(s.items.join(", "))],
            40,
            i < cv.skills.length - 1,
          ),
        ),
        h2("Education and languages"),
        h3(`${cv.education.degree}, ${cv.education.school}`, cv.education.dates),
        para(
          cv.languages.flatMap((l, i) => [
            text(`${i ? "   " : ""}${l.name}: `, { bold: true }),
            text(l.level),
          ]),
        ),
      ],
    },
  ],
});
await writeFile(`dist/${FILES.docx}`, await Packer.toBuffer(doc));
console.log(`Created ${FILES.pdf}, ${FILES.docx} and og.png`);
