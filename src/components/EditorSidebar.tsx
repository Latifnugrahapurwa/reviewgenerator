"use client";

import React, { useEffect, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  Check,
  ChevronDown,
  Copy,
  Eye,
  EyeOff,
  ImagePlus,
  KeyRound,
  LayoutTemplate,
  MessageSquarePlus,
  Package,
  Plus,
  RefreshCw,
  SlidersHorizontal,
  Sparkles,
  Star,
  Trash2,
  Wand2,
} from "lucide-react";
import {
  AIProvider,
  AIModelOption,
  CanvasBackground,
  ProductData,
  ReviewItem,
  ReviewLanguage,
  ReviewSentiment,
  StudioDisplaySettings,
  TemplateId,
  ViewportMode,
} from "@/types/studio";
import { AVATAR_COLORS, createSvgProductPlaceholder } from "@/lib/presets";

export type SidebarTab = "ai" | "product" | "reviews" | "display";

interface ServerKeyStatus {
  hasServerGatewayKey: boolean;
  hasServerGeminiKey: boolean;
  hasServerOpenAIKey: boolean;
}

interface EditorSidebarProps {
  activeTab: SidebarTab;
  onTabChange: (tab: SidebarTab) => void;
  product: ProductData;
  reviews: ReviewItem[];
  display: StudioDisplaySettings;
  serverKeys: ServerKeyStatus;
  onUpdateProduct: (patch: Partial<ProductData>) => void;
  onSetReviews: (reviews: ReviewItem[]) => void;
  onUpdateReview: (id: string, patch: Partial<ReviewItem>) => void;
  onUpdateDisplay: (patch: Partial<StudioDisplaySettings>) => void;
  onLoadQuickSample: () => void;
}

const PROMPT_TEMPLATES = [
  {
    label: "Review Baterai & Bass",
    text: "Saya sedang bahas produk ini di video. Tolong buatkan review yang memuji daya tahan baterai yang awet seharian, kualitas suara yang jernih/bass mantap, dan 1 review bintang 4 yang memberi catatan kecil soal bahan casing yang agak licin.",
  },
  {
    label: "Skincare Anti-Iritasi",
    text: "Produk ini dibahas di video untuk kulit sensitif. Buatkan review dari pembeli yang awalnya ragu tapi ternyata cepat meresap, tidak lengket, dan hasilnya terlihat setelah 2 minggu pemakaian.",
  },
  {
    label: "Perbandingan Pro & Kontra",
    text: "Skrip video saya membahas kelebihan harga terjangkau dibanding kompetitor mahal. Buatkan review yang membandingkan value-for-money, kemasan rapi, dan pengiriman cepat.",
  },
];

function isLegacyModel(provider: AIProvider, modelId: string): boolean {
  const id = modelId.trim();
  if (!id) return false;

  if (provider === "openai") {
    return (
      /^gpt-3\.5/i.test(id) ||
      /-(0301|0314|0613|1106)$/i.test(id) ||
      /-preview$/i.test(id)
    );
  }

  if (provider === "gemini") {
    return /^gemini-1\./i.test(id) || /-001$/i.test(id);
  }

  // gateway
  return /gpt-3\.5/i.test(id) || /-(0301|0314|0613|1106)$/i.test(id);
}

function pickPreferredModel(provider: AIProvider, models: AIModelOption[]): string {
  const ids = models.map((m) => m.id);

  const preferred: string[] =
    provider === "openai"
      ? [
          "gpt-4.1-mini",
          "gpt-4.1",
          "gpt-4o-mini",
          "gpt-4o",
          "o3-mini",
          "o3",
        ]
      : provider === "gemini"
        ? [
            "gemini-2.5-flash",
            "gemini-2.5-pro",
            "gemini-2.0-flash",
            "gemini-2.0-pro",
          ]
        : [
            "openai/gpt-4.1-mini",
            "openai/gpt-4o-mini",
            "google/gemini-2.5-flash",
            "google/gemini-2.0-flash",
          ];

  return (
    preferred.find((id) => ids.includes(id)) ||
    models.find((m) => !isLegacyModel(provider, m.id))?.id ||
    models[0]?.id ||
    ""
  );
}

function readImageAsDataUrl(
  file: File,
  callback: (dataUrl: string) => void
) {
  const reader = new FileReader();
  reader.onload = () => {
    if (typeof reader.result === "string") {
      callback(reader.result);
    }
  };
  reader.readAsDataURL(file);
}

function SidebarSection({
  title,
  hint,
  defaultOpen = true,
  children,
}: {
  title: string;
  hint?: string;
  defaultOpen?: boolean;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <section className="overflow-hidden rounded-xl border border-slate-800 bg-slate-950/60">
      <button
        type="button"
        onClick={() => setOpen((s) => !s)}
        className="flex w-full items-start justify-between gap-3 px-3 py-2.5 text-left hover:bg-slate-900/40"
        aria-expanded={open}
      >
        <div className="min-w-0">
          <div className="text-xs font-semibold text-white">{title}</div>
          {hint && (
            <div className="mt-0.5 truncate text-[11px] text-slate-400">
              {hint}
            </div>
          )}
        </div>
        <ChevronDown
          className={`mt-0.5 h-4 w-4 shrink-0 text-slate-400 transition-transform ${
            open ? "rotate-180" : ""
          }`}
        />
      </button>
      {open && <div className="space-y-3 px-3 pb-3">{children}</div>}
    </section>
  );
}

export function EditorSidebar({
  activeTab,
  onTabChange,
  product,
  reviews,
  display,
  serverKeys,
  onUpdateProduct,
  onSetReviews,
  onUpdateReview,
  onUpdateDisplay,
  onLoadQuickSample,
}: EditorSidebarProps) {
  // AI Generator state
  const [provider, setProvider] = useState<AIProvider>("gemini");
  const [model, setModel] = useState("");
  const [availableModels, setAvailableModels] = useState<AIModelOption[]>([]);
  const [isLoadingModels, setIsLoadingModels] = useState(false);
  const [modelsError, setModelsError] = useState<string | null>(null);
  const [modelsRefreshVersion, setModelsRefreshVersion] = useState(0);
  const [keysLoaded, setKeysLoaded] = useState(false);
  const [gatewayKey, setGatewayKey] = useState("");
  const [geminiKey, setGeminiKey] = useState("");
  const [openaiKey, setOpenaiKey] = useState("");
  const [showKey, setShowKey] = useState(false);
  const [prompt, setPrompt] = useState("");
  const [reviewCount, setReviewCount] = useState(3);
  const [language, setLanguage] = useState<ReviewLanguage>("English (US)");
  const [sentiment, setSentiment] =
    useState<ReviewSentiment>("mostly-positive");
  const [ratingMode, setRatingMode] = useState<
    "sentiment" | "exact" | "mix"
  >("sentiment");
  const [exactRating, setExactRating] = useState(5);
  const [ratingDistribution, setRatingDistribution] = useState<
    Record<1 | 2 | 3 | 4 | 5, number>
  >(() => ({ 5: 3, 4: 0, 3: 0, 2: 0, 1: 0 }));
  const [includeProductDetails, setIncludeProductDetails] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiSuccess, setAiSuccess] = useState<string | null>(null);
  const [expandedReviewId, setExpandedReviewId] = useState<string | null>(
    reviews[0]?.id ?? null
  );

  useEffect(() => {
    setGatewayKey(localStorage.getItem("rms_gateway_key") || "");
    setGeminiKey(localStorage.getItem("rms_gemini_key") || "");
    setOpenaiKey(localStorage.getItem("rms_openai_key") || "");
    setModel(localStorage.getItem("rms_gemini_model") || "");
    setKeysLoaded(true);
  }, []);

  useEffect(() => {
    setRatingDistribution((prev) => {
      const total = (Object.values(prev) as number[]).reduce(
        (sum, value) => sum + (Number.isFinite(value) ? value : 0),
        0
      );

      if (reviewCount <= 0) {
        return { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
      }

      if (total === reviewCount) return prev;

      const next = { ...prev };
      if (total === 0) {
        return { 5: reviewCount, 4: 0, 3: 0, 2: 0, 1: 0 };
      }

      const remainder = reviewCount - total;
      next[5] = Math.max(0, (next[5] || 0) + remainder);
      return next;
    });
  }, [reviewCount]);

  const activeApiKey =
    provider === "gateway"
      ? gatewayKey
      : provider === "gemini"
        ? geminiKey
        : openaiKey;
  const hasServerKeyForProvider =
    provider === "gateway"
      ? serverKeys.hasServerGatewayKey
      : provider === "gemini"
        ? serverKeys.hasServerGeminiKey
        : serverKeys.hasServerOpenAIKey;

  const handleProviderChange = (next: AIProvider) => {
    setProvider(next);
    const saved = localStorage.getItem(`rms_${next}_model`) || "";
    setModel(isLegacyModel(next, saved) ? "" : saved);
    setAiError(null);
  };

  const handleModelChange = (next: string) => {
    setModel(next);
    if (next) {
      localStorage.setItem(`rms_${provider}_model`, next);
    } else {
      localStorage.removeItem(`rms_${provider}_model`);
    }
  };

  const handleApiKeyChange = (val: string) => {
    if (provider === "gateway") {
      setGatewayKey(val);
      if (typeof window !== "undefined") {
        localStorage.setItem("rms_gateway_key", val);
      }
    } else if (provider === "gemini") {
      setGeminiKey(val);
      if (typeof window !== "undefined") {
        localStorage.setItem("rms_gemini_key", val);
      }
    } else {
      setOpenaiKey(val);
      if (typeof window !== "undefined") {
        localStorage.setItem("rms_openai_key", val);
      }
    }
  };

  useEffect(() => {
    if (!keysLoaded) return;
    if (provider !== "gateway" && !activeApiKey && !hasServerKeyForProvider) {
      setAvailableModels([]);
      setModelsError(null);
      setIsLoadingModels(false);
      return;
    }

    const controller = new AbortController();
    const timeout = window.setTimeout(async () => {
      setIsLoadingModels(true);
      setModelsError(null);
      try {
        const response = await fetch("/api/models", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            provider,
            apiKey: activeApiKey.trim() || undefined,
          }),
          signal: controller.signal,
        });
        const data = (await response.json()) as {
          models?: AIModelOption[];
          error?: string;
        };
        if (!response.ok) {
          throw new Error(data.error || "Gagal memuat daftar model.");
        }
        if (!Array.isArray(data.models) || data.models.length === 0) {
          throw new Error("Provider tidak mengembalikan model yang tersedia.");
        }

        setAvailableModels(data.models);
        const savedModel = localStorage.getItem(`rms_${provider}_model`) || "";
        const preferredModel = pickPreferredModel(provider, data.models);

        const selectedModel =
          savedModel &&
          data.models.some((item) => item.id === savedModel) &&
          !isLegacyModel(provider, savedModel)
            ? savedModel
            : preferredModel;

        setModel(selectedModel);
        if (selectedModel) {
          localStorage.setItem(`rms_${provider}_model`, selectedModel);
        }
      } catch (error) {
        if (!controller.signal.aborted) {
          setAvailableModels([]);
          setModelsError(
            error instanceof Error
              ? error.message
              : "Gagal memuat daftar model."
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setIsLoadingModels(false);
        }
      }
    }, 350);

    return () => {
      window.clearTimeout(timeout);
      controller.abort();
    };
  }, [
    activeApiKey,
    hasServerKeyForProvider,
    keysLoaded,
    modelsRefreshVersion,
    provider,
  ]);

  const handleGenerate = async (mode: "replace" | "append") => {
    setAiError(null);
    setAiSuccess(null);

    if (!prompt.trim()) {
      setAiError("Tuliskan skrip video atau prompt terlebih dahulu.");
      return;
    }

    setIsGenerating(true);
    try {
      const res = await fetch("/api/generate-reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt,
          productTitle: product.title,
          count: reviewCount,
          language,
          sentiment,
          exactRating: ratingMode === "exact" ? exactRating : undefined,
          ratingDistribution:
            ratingMode === "mix" ? ratingDistribution : undefined,
          includeProductDetails,
          provider,
          apiKey: activeApiKey.trim() || undefined,
          model,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || "Gagal generate review.");
      }

      const generatedReviews: ReviewItem[] = (data.reviews || []).map(
        (item: Omit<ReviewItem, "id" | "avatarColor">, idx: number) => ({
          ...item,
          id: `rev-${Date.now()}-${idx}`,
          avatarColor:
            AVATAR_COLORS[(reviews.length + idx) % AVATAR_COLORS.length],
        })
      );

      if (mode === "replace") {
        onSetReviews(generatedReviews);
      } else {
        onSetReviews([...reviews, ...generatedReviews]);
      }

      if (data.productUpdate) {
        onUpdateProduct(data.productUpdate);
      }

      if (generatedReviews[0]) {
        setExpandedReviewId(generatedReviews[0].id);
      }

      setAiSuccess(
        `Berhasil menerapkan ${generatedReviews.length} review ke halaman preview!`
      );
    } catch (err) {
      setAiError(
        err instanceof Error ? err.message : "Terjadi kesalahan saat generate."
      );
    } finally {
      setIsGenerating(false);
    }
  };

  const handleAddBlankReview = () => {
    const newId = `rev-${Date.now()}`;
    const newItem: ReviewItem = {
      id: newId,
      authorName: "Alex Rivera",
      avatarColor: AVATAR_COLORS[reviews.length % AVATAR_COLORS.length],
      rating: 5,
      title: "Exactly what I needed for daily use",
      body: "Works straight out of the box and matches the description. Build quality feels solid and reliable.",
      dateText: "December 5, 2026",
      country: "the United States",
      variant: "Color: Standard",
      verifiedPurchase: true,
      helpfulCount: 18,
    };
    onSetReviews([newItem, ...reviews]);
    setExpandedReviewId(newId);
  };

  const moveReview = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= reviews.length) return;
    const copy = [...reviews];
    const [item] = copy.splice(index, 1);
    copy.splice(target, 0, item);
    onSetReviews(copy);
  };

  const duplicateReview = (review: ReviewItem, index: number) => {
    const copy = [...reviews];
    const dup: ReviewItem = {
      ...review,
      id: `rev-${Date.now()}`,
      authorName: `${review.authorName} (Copy)`,
    };
    copy.splice(index + 1, 0, dup);
    onSetReviews(copy);
    setExpandedReviewId(dup.id);
  };

  const deleteReview = (id: string) => {
    onSetReviews(reviews.filter((r) => r.id !== id));
  };

  const tabs: {
    id: SidebarTab;
    label: string;
    description: string;
    icon: React.ReactNode;
  }[] = [
    {
      id: "ai",
      label: "AI Prompt",
      description: "Generate komentar dari skrip video + atur model & rating.",
      icon: <Sparkles className="h-4 w-4" />,
    },
    {
      id: "product",
      label: "Produk",
      description: "Edit judul, harga, gambar, dan rating produk.",
      icon: <Package className="h-4 w-4" />,
    },
    {
      id: "reviews",
      label: `Komentar (${reviews.length})`,
      description: "Tambah/edit komentar manual dan susun urutan.",
      icon: <MessageSquarePlus className="h-4 w-4" />,
    },
    {
      id: "display",
      label: "Tampilan",
      description: "Pilih template, ukuran layar, background, dan zoom.",
      icon: <LayoutTemplate className="h-4 w-4" />,
    },
  ];

  const activeTabMeta =
    tabs.find((t) => t.id === activeTab) ??
    tabs[0] ?? {
      id: "ai" as SidebarTab,
      label: "AI Prompt",
      description: "",
      icon: <Sparkles className="h-4 w-4" />,
    };

  return (
    <aside className="flex h-full w-full border-r border-slate-800 bg-slate-950 text-slate-100 lg:w-[430px] lg:shrink-0">
      {/* Icon rail */}
      <nav className="flex w-14 shrink-0 flex-col gap-1 border-r border-slate-800 bg-slate-950/70 px-2 py-3">
        {tabs.map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onTabChange(tab.id)}
              title={tab.label}
              className={`group flex h-10 w-10 items-center justify-center rounded-xl border transition-colors ${
                active
                  ? "border-amber-400/60 bg-amber-500 text-slate-950"
                  : "border-slate-800 bg-slate-900/40 text-slate-300 hover:bg-slate-900 hover:text-white"
              }`}
            >
              {tab.icon}
            </button>
          );
        })}
      </nav>

      {/* Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-10 border-b border-slate-800 bg-slate-900/70 px-4 py-3 backdrop-blur">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-800 text-slate-200">
              {activeTabMeta.icon}
            </div>
            <div className="min-w-0">
              <h2 className="truncate text-sm font-bold text-white">
                {activeTabMeta.label}
              </h2>
              <p className="truncate text-[11px] text-slate-400">
                {activeTabMeta.description}
              </p>
            </div>
          </div>
        </header>

        <div className="flex-1 overflow-y-auto p-4 space-y-5">
        {/* TAB 1: AI GENERATOR */}
        {activeTab === "ai" && (
          <div className="space-y-3">
            <SidebarSection
              title="Panduan"
              hint="Tempel skrip video, pilih model, lalu generate komentar."
              defaultOpen={false}
            >
              <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-100/90">
                <p className="font-semibold text-amber-300">
                  Langsung dari Skrip Video ke Halaman Preview
                </p>
                <p className="mt-1">
                  Tempel poin skrip video. AI akan mengisi nama reviewer, bintang,
                  judul, dan isi komentar langsung ke template.
                </p>
              </div>
            </SidebarSection>

            <SidebarSection
              title="Setup AI"
              hint="Provider, model, dan API key (tersimpan di browser)."
            >
              {/* Provider & Model */}
              <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-300">
                  Provider AI
                </label>
                <select
                  value={provider}
                  onChange={(e) =>
                    handleProviderChange(e.target.value as AIProvider)
                  }
                  className="w-full rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-2 text-xs text-white outline-none focus:border-amber-500"
                >
                  <option value="gateway">Vercel AI Gateway</option>
                  <option value="gemini">Google Gemini (BYOK)</option>
                  <option value="openai">OpenAI (BYOK)</option>
                </select>
              </div>
              <div>
                <div className="mb-1 flex items-center justify-between">
                  <label
                    htmlFor="ai-model"
                    className="text-xs font-medium text-slate-300"
                  >
                    Model
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      setModelsRefreshVersion((version) => version + 1)
                    }
                    disabled={isLoadingModels}
                    className="inline-flex items-center gap-1 text-[10px] text-slate-400 hover:text-amber-300 disabled:opacity-50"
                    title="Perbarui daftar model dari provider"
                  >
                    <RefreshCw
                      className={`h-3 w-3 ${
                        isLoadingModels ? "animate-spin" : ""
                      }`}
                    />
                    Refresh
                  </button>
                </div>
                <input
                  id="ai-model"
                  list={`ai-models-${provider}`}
                  type="text"
                  value={model}
                  onChange={(e) => handleModelChange(e.target.value)}
                  placeholder={isLoadingModels ? "Memuat model..." : "Pilih atau masukkan model"}
                  className="w-full rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-2 text-xs text-white outline-none focus:border-amber-500"
                />
                <datalist id={`ai-models-${provider}`}>
                  {availableModels.map((option) => (
                    <option key={option.id} value={option.id}>
                      {option.name}
                    </option>
                  ))}
                </datalist>
              </div>
            </div>
            {modelsError && (
              <p className="text-[11px] text-rose-300">{modelsError}</p>
            )}
            {!modelsError && availableModels.length > 0 && (
              <p className="-mt-3 text-[10px] text-slate-500">
                {availableModels.length} model ditemukan untuk provider ini.
              </p>
            )}

            {/* BYOK API Key */}
            <div className="rounded-xl border border-slate-800 bg-slate-950/50 p-3 space-y-2">
              <div className="flex items-center justify-between">
                <label className="flex items-center gap-1.5 text-xs font-medium text-slate-200">
                  <KeyRound className="h-3.5 w-3.5 text-amber-400" />
                  API Key (BYOK)
                </label>
                {hasServerKeyForProvider ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-medium text-emerald-300">
                    <Check className="h-3 w-3" /> Server Env Aktif
                  </span>
                ) : (
                  <span className="text-[10px] text-slate-400">
                    Disimpan di browser
                  </span>
                )}
              </div>
              <div className="relative">
                <input
                  type={showKey ? "text" : "password"}
                  value={activeApiKey}
                  onChange={(e) => handleApiKeyChange(e.target.value)}
                  placeholder={
                    hasServerKeyForProvider
                      ? "Opsional (sudah ada key / OIDC di Vercel)"
                      : provider === "gateway"
                        ? "Tempel AI Gateway API key (vck_...)"
                        : provider === "gemini"
                          ? "Tempel Gemini API key (AIza...)"
                          : "Tempel OpenAI API key (sk-...)"
                  }
                  className="w-full rounded-lg border border-slate-700 bg-slate-800 py-2 pl-2.5 pr-9 text-xs text-white outline-none focus:border-amber-500"
                />
                <button
                  type="button"
                  onClick={() => setShowKey((s) => !s)}
                  className="absolute inset-y-0 right-2 flex items-center text-slate-400 hover:text-white"
                  aria-label="Toggle API key visibility"
                >
                  {showKey ? (
                    <EyeOff className="h-3.5 w-3.5" />
                  ) : (
                    <Eye className="h-3.5 w-3.5" />
                  )}
                </button>
              </div>
            </div>

            </SidebarSection>

            <SidebarSection title="Prompt" hint="Tempel skrip video atau instruksi.">
              {/* Prompt Input */}
              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <label className="text-xs font-medium text-slate-200">
                    Prompt / Poin Skrip Video
                  </label>
                  <span className="text-[11px] text-slate-400">
                    Bebas bahasa ID / EN
                  </span>
                </div>
                <textarea
                  rows={4}
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  placeholder="Contoh: Saya sedang mereview mic wireless $25 untuk konten kreator. Buatkan 3 komentar yang memuji suaranya jernih di keramaian dan baterai awet 12 jam."
                  className="w-full rounded-xl border border-slate-700 bg-slate-800 p-3 text-xs leading-relaxed text-white placeholder:text-slate-500 outline-none focus:border-amber-500"
                />
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {PROMPT_TEMPLATES.map((tpl) => (
                    <button
                      key={tpl.label}
                      type="button"
                      onClick={() => setPrompt(tpl.text)}
                      className="rounded-md border border-slate-700 bg-slate-800/80 px-2 py-1 text-[10px] text-slate-300 hover:border-amber-500/60 hover:text-amber-300"
                    >
                      + {tpl.label}
                    </button>
                  ))}
                </div>
              </div>
            </SidebarSection>

            <SidebarSection title="Output" hint="Jumlah, bahasa, dan kontrol rating.">
              {/* Generation Controls */}
              <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="mb-1 block text-[11px] text-slate-400">
                  Jumlah
                </label>
                <select
                  value={reviewCount}
                  onChange={(e) => setReviewCount(Number(e.target.value))}
                  className="w-full rounded-lg border border-slate-700 bg-slate-800 px-2 py-1.5 text-xs text-white outline-none focus:border-amber-500"
                >
                  {[1, 2, 3, 4, 5, 6, 8].map((n) => (
                    <option key={n} value={n}>
                      {n} review
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-[11px] text-slate-400">
                  Bahasa Output
                </label>
                <select
                  value={language}
                  onChange={(e) =>
                    setLanguage(e.target.value as ReviewLanguage)
                  }
                  className="w-full rounded-lg border border-slate-700 bg-slate-800 px-2 py-1.5 text-xs text-white outline-none focus:border-amber-500"
                >
                  <option value="English (US)">English (US)</option>
                  <option value="Indonesian">Indonesia</option>
                  <option value="English (UK)">English (UK)</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-[11px] text-slate-400">
                  Mode Rating
                </label>
                <select
                  value={ratingMode}
                  onChange={(e) =>
                    setRatingMode(e.target.value as "sentiment" | "exact" | "mix")
                  }
                  className="w-full rounded-lg border border-slate-700 bg-slate-800 px-2 py-1.5 text-xs text-white outline-none focus:border-amber-500"
                >
                  <option value="sentiment">Nuansa rating</option>
                  <option value="exact">Semua sama (pilih bintang)</option>
                  <option value="mix">Campuran (atur jumlah per bintang)</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-[11px] text-slate-400">
                  {ratingMode === "exact"
                    ? "Bintang untuk semua review"
                    : ratingMode === "mix"
                      ? "Komposisi rating"
                      : "Nuansa"}
                </label>

                {ratingMode === "exact" ? (
                  <select
                    value={exactRating}
                    onChange={(e) => setExactRating(Number(e.target.value))}
                    className="w-full rounded-lg border border-slate-700 bg-slate-800 px-2 py-1.5 text-xs text-white outline-none focus:border-amber-500"
                  >
                    {[1, 2, 3, 4, 5].map((rating) => (
                      <option key={rating} value={rating}>
                        {rating} bintang
                      </option>
                    ))}
                  </select>
                ) : ratingMode === "mix" ? (
                  <div className="rounded-lg border border-slate-700 bg-slate-900/50 p-2.5">
                    <div className="grid grid-cols-5 gap-1.5">
                      {([5, 4, 3, 2, 1] as const).map((star) => (
                        <label key={star} className="space-y-1 text-[10px] text-slate-400">
                          <span className="block text-center">{star}★</span>
                          <input
                            type="number"
                            min={0}
                            max={reviewCount}
                            value={ratingDistribution[star]}
                            onChange={(e) => {
                              const raw = Number(e.target.value);
                              setRatingDistribution((prev) => {
                                const safeRaw = Number.isFinite(raw) ? Math.max(0, raw) : 0;
                                const clamped = Math.min(reviewCount, Math.floor(safeRaw));

                                const next = { ...prev, [star]: clamped } as Record<
                                  1 | 2 | 3 | 4 | 5,
                                  number
                                >;
                                let sum = (Object.values(next) as number[]).reduce(
                                  (s, v) => s + v,
                                  0
                                );

                                if (sum < reviewCount) {
                                  next[5] = Math.max(0, (next[5] || 0) + (reviewCount - sum));
                                  return next;
                                }

                                let overflow = sum - reviewCount;
                                if (overflow > 0) {
                                  const order = [5, 4, 3, 2, 1] as const;
                                  for (const bucket of order) {
                                    if (bucket === star) continue;
                                    if (overflow <= 0) break;
                                    const take = Math.min(overflow, next[bucket] || 0);
                                    next[bucket] = Math.max(0, (next[bucket] || 0) - take);
                                    overflow -= take;
                                  }
                                }

                                sum = (Object.values(next) as number[]).reduce(
                                  (s, v) => s + v,
                                  0
                                );
                                if (sum < reviewCount) {
                                  next[5] = Math.max(0, (next[5] || 0) + (reviewCount - sum));
                                }

                                return next;
                              });
                            }}
                            className="w-full rounded-md border border-slate-700 bg-slate-800 px-1.5 py-1 text-[11px] text-white outline-none focus:border-amber-500"
                          />
                        </label>
                      ))}
                    </div>
                    <p className="mt-2 text-[10px] text-slate-500">
                      Total harus sama dengan <span className="text-slate-300">Jumlah</span>.
                    </p>
                  </div>
                ) : (
                  <select
                    value={sentiment}
                    onChange={(e) => setSentiment(e.target.value as ReviewSentiment)}
                    className="w-full rounded-lg border border-slate-700 bg-slate-800 px-2 py-1.5 text-xs text-white outline-none focus:border-amber-500"
                  >
                    <option value="mostly-positive">Dominan 4-5★</option>
                    <option value="all-five-star">Semua 5★</option>
                    <option value="balanced">Seimbang 3-5★</option>
                    <option value="critical-mix">Campur 1-5★</option>
                  </select>
                )}
              </div>
            </div>

            <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-slate-800 bg-slate-800/40 px-3 py-2 text-xs text-slate-300">
              <input
                type="checkbox"
                checked={includeProductDetails}
                onChange={(e) => setIncludeProductDetails(e.target.checked)}
                className="h-3.5 w-3.5 accent-amber-500"
              />
              Sekalian generate judul, harga & deskripsi produk
            </label>
            </SidebarSection>

            <SidebarSection
              title="Generate"
              hint="Replace atau append komentar ke halaman preview."
            >
              {aiError && (
                <div className="rounded-lg border border-rose-500/40 bg-rose-500/10 p-2.5 text-xs text-rose-200">
                  {aiError}
                </div>
              )}

              {aiSuccess && (
                <div className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 p-2.5 text-xs text-emerald-200">
                  {aiSuccess}
                </div>
              )}

              <div className="flex flex-col gap-2">
              <button
                type="button"
                disabled={isGenerating}
                onClick={() => handleGenerate("replace")}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-amber-500 px-4 py-2.5 text-xs font-bold text-slate-950 shadow-lg shadow-amber-500/10 transition hover:bg-amber-400 disabled:opacity-50"
              >
                <Sparkles className="h-4 w-4" />
                {isGenerating
                  ? "Sedang Generate..."
                  : "Generate & Ganti Semua Komentar"}
              </button>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={isGenerating}
                  onClick={() => handleGenerate("append")}
                  className="flex items-center justify-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-xs font-medium text-slate-200 hover:bg-slate-700 disabled:opacity-50"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Tambah ke Bawah
                </button>
                <button
                  type="button"
                  onClick={onLoadQuickSample}
                  className="flex items-center justify-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-xs font-medium text-amber-300 hover:bg-slate-700"
                >
                  <Wand2 className="h-3.5 w-3.5" />
                  Isi Contoh Cepat
                </button>
              </div>
            </div>
            </SidebarSection>
          </div>
        )}

        {/* TAB 2: PRODUCT EDITOR */}
        {activeTab === "product" && (
          <div className="space-y-3">
            <SidebarSection title="Info Produk" hint="Header, brand, dan judul.">
              <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="mb-1 block text-xs text-slate-400">
                  Nama Toko / Header
                </label>
                <input
                  type="text"
                  value={product.storeBrand}
                  onChange={(e) =>
                    onUpdateProduct({ storeBrand: e.target.value })
                  }
                  className="w-full rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-2 text-xs text-white outline-none focus:border-amber-500"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-slate-400">
                  Label Brand
                </label>
                <input
                  type="text"
                  value={product.brandLabel}
                  onChange={(e) =>
                    onUpdateProduct({ brandLabel: e.target.value })
                  }
                  className="w-full rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-2 text-xs text-white outline-none focus:border-amber-500"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs text-slate-400">
                Judul Produk
              </label>
              <textarea
                rows={3}
                value={product.title}
                onChange={(e) => onUpdateProduct({ title: e.target.value })}
                className="w-full rounded-lg border border-slate-700 bg-slate-800 p-2.5 text-xs text-white outline-none focus:border-amber-500"
              />
            </div>
            </SidebarSection>

            <SidebarSection title="Gambar" hint="Upload gambar atau tempel URL.">
              {/* Image Upload / URL */}
              <div className="rounded-xl border border-slate-800 bg-slate-950/50 p-3 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-200">
                  Gambar Produk
                </span>
                <button
                  type="button"
                  onClick={() =>
                    onUpdateProduct({
                      imageUrl: createSvgProductPlaceholder(product.title),
                    })
                  }
                  className="text-[11px] text-slate-400 hover:text-amber-300"
                >
                  Reset Placeholder
                </button>
              </div>
              <div className="flex items-center gap-2">
                <label className="flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-dashed border-slate-600 bg-slate-800/80 px-3 py-2 text-xs font-medium text-slate-200 hover:border-amber-500 hover:text-amber-300">
                  <ImagePlus className="h-4 w-4" />
                  Upload Gambar
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) {
                        readImageAsDataUrl(file, (url) =>
                          onUpdateProduct({ imageUrl: url })
                        );
                      }
                    }}
                  />
                </label>
              </div>
              <input
                type="text"
                value={
                  product.imageUrl.startsWith("data:") ? "" : product.imageUrl
                }
                onChange={(e) => onUpdateProduct({ imageUrl: e.target.value })}
                placeholder="Atau tempel URL gambar (https://...)"
                className="w-full rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1.5 text-xs text-white outline-none focus:border-amber-500"
              />
            </div>
            </SidebarSection>

            <SidebarSection title="Harga" hint="Harga utama, coret, dan diskon.">
              {/* Pricing */}
              <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="mb-1 block text-xs text-slate-400">
                  Harga
                </label>
                <input
                  type="text"
                  value={product.price}
                  onChange={(e) => onUpdateProduct({ price: e.target.value })}
                  className="w-full rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1.5 text-xs text-white outline-none focus:border-amber-500"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-slate-400">
                  Harga Coret
                </label>
                <input
                  type="text"
                  value={product.originalPrice}
                  onChange={(e) =>
                    onUpdateProduct({ originalPrice: e.target.value })
                  }
                  className="w-full rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1.5 text-xs text-white outline-none focus:border-amber-500"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-slate-400">
                  Diskon
                </label>
                <input
                  type="text"
                  value={product.discountBadge}
                  onChange={(e) =>
                    onUpdateProduct({ discountBadge: e.target.value })
                  }
                  className="w-full rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1.5 text-xs text-white outline-none focus:border-amber-500"
                />
              </div>
            </div>
            </SidebarSection>

            <SidebarSection title="Rating" hint="Auto-calc dari review atau set manual.">
              {/* Rating Mode */}
              <div className="rounded-xl border border-slate-800 bg-slate-950/50 p-3 space-y-2.5">
              <label className="flex cursor-pointer items-center justify-between text-xs text-slate-200">
                <span>Hitung rating otomatis dari daftar review</span>
                <input
                  type="checkbox"
                  checked={product.autoCalculateRating}
                  onChange={(e) =>
                    onUpdateProduct({ autoCalculateRating: e.target.checked })
                  }
                  className="h-4 w-4 accent-amber-500"
                />
              </label>
              {!product.autoCalculateRating && (
                <div className="grid grid-cols-2 gap-2 pt-1">
                  <div>
                    <label className="mb-1 block text-[11px] text-slate-400">
                      Rating Manual (1-5)
                    </label>
                    <input
                      type="number"
                      step="0.1"
                      min="1"
                      max="5"
                      value={product.manualRating}
                      onChange={(e) =>
                        onUpdateProduct({
                          manualRating: Number(e.target.value) || 4.8,
                        })
                      }
                      className="w-full rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1.5 text-xs text-white"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] text-slate-400">
                      Jumlah Ratings
                    </label>
                    <input
                      type="number"
                      min="1"
                      value={product.manualReviewCount}
                      onChange={(e) =>
                        onUpdateProduct({
                          manualReviewCount: Number(e.target.value) || 100,
                        })
                      }
                      className="w-full rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1.5 text-xs text-white"
                    />
                  </div>
                </div>
              )}
            </div>
            </SidebarSection>

            <SidebarSection title="Fitur" hint="Poin 'About this item' di halaman.">
              {/* Bullets */}
              <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-200">
                  Poin Fitur (About This Item)
                </span>
                <button
                  type="button"
                  onClick={() =>
                    onUpdateProduct({
                      bullets: [...product.bullets, "New product highlight."],
                    })
                  }
                  className="inline-flex items-center gap-1 text-xs text-amber-400 hover:text-amber-300"
                >
                  <Plus className="h-3.5 w-3.5" /> Tambah Poin
                </button>
              </div>
              {product.bullets.map((b, idx) => (
                <div key={idx} className="flex gap-1.5">
                  <textarea
                    rows={2}
                    value={b}
                    onChange={(e) => {
                      const next = [...product.bullets];
                      next[idx] = e.target.value;
                      onUpdateProduct({ bullets: next });
                    }}
                    className="flex-1 rounded-lg border border-slate-700 bg-slate-800 p-2 text-xs text-white outline-none focus:border-amber-500"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateProduct({
                        bullets: product.bullets.filter((_, i) => i !== idx),
                      })
                    }
                    className="self-start rounded-lg border border-slate-700 p-2 text-slate-400 hover:border-rose-500/50 hover:text-rose-400"
                    title="Hapus poin"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
              </div>
            </SidebarSection>
          </div>
        )}

        {/* TAB 3: REVIEWS EDITOR */}
        {activeTab === "reviews" && (
          <div className="space-y-3">
            <SidebarSection
              title="Quick actions"
              hint="Tambah komentar manual, lalu edit detailnya di list."
            >
              <button
                type="button"
                onClick={handleAddBlankReview}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-amber-500/50 bg-amber-500/10 py-2.5 text-xs font-semibold text-amber-300 hover:bg-amber-500/20"
              >
                <Plus className="h-4 w-4" />
                Tambah Komentar Manual
              </button>
            </SidebarSection>

            <SidebarSection
              title="Daftar komentar"
              hint="Klik untuk expand. Ada tombol naik/turun/duplikat/hapus."
            >
              {reviews.map((rev, index) => {
                const isOpen = expandedReviewId === rev.id;
                return (
                  <div
                    key={rev.id}
                    className="overflow-hidden rounded-xl border border-slate-800 bg-slate-950/60"
                  >
                  <div
                    onClick={() =>
                      setExpandedReviewId(isOpen ? null : rev.id)
                    }
                    className="flex cursor-pointer items-center justify-between gap-2 px-3 py-2.5 hover:bg-slate-800/60"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="truncate text-xs font-semibold text-white">
                          {rev.authorName}
                        </span>
                        <span className="inline-flex items-center gap-0.5 rounded bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-bold text-amber-300">
                          {rev.rating}★
                        </span>
                      </div>
                      <p className="truncate text-[11px] text-slate-400">
                        {rev.title}
                      </p>
                    </div>
                    <div
                      className="flex items-center gap-1"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        type="button"
                        onClick={() => moveReview(index, -1)}
                        disabled={index === 0}
                        className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-white disabled:opacity-30"
                        title="Naikkan"
                      >
                        <ArrowUp className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => moveReview(index, 1)}
                        disabled={index === reviews.length - 1}
                        className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-white disabled:opacity-30"
                        title="Turunkan"
                      >
                        <ArrowDown className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => duplicateReview(rev, index)}
                        className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
                        title="Duplikat"
                      >
                        <Copy className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteReview(rev.id)}
                        className="rounded p-1 text-slate-400 hover:bg-rose-500/20 hover:text-rose-400"
                        title="Hapus"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  {isOpen && (
                    <div className="space-y-3 border-t border-slate-800 p-3">
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="mb-1 block text-[11px] text-slate-400">
                            Nama Reviewer
                          </label>
                          <input
                            type="text"
                            value={rev.authorName}
                            onChange={(e) =>
                              onUpdateReview(rev.id, {
                                authorName: e.target.value,
                              })
                            }
                            className="w-full rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1.5 text-xs text-white"
                          />
                        </div>
                        <div>
                          <label className="mb-1 block text-[11px] text-slate-400">
                            Rating Bintang
                          </label>
                          <div className="flex items-center gap-1 pt-1">
                            {[1, 2, 3, 4, 5].map((star) => (
                              <button
                                key={star}
                                type="button"
                                onClick={() =>
                                  onUpdateReview(rev.id, { rating: star })
                                }
                                className="p-0.5"
                              >
                                <Star
                                  className={`h-4 w-4 ${
                                    star <= rev.rating
                                      ? "fill-amber-400 text-amber-400"
                                      : "text-slate-600"
                                  }`}
                                />
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>

                      <div>
                        <label className="mb-1 block text-[11px] text-slate-400">
                          Judul Review
                        </label>
                        <input
                          type="text"
                          value={rev.title}
                          onChange={(e) =>
                            onUpdateReview(rev.id, { title: e.target.value })
                          }
                          className="w-full rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1.5 text-xs text-white"
                        />
                      </div>

                      <div>
                        <label className="mb-1 block text-[11px] text-slate-400">
                          Isi Komentar
                        </label>
                        <textarea
                          rows={3}
                          value={rev.body}
                          onChange={(e) =>
                            onUpdateReview(rev.id, { body: e.target.value })
                          }
                          className="w-full rounded-lg border border-slate-700 bg-slate-800 p-2 text-xs text-white"
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="mb-1 block text-[11px] text-slate-400">
                            Tanggal
                          </label>
                          <input
                            type="text"
                            value={rev.dateText}
                            onChange={(e) =>
                              onUpdateReview(rev.id, {
                                dateText: e.target.value,
                              })
                            }
                            className="w-full rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1.5 text-xs text-white"
                          />
                        </div>
                        <div>
                          <label className="mb-1 block text-[11px] text-slate-400">
                            Negara
                          </label>
                          <input
                            type="text"
                            value={rev.country}
                            onChange={(e) =>
                              onUpdateReview(rev.id, {
                                country: e.target.value,
                              })
                            }
                            className="w-full rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1.5 text-xs text-white"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="mb-1 block text-[11px] text-slate-400">
                            Varian Produk
                          </label>
                          <input
                            type="text"
                            value={rev.variant}
                            onChange={(e) =>
                              onUpdateReview(rev.id, {
                                variant: e.target.value,
                              })
                            }
                            className="w-full rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1.5 text-xs text-white"
                          />
                        </div>
                        <div>
                          <label className="mb-1 block text-[11px] text-slate-400">
                            Jumlah Helpful
                          </label>
                          <input
                            type="number"
                            min={0}
                            value={rev.helpfulCount}
                            onChange={(e) =>
                              onUpdateReview(rev.id, {
                                helpfulCount: Math.max(
                                  0,
                                  Number(e.target.value) || 0
                                ),
                              })
                            }
                            className="w-full rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1.5 text-xs text-white"
                          />
                        </div>
                      </div>

                      <div className="flex items-center justify-between pt-1">
                        <label className="flex cursor-pointer items-center gap-2 text-xs text-slate-300">
                          <input
                            type="checkbox"
                            checked={rev.verifiedPurchase}
                            onChange={(e) =>
                              onUpdateReview(rev.id, {
                                verifiedPurchase: e.target.checked,
                              })
                            }
                            className="accent-amber-500"
                          />
                          Verified Purchase
                        </label>

                        <div className="flex items-center gap-2">
                          {rev.imageUrl && (
                            <button
                              type="button"
                              onClick={() =>
                                onUpdateReview(rev.id, { imageUrl: undefined })
                              }
                              className="text-[11px] text-rose-400 hover:underline"
                            >
                              Hapus Foto
                            </button>
                          )}
                          <label className="cursor-pointer rounded-md border border-slate-700 bg-slate-800 px-2 py-1 text-[11px] text-slate-200 hover:border-amber-500">
                            + Foto Review
                            <input
                              type="file"
                              accept="image/*"
                              className="hidden"
                              onChange={(e) => {
                                const file = e.target.files?.[0];
                                if (file) {
                                  readImageAsDataUrl(file, (url) =>
                                    onUpdateReview(rev.id, { imageUrl: url })
                                  );
                                }
                              }}
                            />
                          </label>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
            </SidebarSection>
          </div>
        )}

        {/* TAB 4: DISPLAY & TEMPLATE */}
        {activeTab === "display" && (
          <div className="space-y-3">
            <SidebarSection title="Template">
              <div className="grid grid-cols-2 gap-2">
                {(
                  [
                    {
                      id: "amazon-product-page",
                      title: "Produk",
                      icon: <Package className="h-4 w-4" />,
                    },
                    {
                      id: "amazon-reviews-focus",
                      title: "Reviews",
                      icon: <Star className="h-4 w-4" />,
                    },
                    {
                      id: "amazon-single-review",
                      title: "Single Review",
                      icon: <MessageSquarePlus className="h-4 w-4" />,
                    },
                    {
                      id: "video-overlay-cards",
                      title: "Overlay",
                      icon: <LayoutTemplate className="h-4 w-4" />,
                    },
                  ] as { id: TemplateId; title: string; icon: React.ReactNode }[]
                ).map((tpl) => {
                  const selected = display.template === tpl.id;
                  return (
                    <button
                      key={tpl.id}
                      type="button"
                      onClick={() => onUpdateDisplay({ template: tpl.id })}
                      className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-left text-xs font-semibold transition ${
                        selected
                          ? "border-amber-500 bg-amber-500 text-slate-950"
                          : "border-slate-800 bg-slate-950/60 text-slate-200 hover:border-slate-700 hover:bg-slate-900/40"
                      }`}
                    >
                      <span
                        className={selected ? "text-slate-950" : "text-amber-300"}
                      >
                        {tpl.icon}
                      </span>
                      <span className="truncate">{tpl.title}</span>
                    </button>
                  );
                })}
              </div>
            </SidebarSection>

            {display.template === "amazon-single-review" && (
              <SidebarSection title="Kustomisasi">
                <div>
                  <label className="mb-1 block text-[11px] text-slate-400">
                    Nama akun di header
                  </label>
                  <input
                    type="text"
                    value={product.accountName || "Latif"}
                    onChange={(e) =>
                      onUpdateProduct({ accountName: e.target.value })
                    }
                    className="w-full rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1.5 text-xs text-white"
                  />
                </div>

                <label className="flex cursor-pointer items-center justify-between text-[11px] text-slate-300">
                  <span>Hitung Global Rating dari daftar review</span>
                  <input
                    type="checkbox"
                    checked={product.autoCalculateRating}
                    onChange={(e) =>
                      onUpdateProduct({
                        autoCalculateRating: e.target.checked,
                      })
                    }
                    className="h-4 w-4 accent-amber-500"
                  />
                </label>

                {!product.autoCalculateRating && (
                  <>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="mb-1 block text-[11px] text-slate-400">
                          Rata-rata rating (1-5)
                        </label>
                        <input
                          type="number"
                          step="0.1"
                          min="1"
                          max="5"
                          value={product.manualRating}
                          onChange={(e) =>
                            onUpdateProduct({
                              manualRating: Math.min(
                                5,
                                Math.max(1, Number(e.target.value) || 1)
                              ),
                            })
                          }
                          className="w-full rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1.5 text-xs text-white"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-[11px] text-slate-400">
                          Jumlah Global Ratings
                        </label>
                        <input
                          type="number"
                          min="0"
                          value={product.manualReviewCount}
                          onChange={(e) =>
                            onUpdateProduct({
                              manualReviewCount: Math.max(
                                0,
                                Number(e.target.value) || 0
                              ),
                            })
                          }
                          className="w-full rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1.5 text-xs text-white"
                        />
                      </div>
                    </div>
                    <div>
                      <span className="mb-1 block text-[11px] text-slate-400">
                        Distribusi bintang (%; dinormalisasi ke 100%)
                      </span>
                      <div className="grid grid-cols-5 gap-1.5">
                        {([5, 4, 3, 2, 1] as const).map((star) => (
                          <label
                            key={star}
                            className="text-center text-[10px] text-slate-400"
                          >
                            {star}★
                            <input
                              type="number"
                              min="0"
                              max="100"
                              value={
                                product.manualRatingBreakdown?.[star] ?? 0
                              }
                              onChange={(e) => {
                                const nextBreakdown = {
                                  5:
                                    product.manualRatingBreakdown?.[5] ?? 78,
                                  4:
                                    product.manualRatingBreakdown?.[4] ?? 14,
                                  3: product.manualRatingBreakdown?.[3] ?? 5,
                                  2: product.manualRatingBreakdown?.[2] ?? 2,
                                  1: product.manualRatingBreakdown?.[1] ?? 1,
                                };
                                nextBreakdown[star] = Math.max(
                                  0,
                                  Math.min(100, Number(e.target.value) || 0)
                                );
                                onUpdateProduct({
                                  manualRatingBreakdown: nextBreakdown,
                                });
                              }}
                              className="mt-1 w-full rounded border border-slate-700 bg-slate-800 px-1 py-1 text-center text-[10px] text-white"
                            />
                          </label>
                        ))}
                      </div>
                    </div>
                  </>
                )}
              </SidebarSection>
            )}

            <SidebarSection title="Ukuran / Rasio">
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    { id: "desktop", label: "Desktop 16:9" },
                    { id: "mobile", label: "Mobile" },
                    { id: "shorts", label: "Shorts 9:16" },
                  ] as { id: ViewportMode; label: string }[]
                ).map((vp) => (
                  <button
                    key={vp.id}
                    type="button"
                    onClick={() => onUpdateDisplay({ viewport: vp.id })}
                    className={`rounded-lg border px-2 py-2 text-xs font-medium ${
                      display.viewport === vp.id
                        ? "border-amber-500 bg-amber-500 text-slate-950"
                        : "border-slate-700 bg-slate-800 text-slate-300 hover:bg-slate-700"
                    }`}
                  >
                    {vp.label}
                  </button>
                ))}
              </div>
            </SidebarSection>

            <SidebarSection title="Background">
              <div className="grid grid-cols-2 gap-2">
                {(
                  [
                    { id: "default", label: "Marketplace Putih" },
                    { id: "dark-studio", label: "Dark Studio" },
                    { id: "chroma-green", label: "Green Screen" },
                    { id: "clean-white", label: "Clean White" },
                  ] as { id: CanvasBackground; label: string }[]
                ).map((bg) => (
                  <button
                    key={bg.id}
                    type="button"
                    onClick={() => onUpdateDisplay({ background: bg.id })}
                    className={`rounded-lg border px-2.5 py-2 text-xs font-medium ${
                      display.background === bg.id
                        ? "border-amber-500 bg-amber-500/20 text-amber-300"
                        : "border-slate-700 bg-slate-800 text-slate-300 hover:bg-slate-700"
                    }`}
                  >
                    {bg.label}
                  </button>
                ))}
              </div>
            </SidebarSection>

            <SidebarSection title="Zoom">
              <div>
                <div className="mb-1 flex items-center justify-between text-xs">
                  <span className="flex items-center gap-1.5 font-semibold text-slate-200">
                    <SlidersHorizontal className="h-3.5 w-3.5 text-amber-400" />
                    Zoom
                  </span>
                  <span className="font-mono text-amber-300">{display.zoom}%</span>
                </div>
                <input
                  type="range"
                  min={50}
                  max={125}
                  step={5}
                  value={display.zoom}
                  onChange={(e) =>
                    onUpdateDisplay({ zoom: Number(e.target.value) })
                  }
                  className="w-full accent-amber-500"
                />
              </div>
            </SidebarSection>

            <SidebarSection title="Toggles">
              <div className="space-y-2 text-xs text-slate-300">
                <label className="flex cursor-pointer items-center justify-between">
                  <span>Klik teks untuk edit</span>
                  <input
                    type="checkbox"
                    checked={display.inlineEditEnabled}
                    onChange={(e) =>
                      onUpdateDisplay({ inlineEditEnabled: e.target.checked })
                    }
                    className="accent-amber-500"
                  />
                </label>
                <label className="flex cursor-pointer items-center justify-between">
                  <span>Header Navbar</span>
                  <input
                    type="checkbox"
                    checked={display.showNavbar}
                    onChange={(e) =>
                      onUpdateDisplay({ showNavbar: e.target.checked })
                    }
                    className="accent-amber-500"
                  />
                </label>
                <label className="flex cursor-pointer items-center justify-between">
                  <span>Diagram Bintang</span>
                  <input
                    type="checkbox"
                    checked={display.showRatingBreakdown}
                    onChange={(e) =>
                      onUpdateDisplay({ showRatingBreakdown: e.target.checked })
                    }
                    className="accent-amber-500"
                  />
                </label>
                <label className="flex cursor-pointer items-center justify-between">
                  <span>Tombol Helpful</span>
                  <input
                    type="checkbox"
                    checked={display.showHelpfulButtons}
                    onChange={(e) =>
                      onUpdateDisplay({ showHelpfulButtons: e.target.checked })
                    }
                    className="accent-amber-500"
                  />
                </label>
              </div>
            </SidebarSection>
          </div>
        )}
      </div>
      </div>
    </aside>
  );
}
