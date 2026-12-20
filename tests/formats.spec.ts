// The "contract" between the page, the PDF and the DOCX: all carry the same facts.
import { expect, test } from "@playwright/test";
import mammoth from "mammoth";
import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs";
import cv from "../src/data/cv.json" with { type: "json" };
import { FILES } from "../src/data/files";

const squash = (s: string) => s.replace(/\s+/g, "");

async function pdfText(data: Buffer) {
  const pdf = await getDocument({ data: new Uint8Array(data) }).promise;
  let out = "";
  for (let n = 1; n <= pdf.numPages; n++) {
    const { items } = await (await pdf.getPage(n)).getTextContent();
    out += items.map((i) => ("str" in i ? i.str : "")).join(" ");
  }
  return { text: out, pages: pdf.numPages };
}

const facts = [
  cv.name,
  cv.role,
  cv.email,
  cv.summary,
  cv.years,
  ...cv.results,
  cv.education.school,
  cv.education.degree,
  ...cv.experience.flatMap((j) => [
    j.company,
    `${j.start} – ${j.end}`,
    ...j.bullets,
    j.tools.join(", "),
  ]),
  ...cv.skills.map((s) => s.items.join(", ")),
  ...cv.languages.map((l) => l.level),
].filter(Boolean);

const readers = {
  page: async (get: (p: string) => Promise<Buffer>) =>
    (await get("./"))
      .toString()
      .replace(/<style[\s\S]*?<\/style>|<[^>]+>/g, "")
      .replace(/&#39;/g, "'"),
  PDF: async (get: (p: string) => Promise<Buffer>) => (await pdfText(await get(FILES.pdf))).text,
  DOCX: async (get: (p: string) => Promise<Buffer>) =>
    (await mammoth.extractRawText({ buffer: await get(FILES.docx) })).value,
};

for (const [name, read] of Object.entries(readers)) {
  test(`${name} contains every fact and no private details`, async ({ request }) => {
    const text = await read(async (p) => (await request.get(p)).body());
    for (const fact of facts) expect.soft(squash(text), fact).toContain(squash(fact));
    expect(text).not.toMatch(/\+?380[\s-]?\d{2}|date of birth/i);
  });
}

test("PDF fits on one page", async ({ request }) => {
  expect((await pdfText(await (await request.get(FILES.pdf)).body())).pages).toBe(1);
});
