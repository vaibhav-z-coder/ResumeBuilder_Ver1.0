import assert from "node:assert/strict";
import test from "node:test";

import { AnalyzerUploads } from "../app/analyzer/utils/uploads.ts";

test("duplicate uploads are scoped to one input", () => {
  const uploads = new AnalyzerUploads();
  const resume = uploads.start("resume", "sample");
  const job = uploads.start("job", "sample");

  assert.equal(uploads.start("resume", "sample"), null);
  uploads.cancel("resume");
  assert.equal(resume.signal.aborted, true);
  assert.equal(job.signal.aborted, false);
  assert.equal(uploads.finish("resume", resume), false);
  assert.equal(uploads.finish("job", job), true);
});

test("late cleanup cannot remove a replacement upload", () => {
  const uploads = new AnalyzerUploads();
  const first = uploads.start("job", "first");
  const next = uploads.start("job", "next");

  assert.equal(first.signal.aborted, true);
  assert.equal(uploads.finish("job", first), false);
  assert.equal(uploads.finish("job", next), true);
});

test("only the ten most recently inserted files stay cached", () => {
  const uploads = new AnalyzerUploads();
  for (let i = 0; i <= 10; i++) {
    uploads.remember(String(i), "text " + i);
  }

  assert.equal(uploads.getCached("0"), undefined);
  assert.equal(uploads.getCached("1"), "text 1");
  assert.equal(uploads.getCached("10"), "text 10");
});
