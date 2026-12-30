import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/auth";
import { prisma } from "@/lib/prisma";
import pdfParse from "pdf-parse";
import { userFriendlyError } from "@/lib/error";
import * as mammoth from "mammoth";

export const runtime = "nodejs";

const MAX_FILE_SIZE = 10 * 1024 * 1024;
const MIN_EXTRACTED_TEXT_LENGTH = 50;
const VISION_TIMEOUT_MS = 60_000; // 60 seconds timeout for Gemini Vision fallback

const ALLOWED_EXTENSIONS = new Set(["pdf", "docx", "txt"]);

function getFileExtension(fileName: string) {
  return fileName.split(".").pop()?.toLowerCase() ?? "";
}

function hasValidFileSignature(extension: string, buffer: Buffer) {
  if (extension === "pdf") {
    return buffer.subarray(0, 5).toString("ascii") === "%PDF-";
  }

  if (extension === "docx") {
    return (
      buffer.length >= 4 &&
      buffer[0] === 0x50 &&
      buffer[1] === 0x4b &&
      buffer[2] === 0x03 &&
      buffer[3] === 0x04
    );
  }

  return true;
}

function cleanExtractedText(text: string) {
  return text
    .replace(/```(?:text|txt)?/gi, "")
    .replace(/\u0000/g, "")
    .replace(/\r\n/g, "\n")
    .replace(/[\t ]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

async function extractPdfText(buffer: Buffer) {
  const data = await pdfParse(buffer);
  return data.text;
}

type GeminiResponse = {
  candidates?: Array<{
    content?: {
      parts?: Array<{
        text?: string;
      }>;
    };
  }>;
  error?: {
    message?: string;
    status?: string;
  };
};

type GeminiQuotaDetail = {
  retryDelay?: string;
};

function getRetryAfterSeconds(response: Response, rawResponse: string) {
  const retryAfterHeader = response.headers.get("retry-after");

  if (retryAfterHeader) {
    const parsedHeader = Number(retryAfterHeader);
    if (Number.isFinite(parsedHeader) && parsedHeader > 0) {
      return Math.ceil(parsedHeader);
    }
  }

  try {
    const parsed = JSON.parse(rawResponse) as {
      error?: {
        details?: Array<GeminiQuotaDetail>;
      };
    };

    const retryDelay = parsed.error?.details?.find(
      (detail) => typeof detail.retryDelay === "string",
    )?.retryDelay;

    if (retryDelay) {
      const seconds = Number.parseFloat(retryDelay.replace("s", ""));
      if (Number.isFinite(seconds) && seconds > 0) {
        return Math.ceil(seconds);
      }
    }
  } catch {
    // Ignore malformed quota metadata. Do not invent a retry duration.
  }

  return 0;
}

async function extractPdfTextWithGeminiVision(buffer: Buffer, overrideApiKey?: string) {
  const apiKey = overrideApiKey?.trim() || process.env.GEMINI_API_KEY;
  const model = process.env.GEMINI_MODEL || "gemini-1.5-flash";

  if (!apiKey) {
    throw new Error("No Gemini API key is available for AI document reading.");
  }

  const pdfData = buffer.toString("base64");

  if (!pdfData) {
    throw new Error("The uploaded PDF is empty.");
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), VISION_TIMEOUT_MS);

  let response: Response;
  try {
    response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
      {
        method: "POST",
        signal: controller.signal,
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey,
        },
        body: JSON.stringify({
          contents: [
            {
              role: "user",
              parts: [
                {
                  text: `Read every visible word from these document pages and return the complete text in correct reading order.

Rules:
- Preserve headings and section names.
- Preserve bullet points as separate lines.
- Preserve names, dates, email addresses, phone numbers, URLs, technologies, qualifications, and responsibilities exactly where possible.
- Do not summarize.
- Do not explain.
- Do not wrap the answer in markdown fences.
- Return plain extracted text only.`,
                },
                {
                  inlineData: {
                    mimeType: "application/pdf",
                    data: pdfData,
                  },
                },
              ],
            },
          ],
          generationConfig: {
            temperature: 0,
            maxOutputTokens: 6000,
          },
        }),
      },
    );
  } catch (error) {
      if (controller.signal.aborted) {
        throw new Error(
          "AI document reading took longer than expected. Try again or upload a smaller PDF.",
        );
      }
    throw error;
  } finally {
    clearTimeout(timeout);
  }

  const rawResponse = await response.text();

  if (!rawResponse) {
    throw new Error("Gemini returned an empty response.");
  }

  if (response.status === 429) {
    const retryAfterSeconds = getRetryAfterSeconds(response, rawResponse);
    throw new Error(`GEMINI_QUOTA:${retryAfterSeconds}`);
  }

  let data: GeminiResponse;

  try {
    data = JSON.parse(rawResponse) as GeminiResponse;
  } catch {
    throw new Error("Gemini returned an invalid response.");
  }

  if (!response.ok) {
    throw new Error(data.error?.message || "Gemini Vision request failed.");
  }

  const extractedText =
    data.candidates?.[0]?.content?.parts
      ?.map((part) => part.text || "")
      .join("\n") ?? "";

  return cleanExtractedText(extractedText);
}

async function extractDocxText(buffer: Buffer) {
  const result = await mammoth.extractRawText({ buffer });
  return result.value;
}

function extractTextFile(buffer: Buffer) {
  return buffer.toString("utf-8");
}

export async function POST(request: Request) {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user) {
      return NextResponse.json(
        {
          success: false,
          message: "You must be signed in to extract files.",
        },
        { status: 401 },
      );
    }

    const formData = await request.formData();
    const uploadedFile = formData.get("file");

    if (!(uploadedFile instanceof File)) {
      return NextResponse.json(
        {
          success: false,
          message: "Please select a file to upload.",
        },
        { status: 400 },
      );
    }

    const extension = getFileExtension(uploadedFile.name);

    if (!ALLOWED_EXTENSIONS.has(extension)) {
      return NextResponse.json(
        {
          success: false,
          message: "Unsupported file format. Upload a PDF, DOCX, or TXT file.",
        },
        { status: 415 },
      );
    }

    if (uploadedFile.size === 0) {
      return NextResponse.json(
        {
          success: false,
          message: "The uploaded file is empty.",
        },
        { status: 400 },
      );
    }

    if (uploadedFile.size > MAX_FILE_SIZE) {
      return NextResponse.json(
        {
          success: false,
          message: "File size must be 10 MB or less.",
        },
        { status: 413 },
      );
    }

    const arrayBuffer = await uploadedFile.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    if (!hasValidFileSignature(extension, buffer)) {
      return NextResponse.json(
        {
          success: false,
          message:
            "The file contents do not match its extension. Upload a valid PDF, DOCX, or TXT file.",
        },
        { status: 415 },
      );
    }

    let customApiKey: string | undefined;

    if (session.user) {
      const userId = (session.user as { id?: string })?.id;
      const sessionEmail = session.user?.email;

      let rows: Array<{ customGeminiApiKey: string | null }> = [];
      if (sessionEmail) {
        rows = await prisma.$queryRaw<Array<{ customGeminiApiKey: string | null }>>`
          SELECT "customGeminiApiKey"
          FROM "User"
          WHERE LOWER("email") = LOWER(${sessionEmail})
          LIMIT 1
        `;
      } else if (userId) {
        rows = await prisma.$queryRaw<Array<{ customGeminiApiKey: string | null }>>`
          SELECT "customGeminiApiKey"
          FROM "User"
          WHERE "id" = ${userId}
          LIMIT 1
        `;
      }

      customApiKey = rows[0]?.customGeminiApiKey?.trim();
    }

    let extractedText = "";
    let extractionMethod: "standard" | "vision" = "standard";

    if (extension === "pdf") {
      let standardPdfText = "";

      try {
        standardPdfText = cleanExtractedText(await extractPdfText(buffer));
      } catch (standardExtractionError) {
        console.warn(
          "Standard PDF extraction failed; attempting Gemini Vision fallback:",
          standardExtractionError,
        );
      }

      if (standardPdfText.length >= MIN_EXTRACTED_TEXT_LENGTH) {
        extractedText = standardPdfText;
      } else {
        extractionMethod = "vision";
        extractedText = await extractPdfTextWithGeminiVision(
          buffer,
          customApiKey,
        );
      }
    } else if (extension === "docx") {
      extractedText = cleanExtractedText(await extractDocxText(buffer));
    } else {
      extractedText = cleanExtractedText(extractTextFile(buffer));
    }

    if (extractedText.length < MIN_EXTRACTED_TEXT_LENGTH) {
      return NextResponse.json(
        {
          success: false,
          message:
            extension === "pdf"
              ? "AI could not find enough readable text in this PDF."
              : "The file does not contain enough readable text.",
        },
        { status: 422 },
      );
    }

    return NextResponse.json({
      success: true,
      fileName: uploadedFile.name,
      fileType: extension,
      characterCount: extractedText.length,
      extractionMethod,
      text: extractedText,
    });
  } catch (error) {
    console.error("File extraction failed:", error);

    if (error instanceof Error && error.message.startsWith("GEMINI_QUOTA:")) {
      const retryAfterSeconds = Number(
        error.message.replace("GEMINI_QUOTA:", ""),
      );

      return NextResponse.json(
        {
          success: false,
          code: "GEMINI_QUOTA",
          retryAfterSeconds:
            Number.isFinite(retryAfterSeconds) && retryAfterSeconds > 0
              ? retryAfterSeconds
              : null,
          message:
            Number.isFinite(retryAfterSeconds) && retryAfterSeconds > 0
              ? `Gemini free-tier limit reached. Retry after ${retryAfterSeconds} seconds.`
              : "Gemini free-tier quota is currently exhausted. Waiting 60 seconds may not reset it; try again later or use a different API key/project.",
        },
        { status: 429 },
      );
    }

    return NextResponse.json(
      {
        success: false,
        message: userFriendlyError(error),
      },
      { status: 500 },
    );
  }
}