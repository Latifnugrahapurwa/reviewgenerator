import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { AIProvider, AIModelOption } from "@/types/studio";

const RequestSchema = z.object({
  provider: z.enum(["gateway", "gemini", "openai"]),
  apiKey: z.string().optional(),
});

interface ProviderModel {
  id?: string;
  name?: string;
  displayName?: string;
  baseModelId?: string;
  type?: string;
  released?: number;
  created?: number;
  supportedGenerationMethods?: string[];
  supported_parameters?: string[];
  tags?: string[];
  modalities?: {
    input?: string[];
    output?: string[];
  };
}

function getApiKey(provider: AIProvider, userApiKey: string): string {
  if (userApiKey) return userApiKey;
  if (provider === "gateway") return process.env.AI_GATEWAY_API_KEY || "";
  if (provider === "gemini") {
    return (
      process.env.GOOGLE_GENERATIVE_AI_API_KEY ||
      process.env.GEMINI_API_KEY ||
      ""
    );
  }
  return process.env.OPENAI_API_KEY || "";
}

function isProviderError(status: number): boolean {
  return status === 401 || status === 403;
}

async function fetchModels(
  provider: AIProvider,
  apiKey: string
): Promise<AIModelOption[]> {
  let url: string;
  const headers = new Headers();

  if (provider === "gateway") {
    const query = apiKey ? "?include_availability=true" : "";
    url = `https://ai-gateway.vercel.sh/v1/models${query}`;
    if (apiKey) headers.set("Authorization", `Bearer ${apiKey}`);
  } else if (provider === "gemini") {
    url = "https://generativelanguage.googleapis.com/v1beta/models?pageSize=100";
    if (apiKey) headers.set("x-goog-api-key", apiKey);
  } else {
    url = "https://api.openai.com/v1/models";
    if (apiKey) headers.set("Authorization", `Bearer ${apiKey}`);
  }

  const response = await fetch(url, {
    headers,
    signal: AbortSignal.timeout(15000),
    cache: "no-store",
  });

  if (!response.ok) {
    if (isProviderError(response.status)) {
      throw new Error("API Key ditolak oleh provider. Periksa key yang digunakan.");
    }
    throw new Error(
      `Provider gagal mengirim daftar model (HTTP ${response.status}).`
    );
  }

  const payload = (await response.json()) as {
    data?: ProviderModel[];
    models?: ProviderModel[];
  };
  const providerModels = provider === "gemini" ? payload.models : payload.data;

  if (!Array.isArray(providerModels)) {
    throw new Error("Format daftar model dari provider tidak dikenali.");
  }

  let models: AIModelOption[];
  if (provider === "gemini") {
    models = providerModels
      .filter((model) =>
        model.supportedGenerationMethods?.includes("generateContent")
      )
      .map((model) => ({
        id:
          model.baseModelId ||
          model.name?.replace(/^models\//, "") ||
          "",
        name: model.displayName || model.baseModelId || model.name || "",
      }))
      .filter((model) => model.id);
  } else if (provider === "openai") {
    models = providerModels
      .filter((model) => {
        const id = model.id || "";
        return (
          /^(gpt-|chatgpt-|o\d)/i.test(id) &&
          !/(audio|realtime|transcri|tts|embedding|moderation|image|search)/i.test(
            id
          )
        );
      })
      .map((model) => ({
        id: model.id || "",
        name: model.id || "",
      }))
      .filter((model) => model.id);
  } else {
    models = providerModels
      .filter(
        (model) =>
          model.type === "language" &&
          model.modalities?.output?.includes("text") &&
          (model.tags?.includes("structured-output") ||
            model.supported_parameters?.includes("structured_outputs") ||
            model.supported_parameters?.includes("response_format")) &&
          (!model.released || model.released <= Date.now() / 1000)
      )
      .map((model) => ({
        id: model.id || "",
        name: model.name || model.id || "",
      }))
      .filter((model) => model.id);
  }

  if (provider === "openai") {
    const createdById = new Map(
      providerModels.map((model) => [model.id, model.created || 0])
    );
    models.sort((a, b) => {
      const aCreated = createdById.get(a.id) || 0;
      const bCreated = createdById.get(b.id) || 0;
      return bCreated - aCreated || b.id.localeCompare(a.id);
    });
  } else if (provider === "gateway") {
    const releasedById = new Map(
      providerModels.map((model) => [model.id, model.released || 0])
    );
    models.sort((a, b) => {
      const aReleased = releasedById.get(a.id) || 0;
      const bReleased = releasedById.get(b.id) || 0;
      return bReleased - aReleased || b.id.localeCompare(a.id);
    });
  } else {
    models.sort((a, b) => b.id.localeCompare(a.id, undefined, { numeric: true }));
  }

  return models.slice(0, 200);
}

export async function POST(request: NextRequest) {
  let body: z.infer<typeof RequestSchema>;
  try {
    body = RequestSchema.parse(await request.json());
  } catch {
    return NextResponse.json(
      { error: "Permintaan daftar model tidak valid." },
      { status: 400 }
    );
  }

  const apiKey = getApiKey(body.provider, body.apiKey?.trim() || "");
  if (body.provider !== "gateway" && !apiKey) {
    return NextResponse.json(
      { error: "API Key provider ini belum tersedia." },
      { status: 400 }
    );
  }

  try {
    const models = await fetchModels(body.provider, apiKey);
    if (models.length === 0) {
      return NextResponse.json(
        { error: "Tidak ada model teks yang tersedia untuk API Key ini." },
        { status: 404 }
      );
    }
    return NextResponse.json({ models });
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Gagal mengambil daftar model dari provider.",
      },
      { status: 502 }
    );
  }
}
