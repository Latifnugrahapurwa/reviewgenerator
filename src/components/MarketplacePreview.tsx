"use client";

import React from "react";
import {
  CheckCircle2,
  MapPin,
  Search,
  ShoppingCart,
  ShieldCheck,
  ThumbsUp,
  UserRound,
} from "lucide-react";
import { ProductData, ReviewItem, StudioDisplaySettings } from "@/types/studio";
import { StarRating } from "./StarRating";
import { InlineEditableText } from "./InlineEditableText";

interface MarketplacePreviewProps {
  product: ProductData;
  reviews: ReviewItem[];
  display: StudioDisplaySettings;
  onUpdateProduct: (patch: Partial<ProductData>) => void;
  onUpdateReview: (id: string, patch: Partial<ReviewItem>) => void;
  exportRef: React.RefObject<HTMLDivElement | null>;
  isRecordingMode?: boolean;
  recordingLayout?: "fullscreen" | "aspect-16-9";
  isExportingMode?: boolean;
  exportSize?: { width: number; height: number };
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "C";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function calculateRatingStats(reviews: ReviewItem[], product: ProductData) {
  const defaultBreakdown = { 5: 78, 4: 14, 3: 5, 2: 2, 1: 1 };
  const total = reviews.length;
  const counts: Record<number, number> = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
  let sum = 0;

  for (const r of reviews) {
    const rounded = Math.min(5, Math.max(1, Math.round(r.rating)));
    counts[rounded] = (counts[rounded] || 0) + 1;
    sum += rounded;
  }

  const avg =
    product.autoCalculateRating && total > 0
      ? Number((sum / total).toFixed(1))
      : product.manualRating;

  const displayCount =
    product.autoCalculateRating && total > 0
      ? total
      : product.manualReviewCount;

  const manualBreakdown = product.manualRatingBreakdown ?? defaultBreakdown;
  const manualBreakdownTotal = Object.values(manualBreakdown).reduce(
    (sum, value) => sum + Math.max(0, value),
    0
  );
  const breakdown = [5, 4, 3, 2, 1].map((star) => {
    const pct =
      product.autoCalculateRating && total > 0
        ? Math.round((counts[star] / total) * 100)
        : manualBreakdownTotal > 0
          ? Math.round(
              (Math.max(0, manualBreakdown[star as 1 | 2 | 3 | 4 | 5]) /
                manualBreakdownTotal) *
                100
            )
          : defaultBreakdown[star as 1 | 2 | 3 | 4 | 5];
    return { star, pct };
  });

  return { avg, displayCount, breakdown };
}

export function MarketplacePreview({
  product,
  reviews,
  display,
  onUpdateProduct,
  onUpdateReview,
  exportRef,
  isRecordingMode = false,
  recordingLayout = "fullscreen",
  isExportingMode = false,
  exportSize,
}: MarketplacePreviewProps) {
  const { avg, displayCount, breakdown } = calculateRatingStats(reviews, product);
  const inlineEnabled = display.inlineEditEnabled && !isRecordingMode;

  const viewportWidthClass =
    display.viewport === "mobile"
      ? "w-[390px]"
      : display.viewport === "shorts"
        ? "w-[410px] min-h-[728px]"
        : isRecordingMode && recordingLayout === "fullscreen"
          ? "w-screen"
          : "w-[1120px]";


  const isCompact = display.viewport !== "desktop";
  const isOverlayTemplate = display.template === "video-overlay-cards";
  const isSingleReviewTemplate = display.template === "amazon-single-review";

  const surfaceClass =
    display.background === "chroma-green"
      ? "bg-[#00b140]"
      : display.background === "dark-studio"
        ? "bg-slate-950 text-slate-100"
        : "bg-white text-[#0f1111]";

  const renderRatingBreakdown = () => (
    <div className="space-y-3">
      <h2 className="text-[21px] font-bold leading-tight text-[#0f1111]">
        Customer reviews
      </h2>
      <div className="flex items-center gap-2">
        <StarRating rating={avg} size={20} accentColor="#de7921" />
        <span className="text-[17px] font-semibold text-[#0f1111]">
          {avg.toFixed(1)} out of 5
        </span>
      </div>
      <p className="text-[13px] text-[#565959]">
        {displayCount.toLocaleString()} global ratings
      </p>

      <div className="space-y-2 pt-1">
        {breakdown.map(({ star, pct }) => (
          <div key={star} className="flex items-center gap-2.5 text-[13px]">
            <span className="w-11 shrink-0 text-[#007185] hover:underline">
              {star} star
            </span>
            <div className="h-[18px] flex-1 overflow-hidden rounded-[4px] border border-[#d5d9d9] bg-[#f0f2f2]">
              <div
                className="h-full bg-[#ffa41c] transition-all duration-300"
                style={{ width: `${pct}%` }}
              />
            </div>
            <span className="w-9 shrink-0 text-right text-[#007185]">{pct}%</span>
          </div>
        ))}
      </div>
    </div>
  );

  const renderReviewCard = (review: ReviewItem, overlayCard = false) => {
    const isDarkCard = overlayCard && display.background === "dark-studio";
    return (
      <article
        key={review.id}
        className={
          overlayCard
            ? `rounded-2xl border p-5 shadow-xl transition-all ${
                isDarkCard
                  ? "border-slate-700 bg-slate-900/95 text-slate-100"
                  : "border-slate-200 bg-white text-[#0f1111]"
              }`
            : "border-b border-[#e7e7e7] pb-5 last:border-b-0"
        }
      >
        {/* Reviewer Identity */}
        <div className="flex items-center gap-2.5">
          <div
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white shadow-sm"
            style={{ backgroundColor: review.avatarColor }}
          >
            {getInitials(review.authorName)}
          </div>
          <InlineEditableText
            value={review.authorName}
            onChange={(val) => onUpdateReview(review.id, { authorName: val })}
            enabled={inlineEnabled}
            className={`text-[13px] font-medium ${
              isDarkCard ? "text-slate-100" : "text-[#0f1111]"
            }`}
          />
        </div>

        {/* Stars + Headline */}
        <div className="mt-1.5 flex flex-wrap items-center gap-2">
          <StarRating rating={review.rating} size={15} accentColor="#de7921" />
          <InlineEditableText
            value={review.title}
            onChange={(val) => onUpdateReview(review.id, { title: val })}
            enabled={inlineEnabled}
            className={`text-[14px] font-bold leading-snug ${
              isDarkCard ? "text-white" : "text-[#0f1111]"
            }`}
          />
        </div>

        {/* Date + Country */}
        <div
          className={`mt-0.5 flex flex-wrap items-center gap-1 text-[12px] ${
            isDarkCard ? "text-slate-400" : "text-[#565959]"
          }`}
        >
          <span>Reviewed in</span>
          <InlineEditableText
            value={review.country}
            onChange={(val) => onUpdateReview(review.id, { country: val })}
            enabled={inlineEnabled}
          />
          <span>on</span>
          <InlineEditableText
            value={review.dateText}
            onChange={(val) => onUpdateReview(review.id, { dateText: val })}
            enabled={inlineEnabled}
          />
        </div>

        {/* Variant + Verified */}
        <div className="mt-1 flex flex-wrap items-center gap-2 text-[12px]">
          {review.variant && (
            <>
              <InlineEditableText
                value={review.variant}
                onChange={(val) => onUpdateReview(review.id, { variant: val })}
                enabled={inlineEnabled}
                className={isDarkCard ? "text-slate-300" : "text-[#565959]"}
              />
              {review.verifiedPurchase && (
                <span className="text-slate-300">|</span>
              )}
            </>
          )}
          {review.verifiedPurchase && (
            <span className="font-bold text-[#c45500]">Verified Purchase</span>
          )}
        </div>

        {/* Review Body */}
        <div className="mt-2">
          <InlineEditableText
            value={review.body}
            onChange={(val) => onUpdateReview(review.id, { body: val })}
            enabled={inlineEnabled}
            multiline
            as="p"
            className={`text-[14px] leading-[1.45] whitespace-pre-line ${
              isDarkCard ? "text-slate-200" : "text-[#0f1111]"
            }`}
          />
        </div>

        {/* Optional Review Image */}
        {review.imageUrl && (
          <div className="mt-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={review.imageUrl}
              alt="Customer review attachment"
              className="h-28 w-28 rounded-lg border border-slate-200 object-cover"
            />
          </div>
        )}

        {/* Helpful Count + Actions */}
        {display.showHelpfulButtons && (
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <span
              className={`text-[12px] ${
                isDarkCard ? "text-slate-400" : "text-[#565959]"
              }`}
            >
              {review.helpfulCount} people found this helpful
            </span>
            <div className="flex items-center gap-2">
              <span
                className={`inline-flex items-center gap-1 rounded-lg border px-3 py-1 text-[12px] font-medium shadow-2xs ${
                  isDarkCard
                    ? "border-slate-600 bg-slate-800 text-slate-200"
                    : "border-[#d5d9d9] bg-white text-[#0f1111]"
                }`}
              >
                <ThumbsUp className="h-3 w-3" />
                Helpful
              </span>
              <span
                className={`text-[12px] ${
                  isDarkCard ? "text-slate-400" : "text-[#565959]"
                }`}
              >
                Report
              </span>
            </div>
          </div>
        )}
      </article>
    );
  };

  return (
    <div
      ref={exportRef}
      style={{
        transform:
          isExportingMode || isRecordingMode
            ? "none"
            : `scale(${display.zoom / 100})`,
        transformOrigin: isRecordingMode ? "top left" : "top center",
      }}
      className={`transition-transform duration-150 ${
        isRecordingMode ? "w-full" : ""
      }`}
    >
      <div
        style={
          isExportingMode && exportSize
            ? {
                width: exportSize.width,
                height: exportSize.height,
              }
            : undefined
        }
        className={`${
          isExportingMode && exportSize
            ? ""
            : isRecordingMode && recordingLayout === "aspect-16-9"
              ? "w-[1280px] h-[720px]"
              : viewportWidthClass
        } ${isOverlayTemplate ? surfaceClass : "bg-white text-[#0f1111]"} transition-all overflow-hidden rounded-none border-0 shadow-none`}
      >
        {/* Video Overlay Cards Template */}
        {isOverlayTemplate ? (
          <div className="flex flex-col gap-4 p-6">
            <div className="flex items-center justify-between rounded-xl bg-black/10 px-4 py-2.5 backdrop-blur-xs">
              <div className="flex items-center gap-2">
                <StarRating rating={avg} size={16} accentColor="#ffa41c" />
                <span
                  className={`text-sm font-bold ${
                    display.background === "chroma-green" ||
                    display.background === "dark-studio"
                      ? "text-white drop-shadow-xs"
                      : "text-slate-900"
                  }`}
                >
                  {avg.toFixed(1)} • {displayCount.toLocaleString()} reviews
                </span>
              </div>
              <span
                className={`max-w-[220px] truncate text-xs font-medium ${
                  display.background === "chroma-green" ||
                  display.background === "dark-studio"
                    ? "text-white/90"
                    : "text-slate-600"
                }`}
              >
                {product.title}
              </span>
            </div>

            <div className="flex flex-col gap-4">
              {reviews.map((rev) => renderReviewCard(rev, true))}
            </div>
          </div>
        ) : isSingleReviewTemplate ? (
          <div className={isExportingMode ? "flex min-h-full flex-col" : ""}>
            {display.showNavbar && (
              <header className="text-white">
                <div className="flex flex-wrap items-center gap-3 bg-[#00645a] px-4 py-2.5">
                  <div className="flex items-center gap-2 pr-2">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src="/brand/amazon.png"
                      alt="Amazon"
                      className="h-6 w-auto object-contain"
                    />
                  </div>

                  {!isCompact && (
                    <div className="flex items-center gap-1 text-xs text-white/90">
                      <MapPin className="h-4 w-4" />
                      <div className="leading-tight">
                        <div className="text-[10px] text-white/70">Deliver to</div>
                        <div className="font-bold">New York 10001</div>
                      </div>
                    </div>
                  )}

                  <div className="flex min-w-[180px] flex-1 items-center overflow-hidden rounded-md bg-white">
                    <span className="border-r border-slate-300 px-2 py-2 text-xs text-slate-700">
                      All
                    </span>
                    <div className="flex-1 px-3 py-1.5 text-sm text-slate-900">
                      <InlineEditableText
                        value={product.searchQuery}
                        onChange={(val) => onUpdateProduct({ searchQuery: val })}
                        enabled={inlineEnabled}
                        className="block w-full truncate text-sm text-slate-900"
                      />
                    </div>
                    <div className="flex h-9 w-11 items-center justify-center bg-[#c41774] text-white">
                      <Search className="h-4 w-4 stroke-[2.5]" />
                    </div>
                  </div>

                  <div className="text-[11px] leading-tight">
                    <span className="text-white/80">Hello,</span>{" "}
                    <InlineEditableText
                      value={product.accountName || "Latif"}
                      onChange={(val) => onUpdateProduct({ accountName: val })}
                      enabled={inlineEnabled}
                      className="font-bold text-white"
                    />
                    {!isCompact && (
                      <div className="font-bold">Account &amp; Lists</div>
                    )}
                  </div>
                  {!isCompact && (
                    <div className="text-[11px] leading-tight">
                      Returns
                      <div className="font-bold">&amp; Orders</div>
                    </div>
                  )}
                  <div className="flex items-center gap-1">
                    <ShoppingCart className="h-6 w-6" />
                    {!isCompact && <span className="text-xs font-bold">Cart</span>}
                  </div>
                </div>

                <nav className="flex items-center gap-4 overflow-hidden bg-[#08766a] px-4 py-2 text-xs font-medium">
                  <span className="shrink-0">☰ All</span>
                  <span className="shrink-0 rounded-full bg-white px-3 py-1">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src="/brand/alexa.png"
                      alt="Alexa"
                      className="h-4 w-auto object-contain"
                    />
                  </span>
                  <span className="shrink-0 rounded-full bg-white px-3 py-1 text-slate-900">
                    Join Prime
                  </span>
                  <span className="hidden shrink-0 sm:inline">Holiday Deals</span>
                  <span className="hidden shrink-0 md:inline">Best Sellers</span>
                  <span className="hidden shrink-0 lg:inline">Customer Service</span>
                </nav>
              </header>
            )}

            <main
              className={`grid gap-8 ${isExportingMode ? "flex-1" : ""} ${
                isCompact
                  ? "grid-cols-1 p-4"
                  : "grid-cols-[minmax(0,1fr)_320px] px-5 py-4"
              }`}
            >
              <section className="min-w-0">
                <h1 className="mb-3 text-[26px] font-normal leading-tight text-[#0f1111]">
                  Customer Review
                </h1>
                {reviews[0] ? (
                  <article className="text-[14px] leading-relaxed text-[#0f1111]">
                    <div className="mb-2 flex items-center gap-3">
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#c9d0d2] text-white">
                        <UserRound className="h-5 w-5" />
                      </div>
                      <InlineEditableText
                        value={reviews[0].authorName}
                        onChange={(val) =>
                          onUpdateReview(reviews[0].id, { authorName: val })
                        }
                        enabled={inlineEnabled}
                        className="text-[13px]"
                      />
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <StarRating
                        rating={reviews[0].rating}
                        size={17}
                        accentColor="#ff6500"
                      />
                      <InlineEditableText
                        value={reviews[0].title}
                        onChange={(val) =>
                          onUpdateReview(reviews[0].id, { title: val })
                        }
                        enabled={inlineEnabled}
                        className="text-[14px] font-bold"
                      />
                    </div>

                    <div className="mt-0.5 text-[13px] text-[#565959]">
                      Reviewed in{" "}
                      <InlineEditableText
                        value={reviews[0].country}
                        onChange={(val) =>
                          onUpdateReview(reviews[0].id, { country: val })
                        }
                        enabled={inlineEnabled}
                      />{" "}
                      on{" "}
                      <InlineEditableText
                        value={reviews[0].dateText}
                        onChange={(val) =>
                          onUpdateReview(reviews[0].id, { dateText: val })
                        }
                        enabled={inlineEnabled}
                      />
                    </div>

                    <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[12px]">
                      {reviews[0].variant && (
                        <InlineEditableText
                          value={reviews[0].variant}
                          onChange={(val) =>
                            onUpdateReview(reviews[0].id, { variant: val })
                          }
                          enabled={inlineEnabled}
                          className="text-[#565959]"
                        />
                      )}
                      {reviews[0].verifiedPurchase && (
                        <>
                          <span className="text-[#a7a7a7]">|</span>
                          <span className="font-bold text-[#c45500]">
                            Verified Purchase
                          </span>
                        </>
                      )}
                    </div>

                    <InlineEditableText
                      value={reviews[0].body}
                      onChange={(val) =>
                        onUpdateReview(reviews[0].id, { body: val })
                      }
                      enabled={inlineEnabled}
                      multiline
                      as="p"
                      className="mt-1 whitespace-pre-line text-[14px] leading-[1.55]"
                    />

                    {display.showHelpfulButtons && (
                      <div className="mt-4 flex flex-wrap items-center gap-3 text-[13px]">
                        <span className="text-[#565959]">
                          {reviews[0].helpfulCount === 1
                            ? "One person found this helpful"
                            : `${reviews[0].helpfulCount} people found this helpful`}
                        </span>
                        <button
                          type="button"
                          className="rounded-full border border-[#aab7b8] px-6 py-1.5 text-[#0f1111] shadow-sm"
                        >
                          Helpful
                        </button>
                        <span className="text-[#565959]">Report</span>
                      </div>
                    )}
                  </article>
                ) : (
                  <div className="rounded-lg border border-dashed border-slate-300 p-6 text-sm text-slate-500">
                    Belum ada komentar. Tambahkan review dari tab Komentar atau
                    gunakan AI Prompt.
                  </div>
                )}
              </section>

              <aside className="border-t border-[#e7e7e7] pt-4 sm:border-t-0 sm:pt-0">
                <h2 className="mb-2 text-[18px] font-bold text-[#0f1111]">
                  Product Details
                </h2>
                <div className="flex items-center gap-3">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={product.imageUrl}
                    alt={product.title}
                    className="h-12 w-12 shrink-0 object-contain"
                  />
                  <div className="min-w-0 text-[13px]">
                    <InlineEditableText
                      value={product.title}
                      onChange={(val) => onUpdateProduct({ title: val })}
                      enabled={inlineEnabled}
                      className="block truncate text-[#007185]"
                    />
                    <div className="text-[#565959]">by {product.brandLabel}</div>
                  </div>
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <StarRating rating={avg} size={17} accentColor="#ff6500" />
                  <InlineEditableText
                    value={`${avg.toFixed(1)} out of 5`}
                    onChange={(val) => {
                      const numeric = Number(String(val).split(" ")[0]);
                      if (!Number.isFinite(numeric)) return;
                      const next = Math.min(5, Math.max(1, numeric));
                      onUpdateProduct({
                        autoCalculateRating: false,
                        manualRating: next,
                      });
                    }}
                    enabled={inlineEnabled}
                    className="text-[16px] text-[#0f1111]"
                  />
                </div>
                <InlineEditableText
                  value={`${displayCount.toLocaleString()} global ratings`}
                  onChange={(val) => {
                    const cleaned = String(val).replace(/[^0-9]/g, "");
                    const numeric = Number.parseInt(cleaned, 10);
                    if (!Number.isFinite(numeric) || numeric <= 0) return;
                    onUpdateProduct({
                      autoCalculateRating: false,
                      manualReviewCount: numeric,
                    });
                  }}
                  enabled={inlineEnabled}
                  className="mt-1 text-[13px] text-[#565959]"
                />

                {display.showRatingBreakdown && (
                  <div className="mt-4 space-y-2.5">
                    {breakdown.map(({ star, pct }) => (
                      <div
                        key={star}
                        className="flex items-center gap-2 text-[13px]"
                      >
                        <span className="w-9 shrink-0 text-[#007185]">
                          {star} star
                        </span>
                        <div className="h-5 flex-1 overflow-hidden rounded-[4px] border border-[#aab7b8] bg-white">
                          <div
                            className="h-full bg-[#ff6500]"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <span className="w-8 shrink-0 text-right text-[#007185]">
                          {pct}%
                        </span>
                      </div>
                    ))}
                  </div>
                )}

                <div className="mt-5 rounded-lg border border-[#d5d9d9] p-3">
                  <button
                    type="button"
                    className="w-full rounded-full bg-[#ffd814] px-3 py-2 text-[13px] font-medium text-[#0f1111] shadow-sm hover:bg-[#f7ca00]"
                  >
                    See All Buying Options
                  </button>
                </div>
              </aside>
            </main>

            <footer
              className={`${isExportingMode ? "mt-auto" : "mt-1"} text-center text-[12px] text-[#0f1111]`}
            >
              <div className="bg-[#e7b181] py-3">Back to top</div>
              <div className="bg-[#f0c087] px-4 py-5">
                <div className="flex flex-wrap justify-center gap-x-7 gap-y-2">
                  <span>Customer Service</span>
                  <span>About</span>
                  <span>Conditions of Use</span>
                  <span>Privacy Notice</span>
                  <span>Consumer Health Data Privacy</span>
                  <span>Your Ads Privacy Choices</span>
                </div>
                <p className="mt-4">© 1996-2026, Marketplace, Inc. or its affiliates</p>
              </div>
            </footer>
          </div>
        ) : (
          <>
            {/* Top Marketplace Navbar (only on full product page when toggled on) */}
            {display.template === "amazon-product-page" && display.showNavbar && (
              <header className="w-full">
                <div className="flex flex-wrap items-center gap-3 bg-[#131921] px-4 py-2.5 text-white">
                  {/* Brand Logo */}
                  <div className="flex items-center gap-2 pr-2">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src="/brand/amazon.png"
                      alt={product.storeBrand || "Amazon"}
                      className="h-7 w-auto object-contain"
                    />
                  </div>

                  {/* Location */}
                  {!isCompact && (
                    <div className="hidden items-center gap-1 text-xs text-slate-200 sm:flex">
                      <MapPin className="h-4 w-4 text-slate-300" />
                      <div className="leading-tight">
                        <div className="text-[10px] text-slate-400">Deliver to</div>
                        <div className="font-bold">United States</div>
                      </div>
                    </div>
                  )}

                  {/* Search Input */}
                  <div className="flex min-w-[180px] flex-1 items-center overflow-hidden rounded-md bg-white">
                    <div className="flex-1 px-3 py-1.5 text-sm text-slate-900">
                      <InlineEditableText
                        value={product.searchQuery}
                        onChange={(val) => onUpdateProduct({ searchQuery: val })}
                        enabled={inlineEnabled}
                        className="block w-full truncate text-sm text-slate-900"
                      />
                    </div>
                    <div
                      className="flex h-9 w-11 items-center justify-center text-slate-900"
                      style={{ backgroundColor: display.accentColor }}
                    >
                      <Search className="h-4 w-4 stroke-[2.5]" />
                    </div>
                  </div>

                  {/* Cart */}
                  <div className="flex items-center gap-1.5 pl-1">
                    <div className="relative">
                      <ShoppingCart className="h-6 w-6" />
                      <span
                        className="absolute -top-1.5 -right-1.5 flex h-4 w-4 items-center justify-center rounded-full text-[10px] font-bold text-slate-900"
                        style={{ backgroundColor: display.accentColor }}
                      >
                        2
                      </span>
                    </div>
                    {!isCompact && (
                      <span className="text-xs font-bold">Cart</span>
                    )}
                  </div>
                </div>

                {/* Sub-nav strip */}
                <div className="flex items-center gap-4 overflow-hidden bg-[#232f3e] px-4 py-1.5 text-xs font-medium text-white">
                  <span className="font-bold">All</span>
                  <span>Today&apos;s Deals</span>
                  <span>Customer Service</span>
                  {!isCompact && (
                    <>
                      <span>Best Sellers</span>
                      <span>Gift Cards</span>
                    </>
                  )}
                </div>
              </header>
            )}

            {/* Main Marketplace Container */}
            <div className={isCompact ? "p-4" : "px-8 py-6"}>
              {/* Product Section (hidden in reviews-focus mode) */}
              {display.template === "amazon-product-page" && (
                <>
                  {/* Breadcrumb */}
                  <div className="mb-4 text-[12px] text-[#565959]">
                    <InlineEditableText
                      value={product.breadcrumb}
                      onChange={(val) => onUpdateProduct({ breadcrumb: val })}
                      enabled={inlineEnabled}
                    />
                  </div>

                  {/* Product Showcase Grid */}
                  <div
                    className={`grid gap-7 border-b border-[#e7e7e7] pb-8 ${
                      isCompact ? "grid-cols-1" : "grid-cols-12"
                    }`}
                  >
                    {/* Product Image Column */}
                    <div className={isCompact ? "" : "col-span-5"}>
                      <div className="flex aspect-square items-center justify-center overflow-hidden rounded-lg border border-slate-200 bg-white p-4">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={product.imageUrl}
                          alt={product.title}
                          className="max-h-full max-w-full object-contain"
                        />
                      </div>
                    </div>

                    {/* Product Info Column */}
                    <div className={isCompact ? "" : "col-span-7"}>
                      <InlineEditableText
                        value={product.brandLabel}
                        onChange={(val) => onUpdateProduct({ brandLabel: val })}
                        enabled={inlineEnabled}
                        className="text-[13px] font-medium text-[#007185] hover:underline"
                      />

                      <h1 className="mt-1 text-[22px] font-medium leading-[1.3] text-[#0f1111]">
                        <InlineEditableText
                          value={product.title}
                          onChange={(val) => onUpdateProduct({ title: val })}
                          enabled={inlineEnabled}
                          multiline
                        />
                      </h1>

                      {/* Rating Row */}
                      <div className="mt-2 flex flex-wrap items-center gap-2 border-b border-[#e7e7e7] pb-3 text-[14px]">
                        <span className="font-medium text-[#0f1111]">
                          {avg.toFixed(1)}
                        </span>
                        <StarRating rating={avg} size={16} accentColor="#de7921" />
                        <span className="text-[#007185]">
                          {displayCount.toLocaleString()} ratings
                        </span>
                      </div>

                      {/* Price Block */}
                      <div className="mt-3 space-y-1">
                        <div className="flex items-baseline gap-2.5">
                          {product.discountBadge && (
                            <InlineEditableText
                              value={product.discountBadge}
                              onChange={(val) =>
                                onUpdateProduct({ discountBadge: val })
                              }
                              enabled={inlineEnabled}
                              className="text-[22px] font-light text-[#cc0c39]"
                            />
                          )}
                          <InlineEditableText
                            value={product.price}
                            onChange={(val) => onUpdateProduct({ price: val })}
                            enabled={inlineEnabled}
                            className="text-[28px] font-medium leading-none text-[#0f1111]"
                          />
                        </div>

                        {product.originalPrice && (
                          <div className="text-[12px] text-[#565959]">
                            List Price:{" "}
                            <span className="line-through">
                              <InlineEditableText
                                value={product.originalPrice}
                                onChange={(val) =>
                                  onUpdateProduct({ originalPrice: val })
                                }
                                enabled={inlineEnabled}
                              />
                            </span>
                          </div>
                        )}

                        <div className="flex flex-wrap items-center gap-2 pt-1">
                          {product.primeBadgeText && (
                            <span className="inline-flex items-center gap-1 rounded bg-sky-50 px-2 py-0.5 text-xs font-bold text-sky-700">
                              <CheckCircle2 className="h-3.5 w-3.5 text-amber-500" />
                              {product.primeBadgeText} Delivery
                            </span>
                          )}
                          <span className="text-[14px] font-medium text-[#007600]">
                            <InlineEditableText
                              value={product.inStockText}
                              onChange={(val) =>
                                onUpdateProduct({ inStockText: val })
                              }
                              enabled={inlineEnabled}
                            />
                          </span>
                        </div>
                      </div>

                      {/* About this item */}
                      <div className="mt-4 border-t border-[#e7e7e7] pt-3">
                        <h3 className="text-[15px] font-bold text-[#0f1111]">
                          About this item
                        </h3>
                        <ul className="mt-2 list-disc space-y-1.5 pl-5 text-[14px] leading-[1.4] text-[#0f1111]">
                          {product.bullets.map((bullet, idx) => (
                            <li key={idx}>
                              <InlineEditableText
                                value={bullet}
                                onChange={(val) => {
                                  const next = [...product.bullets];
                                  next[idx] = val;
                                  onUpdateProduct({ bullets: next });
                                }}
                                enabled={inlineEnabled}
                                multiline
                              />
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  </div>
                </>
              )}

              {/* Customer Reviews Section */}
              <section
                className={`${
                  display.template === "amazon-product-page" ? "mt-8" : ""
                } grid gap-8 ${
                  isCompact || !display.showRatingBreakdown
                    ? "grid-cols-1"
                    : "grid-cols-12"
                }`}
              >
                {display.showRatingBreakdown && (
                  <div className={isCompact ? "" : "col-span-4"}>
                    {renderRatingBreakdown()}

                    <div className="mt-5 rounded-lg border border-[#d5d9d9] bg-[#f8fafc] p-3.5 text-[12px] text-[#565959]">
                      <div className="flex items-center gap-1.5 font-semibold text-[#0f1111]">
                        <ShieldCheck className="h-4 w-4 text-[#007185]" />
                        Customer satisfaction summary
                      </div>
                      <p className="mt-1">
                        Verified buyer feedback displayed for product overview
                        and creator showcase.
                      </p>
                    </div>
                  </div>
                )}

                <div
                  className={
                    isCompact || !display.showRatingBreakdown
                      ? ""
                      : "col-span-8"
                  }
                >
                  <div className="mb-5 flex flex-wrap items-center justify-between gap-2 border-b border-[#e7e7e7] pb-3">
                    <h3 className="text-[18px] font-bold text-[#0f1111]">
                      Top reviews from customers
                    </h3>
                    <span className="rounded-md border border-[#d5d9d9] bg-[#f0f2f2] px-2.5 py-1 text-[12px] font-medium text-[#0f1111]">
                      Top reviews ▾
                    </span>
                  </div>

                  {reviews.length === 0 ? (
                    <div className="rounded-lg border border-dashed border-slate-300 p-8 text-center text-sm text-slate-500">
                      Belum ada komentar. Gunakan tab <strong>AI Prompt</strong>{" "}
                      atau <strong>Komentar</strong> di panel kiri untuk
                      menambahkan review.
                    </div>
                  ) : (
                    <div className="space-y-5">
                      {reviews.map((rev) => renderReviewCard(rev, false))}
                    </div>
                  )}
                </div>
              </section>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
