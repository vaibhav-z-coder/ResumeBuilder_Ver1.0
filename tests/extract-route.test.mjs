import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import path from "node:path";
import test from "node:test";
import { pathToFileURL } from "node:url";

const state = {
  session: null,
  pdfParseCalls: 0,
  mammothCalls: 0,
  fetchCalls: [],
};
globalThis.__EXTRACT_TEST_STATE__ = state;

const projectRoot = process.cwd();
const routeUrl = pathToFileURL(
  path.resolve(projectRoot, "app/api/files/extract/route.ts"),
).href;
const errorHelperUrl = pathToFileURL(
  path.resolve(projectRoot, "app/lib/error.ts"),
).href;

registerHooks({
  resolve(specifier, context, nextResolve) {
    const virtual = {
      "next-auth": "virtual:next-auth",
      "next/server": "virtual:next-server",
      "@/auth": "virtual:auth-options",
      "@/lib/prisma": "virtual:prisma",
      "pdf-parse": "virtual:pdf-parse",
      mammoth: "virtual:mammoth",
    }[specifier];
    if (virtual) return { url: virtual, shortCircuit: true };
    if (specifier === "@/lib/error") {
      return { url: errorHelperUrl, shortCircuit: true };
    }
    return nextResolve(specifier, context);
  },
  load(url, context, nextLoad) {
    const sources = {
      "virtual:next-auth": `
        export async function getServerSession() {
          return globalThis.__EXTRACT_TEST_STATE__.session;
        }`,
      "virtual:next-server": `
        export const NextResponse = {
          json(body, init = {}) {
            return new Response(JSON.stringify(body), {
              status: init.status ?? 200,
              headers: { "content-type": "application/json" },
            });
          },
        };`,
      "virtual:auth-options": `export const authOptions = {};`,
      "virtual:prisma": `
        export const prisma = {
          async $queryRaw() { return []; },
        };`,
      "virtual:pdf-parse": `
        export default async function pdfParse() {
          globalThis.__EXTRACT_TEST_STATE__.pdfParseCalls += 1;
          return { text: "short" };
        }`,
      "virtual:mammoth": `
        export async function extractRawText() {
          globalThis.__EXTRACT_TEST_STATE__.mammothCalls += 1;
          return { value: "x".repeat(80) };
        }`,
    };
    if (sources[url]) {
      return { format: "module", shortCircuit: true, source: sources[url] };
    }
    return nextLoad(url, context);
  },
});

const { POST } = await import(routeUrl);
const originalFetch = globalThis.fetch;
const originalSetTimeout = globalThis.setTimeout;
const originalEnvKey = process.env.GEMINI_API_KEY;

function makeRequest(name, contents, type = "application/octet-stream") {
  const formData = new FormData();
  formData.set("file", new File([contents], name, { type }));
  return new Request("http://localhost/api/files/extract", {
    method: "POST",
    body: formData,
  });
}

test.beforeEach(() => {
  state.session = { user: { id: "user-1", email: "tester@example.com" } };
  state.pdfParseCalls = 0;
  state.mammothCalls = 0;
  state.fetchCalls = [];
  process.env.GEMINI_API_KEY = "test-key";
});

test.after(() => {
  globalThis.fetch = originalFetch;
  globalThis.setTimeout = originalSetTimeout;
  if (originalEnvKey === undefined) delete process.env.GEMINI_API_KEY;
  else process.env.GEMINI_API_KEY = originalEnvKey;
});

test("unauthenticated extraction returns 401 before parsing", async () => {
  state.session = null;
  const response = await POST(makeRequest("resume.txt", "x".repeat(80)));
  assert.equal(response.status, 401);
  assert.equal(state.pdfParseCalls, 0);
  assert.equal(state.mammothCalls, 0);
});

test("mismatched PDF and DOCX signatures return 415 before parsing", async () => {
  for (const name of ["resume.pdf", "resume.docx"]) {
    const response = await POST(makeRequest(name, "not the real format"));
    assert.equal(response.status, 415, name);
  }
  assert.equal(state.pdfParseCalls, 0);
  assert.equal(state.mammothCalls, 0);
});

test("authenticated valid TXT extraction still succeeds", async () => {
  const response = await POST(
    makeRequest("resume.txt", "Experienced engineer ".repeat(5)),
  );
  const body = await response.json();
  assert.equal(response.status, 200);
  assert.equal(body.success, true);
  assert.equal(body.fileType, "txt");
});

test("Gemini Vision timeout aborts the underlying fetch", async () => {
  globalThis.setTimeout = (callback, delay, ...args) => {
    if (delay === 60_000) {
      queueMicrotask(() => callback(...args));
      return 0;
    }
    return originalSetTimeout(callback, delay, ...args);
  };
  globalThis.fetch = async (url, init = {}) => {
    state.fetchCalls.push({ url: String(url), signal: init.signal });
    return new Promise((_, reject) => {
      init.signal.addEventListener(
        "abort",
        () => reject(new DOMException("Aborted", "AbortError")),
        { once: true },
      );
    });
  };

  try {
    const response = await POST(
      makeRequest("resume.pdf", "%PDF-1.7\ncontent", "application/pdf"),
    );
    const body = await response.json();
    assert.equal(response.status, 500);
    assert.equal(body.success, false);
    assert.equal(state.fetchCalls.length, 1);
    assert.equal(state.fetchCalls[0].signal.aborted, true);
  } finally {
    globalThis.setTimeout = originalSetTimeout;
    globalThis.fetch = originalFetch;
  }
});
