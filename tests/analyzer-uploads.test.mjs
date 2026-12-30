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

test("matching file fingerprints in different inputs keep their own text", () => {
  const uploads = new AnalyzerUploads();
  uploads.remember("resume", "sample", "Resume text");
  assert.equal(uploads.getCached("job", "sample"), undefined);

  uploads.remember("job", "sample", "Job text");
  assert.equal(uploads.getCached("resume", "sample"), "Resume text");
  assert.equal(uploads.getCached("job", "sample"), "Job text");
});

test("the two inputs share a limit of ten cached files", () => {
  const uploads = new AnalyzerUploads();
  uploads.remember("resume", "0", "text 0");
  for (let i = 1; i <= 10; i++) {
    uploads.remember("job", String(i), "text " + i);
  }

  assert.equal(uploads.getCached("resume", "0"), undefined);
  assert.equal(uploads.getCached("job", "1"), "text 1");
  assert.equal(uploads.getCached("job", "10"), "text 10");
});
