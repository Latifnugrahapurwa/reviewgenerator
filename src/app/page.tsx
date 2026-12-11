"use client";

import React, { useEffect, useRef, useState } from "react";
import { toPng } from "html-to-image";
import {
  Download,
  FileJson,
  FolderOpen,
  Maximize2,
  Minimize2,
  PanelLeftClose,
  PanelLeftOpen,
  RotateCcw,
  Save,
  Sparkles,
  Upload,
} from "lucide-react";
import {
  ProductData,
  ReviewItem,
  StudioDisplaySettings,
  StudioProject,
} from "@/types/studio";
import { DEFAULT_PRESETS } from "@/lib/presets";
import { EditorSidebar, SidebarTab } from "@/components/EditorSidebar";
import { MarketplacePreview } from "@/components/MarketplacePreview";

const STORAGE_KEY = "reviewmock_studio_projects_v1";

export default function StudioPage() {
  const [presets, setPresets] = useState<StudioProject[]>(DEFAULT_PRESETS);
  const [project, setProject] = useState<StudioProject>(DEFAULT_PRESETS[0]);
  const [activeTab, setActiveTab] = useState<SidebarTab>("ai");
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [isRecordingMode, setIsRecordingMode] = useState(false);
  const [recordingScale, setRecordingScale] = useState(1);
  const [isExportingPng, setIsExportingPng] = useState(false);
  const [exportQuality, setExportQuality] = useState<"HD" | "FHD" | "UHD">(
    "FHD"
  );
  const [exportMode, setExportMode] = useState<"match-preview" | "video-frame">(
    "match-preview"
  );
  const [toast, setToast] = useState<string | null>(null);
  const [serverKeys, setServerKeys] = useState({
    hasServerGatewayKey: false,
    hasServerGeminiKey: false,
    hasServerOpenAIKey: false,
  });

  const exportRef = useRef<HTMLDivElement | null>(null);
  const exportPngRef = useRef<HTMLDivElement | null>(null);
  const jsonInputRef = useRef<HTMLInputElement | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 3000);
  };

  // Load saved custom projects & check server env keys
  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as StudioProject[];
        if (Array.isArray(parsed) && parsed.length > 0) {
          setPresets(parsed);
          setProject(parsed[0]);
        }
      }
    } catch {
      // Ignore malformed localStorage
    }

    fetch("/api/generate-reviews")
      .then((r) => r.json())
      .then((data) => {
        if (data && typeof data === "object") {
          setServerKeys({
            hasServerGatewayKey: Boolean(data.hasServerGatewayKey),
            hasServerGeminiKey: Boolean(data.hasServerGeminiKey),
            hasServerOpenAIKey: Boolean(data.hasServerOpenAIKey),
          });
        }
      })
      .catch(() => {});
  }, []);

  // ESC exits recording mode
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isRecordingMode) {
        setIsRecordingMode(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isRecordingMode]);

  // Recording mode: fit 16:9 canvas into viewport
  useEffect(() => {
    if (!isRecordingMode) return;

    const base = { width: 1280, height: 720 };
    const update = () => {
      // Reserve a little space so it feels like a clean fullscreen stage.
      const padding = 24;
      const scale = Math.min(
        (window.innerWidth - padding) / base.width,
        (window.innerHeight - padding) / base.height
      );
      setRecordingScale(Number.isFinite(scale) ? Math.max(0.1, scale) : 1);
    };

    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, [isRecordingMode]);

  const updateProduct = (patch: Partial<ProductData>) => {
    setProject((prev) => ({
      ...prev,
      product: { ...prev.product, ...patch },
    }));
  };

  const setReviews = (reviews: ReviewItem[]) => {
    setProject((prev) => ({ ...prev, reviews }));
  };

  const updateReview = (id: string, patch: Partial<ReviewItem>) => {
    setProject((prev) => ({
      ...prev,
      reviews: prev.reviews.map((r) => (r.id === id ? { ...r, ...patch } : r)),
    }));
  };

  const updateDisplay = (patch: Partial<StudioDisplaySettings>) => {
    setProject((prev) => ({
      ...prev,
      display: { ...prev.display, ...patch },
    }));
  };

  const handleSaveProject = () => {
    const nextPresets = presets.some((p) => p.id === project.id)
      ? presets.map((p) => (p.id === project.id ? project : p))
      : [project, ...presets];
    setPresets(nextPresets);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(nextPresets));
      showToast("Project tersimpan di browser!");
    } catch {
      showToast("Gagal menyimpan ke localStorage (ukuran gambar terlalu besar).");
    }
  };

  const handleSelectPreset = (id: string) => {
    const found = presets.find((p) => p.id === id);
    if (found) {
      setProject(found);
      showToast(`Memuat template: ${found.name}`);
    }
  };

  const handleResetPresets = () => {
    setPresets(DEFAULT_PRESETS);
    setProject(DEFAULT_PRESETS[0]);
    localStorage.removeItem(STORAGE_KEY);
    showToast("Preset dikembalikan ke pengaturan awal.");
  };

  const handleLoadQuickSample = () => {
    const alt =
      project.id === DEFAULT_PRESETS[0].id
        ? DEFAULT_PRESETS[1]
        : DEFAULT_PRESETS[0];
    setProject({
      ...alt,
      display: { ...project.display },
    });
    showToast(`Contoh "${alt.name}" dimuat ke preview!`);
  };

  const getScaleForQuality = (quality: "HD" | "FHD" | "UHD") => {
    if (quality === "UHD") return 3;
    if (quality === "FHD") return 1.5;
    return 1;
  };

  const getVideoFrameBaseSize = () => {
    return project.display.viewport === "desktop"
      ? { width: 1280, height: 720 }
      : { width: 720, height: 1280 };
  };

  const getVideoFrameCanvasSize = (quality: "HD" | "FHD" | "UHD") => {
    const base = getVideoFrameBaseSize();

    // Landscape (desktop) minimal FHD 1920x1080
    if (project.display.viewport === "desktop") {
      const scale = quality === "UHD" ? 3 : 1.5;
      return { width: base.width * scale, height: base.height * scale };
    }

    const scale = getScaleForQuality(quality);
    return { width: base.width * scale, height: base.height * scale };
  };

  const getExportBackgroundColor = () => {
    if (project.display.background === "chroma-green") return "#00b140";
    if (project.display.background === "dark-studio") return "#020617";
    return "#ffffff";
  };

  const handleDownloadPng = async () => {
    setIsExportingPng(true);

    // Tunggu 1 frame supaya DOM stabil.
    await new Promise<void>((resolve) =>
      window.requestAnimationFrame(() => resolve())
    );

    try {
      if (exportMode === "video-frame") {
        if (!exportPngRef.current) return;

        const node = exportPngRef.current;
        const base = getVideoFrameBaseSize();
        const canvasSize = getVideoFrameCanvasSize(exportQuality);

        const dataUrl = await toPng(node, {
          pixelRatio: 1,
          cacheBust: true,
          backgroundColor: getExportBackgroundColor(),
          width: base.width,
          height: base.height,
          canvasWidth: canvasSize.width,
          canvasHeight: canvasSize.height,
        });

        const link = document.createElement("a");
        link.download = `reviewmock-${project.display.template}-${exportQuality}-${Date.now()}.png`;
        link.href = dataUrl;
        link.click();
        showToast(
          `PNG ${exportQuality} berhasil di-download! (${canvasSize.width}×${canvasSize.height})`
        );
        return;
      }

      // match-preview (WYSIWYG): export persis seperti yang terlihat di preview (termasuk zoom)
      if (!exportRef.current) return;
      const node = exportRef.current;

      const rect = node.getBoundingClientRect();
      const baseWidth = Math.max(1, Math.ceil(rect.width));
      const baseHeight = Math.max(1, Math.ceil(rect.height));

      const qualityScale = getScaleForQuality(exportQuality);
      const canvasSize = {
        width: Math.max(1, Math.round(baseWidth * qualityScale)),
        height: Math.max(1, Math.round(baseHeight * qualityScale)),
      };

      const dataUrl = await toPng(node, {
        pixelRatio: 1,
        cacheBust: true,
        backgroundColor: getExportBackgroundColor(),
        width: baseWidth,
        height: baseHeight,
        canvasWidth: canvasSize.width,
        canvasHeight: canvasSize.height,
      });

      const link = document.createElement("a");
      link.download = `reviewmock-${project.display.template}-${exportQuality}-${Date.now()}.png`;
      link.href = dataUrl;
      link.click();
      showToast(
        `PNG ${exportQuality} berhasil di-download! (${canvasSize.width}×${canvasSize.height})`
      );
    } catch {
      showToast(
        "Gagal export PNG. Jika memakai URL gambar eksternal, coba upload gambar langsung."
      );
    } finally {
      setIsExportingPng(false);
    }
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(project, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${project.id || "reviewmock-project"}.json`;
    link.click();
    URL.revokeObjectURL(url);
    showToast("File project JSON diunduh.");
  };

  const handleImportJson = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as StudioProject;
        if (parsed && parsed.product && Array.isArray(parsed.reviews)) {
          setProject(parsed);
          showToast("Project JSON berhasil dimuat!");
        } else {
          showToast("Format JSON tidak valid.");
        }
      } catch {
        showToast("Gagal membaca file JSON.");
      }
    };
    reader.readAsText(file);
    e.target.value = "";
  };

  if (isRecordingMode) {
    return (
      <div
        className={`relative h-screen w-screen overflow-hidden flex items-center justify-center ${
          project.display.background === "chroma-green"
            ? "bg-[#00b140]"
            : project.display.background === "dark-studio"
              ? "bg-slate-950"
              : "bg-white"
        }`}
      >
        <button
          type="button"
          onClick={() => setIsRecordingMode(false)}
          className="fixed bottom-4 right-4 z-50 flex items-center gap-2 rounded-full bg-slate-900/85 px-4 py-2 text-xs font-semibold text-white shadow-xl backdrop-blur-md transition hover:bg-slate-800"
        >
          <Minimize2 className="h-3.5 w-3.5 text-amber-400" />
          Keluar Mode Rekam (Esc)
        </button>

        <div
          style={{
            width: 1280 * recordingScale,
            height: 720 * recordingScale,
          }}
        >
          <div
            style={{
              width: 1280,
              height: 720,
              transform: `scale(${recordingScale})`,
              transformOrigin: "top left",
            }}
          >
            <MarketplacePreview
              product={project.product}
              reviews={project.reviews}
              display={{ ...project.display, zoom: 100 }}
              onUpdateProduct={updateProduct}
              onUpdateReview={updateReview}
              exportRef={exportRef}
              isRecordingMode
              recordingLayout="aspect-16-9"
            />
          </div>
        </div>
      </div>
    );
  }

  const exportDimsByQuality =
    exportMode === "video-frame"
      ? {
          HD: getVideoFrameCanvasSize("HD"),
          FHD: getVideoFrameCanvasSize("FHD"),
          UHD: getVideoFrameCanvasSize("UHD"),
        }
      : {
          // match-preview: ukuran mengikuti preview, jadi label cukup quality saja
          HD: { width: 0, height: 0 },
          FHD: { width: 0, height: 0 },
          UHD: { width: 0, height: 0 },
        };

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-slate-950 text-slate-100">
      {/* Top Studio Toolbar */}
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 bg-slate-900 px-4 py-2.5">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setSidebarOpen((s) => !s)}
            className="rounded-lg border border-slate-700 bg-slate-800 p-2 text-slate-300 hover:bg-slate-700 hover:text-white"
            title={sidebarOpen ? "Tutup panel editor" : "Buka panel editor"}
          >
            {sidebarOpen ? (
              <PanelLeftClose className="h-4 w-4" />
            ) : (
              <PanelLeftOpen className="h-4 w-4" />
            )}
          </button>

          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-500 text-slate-950 shadow-sm">
              <Sparkles className="h-4 w-4 stroke-[2.5]" />
            </div>
            <div>
              <h1 className="text-sm font-bold tracking-tight text-white">
                ReviewMock Studio
              </h1>
              <p className="text-[11px] text-slate-400">
                Template Halaman Produk & AI Comment Generator
              </p>
            </div>
          </div>
        </div>

        {/* Center Preset Selector */}
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1.5">
            <FolderOpen className="h-3.5 w-3.5 text-amber-400" />
            <select
              value={project.id}
              onChange={(e) => handleSelectPreset(e.target.value)}
              className="bg-transparent text-xs font-medium text-white outline-none"
            >
              {presets.map((p) => (
                <option key={p.id} value={p.id} className="bg-slate-900">
                  {p.name}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={handleSaveProject}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-700"
            title="Simpan perubahan ke browser"
          >
            <Save className="h-3.5 w-3.5 text-emerald-400" />
            <span className="hidden sm:inline">Simpan</span>
          </button>

          <button
            type="button"
            onClick={handleExportJson}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-700"
            title="Export JSON Project"
          >
            <FileJson className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={() => jsonInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-700"
            title="Import JSON Project"
          >
            <Upload className="h-3.5 w-3.5" />
          </button>
          <input
            ref={jsonInputRef}
            type="file"
            accept="application/json"
            className="hidden"
            onChange={handleImportJson}
          />

          <button
            type="button"
            onClick={handleResetPresets}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1.5 text-xs font-medium text-slate-400 hover:bg-slate-700 hover:text-white"
            title="Reset semua preset ke default"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* Right Primary Actions */}
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-2">
            <span className="text-[11px] font-semibold text-slate-300">Export</span>

            <select
              value={exportMode}
              onChange={(e) =>
                setExportMode(e.target.value as "match-preview" | "video-frame")
              }
              disabled={isExportingPng}
              className="bg-transparent text-xs font-semibold text-slate-300 outline-none disabled:opacity-60"
              title="Match Preview = sama seperti yang terlihat. Video Frame = standar 16:9 / 9:16"
            >
              <option value="match-preview" className="bg-slate-900">
                Preview
              </option>
              <option value="video-frame" className="bg-slate-900">
                Frame
              </option>
            </select>

            <select
              value={exportQuality}
              onChange={(e) => setExportQuality(e.target.value as "HD" | "FHD" | "UHD")}
              disabled={isExportingPng}
              className="bg-transparent text-xs font-semibold text-white outline-none disabled:opacity-60"
              title={
                exportMode === "video-frame"
                  ? "Landscape minimal 1920×1080"
                  : "Ukuran mengikuti preview (quality = ketajaman)"
              }
            >
              <option value="HD" className="bg-slate-900">
                {exportMode === "video-frame"
                  ? `HD (${exportDimsByQuality.HD.width}×${exportDimsByQuality.HD.height})`
                  : "HD"}
              </option>
              <option value="FHD" className="bg-slate-900">
                {exportMode === "video-frame"
                  ? `FHD (${exportDimsByQuality.FHD.width}×${exportDimsByQuality.FHD.height})`
                  : "FHD"}
              </option>
              <option value="UHD" className="bg-slate-900">
                {exportMode === "video-frame"
                  ? `UHD (${exportDimsByQuality.UHD.width}×${exportDimsByQuality.UHD.height})`
                  : "UHD"}
              </option>
            </select>
          </div>

          <button
            type="button"
            onClick={handleDownloadPng}
            disabled={isExportingPng}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-xs font-semibold text-white transition hover:bg-slate-700 disabled:opacity-50"
          >
            <Download className="h-3.5 w-3.5 text-amber-400" />
            {isExportingPng ? "Exporting..." : "Download PNG"}
          </button>

          <button
            type="button"
            onClick={() => setIsRecordingMode(true)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-3.5 py-2 text-xs font-bold text-slate-950 shadow-lg shadow-amber-500/15 transition hover:bg-amber-400"
          >
            <Maximize2 className="h-3.5 w-3.5" />
            Mode Rekam Layar
          </button>
        </div>
      </header>

      {/* Main Split Workspace */}
      <div className="flex flex-1 overflow-hidden">
        {sidebarOpen && (
          <EditorSidebar
            activeTab={activeTab}
            onTabChange={setActiveTab}
            product={project.product}
            reviews={project.reviews}
            display={project.display}
            serverKeys={serverKeys}
            onUpdateProduct={updateProduct}
            onSetReviews={setReviews}
            onUpdateReview={updateReview}
            onUpdateDisplay={updateDisplay}
            onLoadQuickSample={handleLoadQuickSample}
          />
        )}

        {/* Right Preview Stage */}
        <main className="studio-stage-grid relative flex-1 overflow-auto p-6">
          {/* Quick Inline Hint Pill */}
          <div className="mx-auto mb-4 flex max-w-max flex-wrap items-center gap-3 rounded-full border border-slate-300/90 bg-white/90 px-4 py-1.5 text-[11px] text-slate-600 shadow-sm backdrop-blur-xs">
            <span>
              Tip: Klik teks di halaman preview untuk edit langsung tanpa
              Inspect Element
            </span>
            <span className="text-slate-300">|</span>
            <span className="font-semibold text-slate-800">
              Template:{" "}
              {project.display.template === "amazon-product-page"
                ? "Halaman Produk"
                : project.display.template === "amazon-reviews-focus"
                  ? "Fokus Review"
                  : project.display.template === "amazon-single-review"
                    ? "Amazon Customer Review"
                    : "Overlay Video"}
            </span>
          </div>

          <div className="flex justify-center pb-16">
            <div className="shadow-2xl shadow-black/30">
              <MarketplacePreview
                product={project.product}
                reviews={project.reviews}
                display={project.display}
                onUpdateProduct={updateProduct}
                onUpdateReview={updateReview}
                exportRef={exportRef}
              />
            </div>
          </div>
        </main>
      </div>

      {/* Hidden Video-Frame Export Stage */}
      <div
        aria-hidden
        className="fixed left-[-10000px] top-0 opacity-0 pointer-events-none"
      >
        <MarketplacePreview
          product={project.product}
          reviews={project.reviews}
          display={{ ...project.display, zoom: 100 }}
          onUpdateProduct={updateProduct}
          onUpdateReview={updateReview}
          exportRef={exportPngRef}
          isExportingMode
          exportSize={getVideoFrameBaseSize()}
        />
      </div>

      {/* Toast Notification */}
      {toast && (
        <div className="fixed bottom-5 left-1/2 z-50 -translate-x-1/2 rounded-full border border-slate-700 bg-slate-900 px-4 py-2 text-xs font-medium text-white shadow-2xl">
          {toast}
        </div>
      )}
    </div>
  );
}
