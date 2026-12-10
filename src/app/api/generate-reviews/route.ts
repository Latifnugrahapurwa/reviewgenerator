import { NextRequest, NextResponse } from "next/server";
import { createGateway, gateway, generateText, Output } from "ai";
import { createGoogle } from "@ai-sdk/google";
import { createOpenAI } from "@ai-sdk/openai";
import { z } from "zod";
import {
  AIProvider,
  GenerateReviewsRequest,
  GenerateReviewsResponse,
  ReviewSentiment,
} from "@/types/studio";

const SENTIMENT_INSTRUCTIONS: Record<ReviewSentiment, string> = {
  "mostly-positive":
    "Generate mostly 5-star and 4-star reviews (at least 70% 5-star, remaining 4-star with realistic minor nitpicks so it feels authentic).",
  "all-five-star": "Generate all 5-star enthusiastic, detailed customer reviews.",
  balanced:
    "Generate a balanced mix of 5-star, 4-star, and 3-star reviews highlighting real pros and minor cons.",
  "critical-mix":
    "Include a mix of positive (4-5 star) and critical (1-3 star) reviews reflecting common buyer concerns.",
};

const ReviewItemSchema = z.object({
  authorName: z.string().describe("Full Name or Firstname L."),
  rating: z.number().int().min(1).max(5).describe("Star rating from 1 to 5"),
  title: z.string().describe("Short punchy review headline"),
  body: z
    .string()
    .describe(
      "Natural, specific 2-4 sentence customer review mentioning concrete details from the script/prompt."
    ),
  dateText: z
    .string()
    .describe("Month DD, YYYY (e.g. November 18, 2026)"),
  country: z.string().describe("Country name, e.g. the United States"),
  variant: z.string().describe("Purchased product variant, e.g. Color: Obsidian Black"),
  verifiedPurchase: z.boolean(),
  helpfulCount: z.number().int().min(0),
});

const ProductUpdateSchema = z.object({
  title: z.string(),
  brandLabel: z.string(),
  price: z.string(),
  originalPrice: z.string(),
  discountBadge: z.string(),
  breadcrumb: z.string(),
  bullets: z.array(z.string()).min(1).max(5),
});

function buildResponseSchema(includeProductDetails: boolean) {
  if (includeProductDetails) {
    return z.object({
      reviews: z.array(ReviewItemSchema).min(1),
      productUpdate: ProductUpdateSchema,
    });
  }
  return z.object({
    reviews: z.array(ReviewItemSchema).min(1),
  });
}

function buildSystemPrompt(req: GenerateReviewsRequest): string {
  const sentimentGuide =
    SENTIMENT_INSTRUCTIONS[req.sentiment] ??
    SENTIMENT_INSTRUCTIONS["mostly-positive"];

  const productNote = req.includeProductDetails
    ? `Also populate "productUpdate" with an e-commerce style title, brandLabel (e.g. "Visit the BrandName Store"), price, originalPrice, discountBadge, breadcrumb, and 3-4 concise feature bullets.`
    : `Only generate the "reviews" array.`;

  return `You are an expert e-commerce UI copywriter helping a video creator populate realistic product page mockups that align with their video script.

Rules:
- Generate exactly ${req.count} distinct reviews with varied reviewer names, writing styles, lengths, and dates in 2026.
- Language for review titles and bodies: ${req.language}.
- Rating distribution: ${sentimentGuide}
- ${productNote}
- Make sure the reviews directly reflect the user's video script / prompt so the creator can screen-record them cleanly.`;
}

function resolveModel(provider: AIProvider, userApiKey: string, modelId?: string) {
  if (provider === "gateway") {
    const gatewayKey =
      userApiKey || process.env.AI_GATEWAY_API_KEY || "";
    const hasOidc = Boolean(process.env.VERCEL_OIDC_TOKEN);

    if (!gatewayKey && !hasOidc) {
      throw new Error(
        "AI Gateway key belum tersedia. Tempel AI_GATEWAY_API_KEY di kolom BYOK, atau aktifkan Vercel OIDC / set AI_GATEWAY_API_KEY di Environment Variables Vercel."
      );
    }

    const selectedModel = modelId?.trim() || "google/gemini-2.5-flash";
    if (!selectedModel.includes("/")) {
      throw new Error(
        'Model AI Gateway harus memakai format "provider/model", misalnya "google/gemini-2.5-flash" atau "openai/gpt-4o-mini".'
      );
    }

    return userApiKey
      ? createGateway({ apiKey: userApiKey })(selectedModel)
      : gateway(selectedModel);
  }

  if (provider === "gemini") {
    const key =
      userApiKey ||
      process.env.GOOGLE_GENERATIVE_AI_API_KEY ||
      process.env.GEMINI_API_KEY ||
      "";
    if (!key) {
      throw new Error(
        "API key Gemini belum tersedia. Tempel API key Anda di kolom BYOK, atau atur GOOGLE_GENERATIVE_AI_API_KEY / GEMINI_API_KEY di Environment Variables Vercel."
      );
    }
    const google = createGoogle({ apiKey: key });
    return google(modelId?.trim() || "gemini-2.5-flash");
  }

  // openai
  const key = userApiKey || process.env.OPENAI_API_KEY || "";
  if (!key) {
    throw new Error(
      "API key OpenAI belum tersedia. Tempel API key Anda di kolom BYOK, atau atur OPENAI_API_KEY di Environment Variables Vercel."
    );
  }
  const openai = createOpenAI({ apiKey: key });
  return openai(modelId?.trim() || "gpt-4o-mini");
}

export async function GET() {
  return NextResponse.json({
    hasServerGatewayKey: Boolean(
      process.env.AI_GATEWAY_API_KEY || process.env.VERCEL_OIDC_TOKEN
    ),
    hasServerGeminiKey: Boolean(
      process.env.GOOGLE_GENERATIVE_AI_API_KEY || process.env.GEMINI_API_KEY
    ),
    hasServerOpenAIKey: Boolean(process.env.OPENAI_API_KEY),
  });
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as GenerateReviewsRequest;
    const prompt = (body.prompt || "").trim();

    if (!prompt) {
      return NextResponse.json(
        { error: "Prompt atau skrip video tidak boleh kosong." },
        { status: 400 }
      );
    }

    const provider: AIProvider =
      body.provider === "openai"
        ? "openai"
        : body.provider === "gemini"
          ? "gemini"
          : "gateway";

    const count = Math.min(8, Math.max(1, Number(body.count) || 3));
    const userApiKey = (body.apiKey || "").trim();
    const includeProductDetails = Boolean(body.includeProductDetails);

    let model;
    try {
      model = resolveModel(provider, userApiKey, body.model);
    } catch (configError) {
      return NextResponse.json(
        {
          error:
            configError instanceof Error
              ? configError.message
              : "Konfigurasi provider AI tidak valid.",
        },
        { status: 400 }
      );
    }

    const systemPrompt = buildSystemPrompt({
      ...body,
      count,
      provider,
      includeProductDetails,
    });

    const userMessage = `Product Title: ${body.productTitle || "(Not specified - infer from script)"}
Video Script / Prompt Instructions:
${prompt}`;

    const schema = buildResponseSchema(includeProductDetails);

    const { output } = await generateText({
      model,
      system: systemPrompt,
      prompt: userMessage,
      temperature: 0.8,
      output: Output.object({ schema }),
    });

    const responsePayload: GenerateReviewsResponse = {
      reviews: output.reviews.slice(0, count),
      ...("productUpdate" in output && output.productUpdate
        ? { productUpdate: output.productUpdate }
        : {}),
    };

    return NextResponse.json(responsePayload);
  } catch (err) {
    const message =
      err instanceof Error
        ? err.message
        : "Terjadi kesalahan saat memanggil AI SDK generator.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
