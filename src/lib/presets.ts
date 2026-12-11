import { StudioProject } from "@/types/studio";

export const AVATAR_COLORS = [
  "#0f766e",
  "#1d4ed8",
  "#b45309",
  "#7c3aed",
  "#be123c",
  "#047857",
  "#4338ca",
  "#c2410c",
];

export function createSvgProductPlaceholder(title: string, accent = "#ff9900"): string {
  const safeLabel = title.slice(0, 28).replace(/[<>&"']/g, "");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="600" viewBox="0 0 600 600">
    <defs>
      <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#f8fafc"/>
        <stop offset="100%" stop-color="#e2e8f0"/>
      </linearGradient>
    </defs>
    <rect width="600" height="600" rx="32" fill="url(#bg)"/>
    <circle cx="300" cy="250" r="130" fill="#ffffff" stroke="#cbd5e1" stroke-width="4"/>
    <rect x="235" y="190" width="130" height="120" rx="24" fill="#0f172a"/>
    <circle cx="300" cy="250" r="34" fill="${accent}"/>
    <text x="300" y="455" font-family="Arial, sans-serif" font-size="24" font-weight="bold" fill="#334155" text-anchor="middle">${safeLabel || "Product Preview"}</text>
    <text x="300" y="492" font-family="Arial, sans-serif" font-size="16" fill="#64748b" text-anchor="middle">Upload atau tempel URL gambar produk</text>
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export const DEFAULT_PRESETS: StudioProject[] = [
  {
    id: "preset-earbuds",
    name: "Wireless Earbuds (Global Tech)",
    product: {
      accountName: "Latif",
      storeBrand: "GlobalShop",
      searchQuery: "wireless earbuds noise cancelling",
      breadcrumb: "Electronics › Headphones › Earbud Headphones",
      brandLabel: "Visit the SoundPulse Store",
      title:
        "SoundPulse Pro X1 Wireless Earbuds, 45H Playtime Bluetooth 5.4 Headphones with Deep Bass & ENC Call Noise Cancelling",
      price: "$29.99",
      originalPrice: "$59.99",
      discountBadge: "-50%",
      primeBadgeText: "Express",
      inStockText: "In Stock",
      imageUrl: createSvgProductPlaceholder("SoundPulse Pro X1"),
      bullets: [
        "45-Hour Total Playtime: Up to 8 hours on a single charge plus 37 extra hours with the pocket-sized USB-C charging case.",
        "Crisp Bass & Clear Vocals: Custom 13mm dynamic drivers tuned for punchy lows without muddy mids.",
        "Dual-Mic ENC Clarity: Filters background street and cafe noise during calls and voice memos.",
        "IPX5 Sweat & Splash Resistant: Built for workouts, commuting, and daily travel.",
      ],
      autoCalculateRating: true,
      manualRating: 4.8,
      manualReviewCount: 1248,
      manualRatingBreakdown: { 5: 78, 4: 14, 3: 5, 2: 2, 1: 1 },
    },
    reviews: [
      {
        id: "rev-1",
        authorName: "Marcus Holloway",
        avatarColor: AVATAR_COLORS[0],
        rating: 5,
        title: "Insane battery life for under $30 — lasted my entire 5-day trip",
        body: "I bought these specifically because I was tired of charging earbuds every other night. After a week of commuting and gym sessions, the case still has 40% battery left. Pairing is instant as soon as you flip the lid.",
        dateText: "November 18, 2026",
        country: "the United States",
        variant: "Color: Obsidian Black",
        verifiedPurchase: true,
        helpfulCount: 142,
      },
      {
        id: "rev-2",
        authorName: "Elena Rostova",
        avatarColor: AVATAR_COLORS[1],
        rating: 5,
        title: "Finally earbuds that don't fall out during runs",
        body: "They come with 3 ear tip sizes and the lightweight fit stays locked in even on 5K runs. Call quality in windy weather surprised me—my friend didn't even notice I was walking near traffic.",
        dateText: "November 9, 2026",
        country: "Canada",
        variant: "Color: Midnight Blue",
        verifiedPurchase: true,
        helpfulCount: 68,
      },
      {
        id: "rev-3",
        authorName: "Daniel K.",
        avatarColor: AVATAR_COLORS[2],
        rating: 4,
        title: "Great sound and bass, case is a bit glossy/slippery",
        body: "Audio punch is genuinely impressive at this price point. My only minor gripe is the glossy finish on the charging case collects fingerprints and feels slightly slick in dry hands, so be careful pulling it out of jeans.",
        dateText: "October 29, 2026",
        country: "the United States",
        variant: "Color: Obsidian Black",
        verifiedPurchase: true,
        helpfulCount: 39,
      },
    ],
    display: {
      template: "amazon-product-page",
      viewport: "desktop",
      background: "default",
      zoom: 100,
      showNavbar: true,
      showRatingBreakdown: true,
      showHelpfulButtons: true,
      inlineEditEnabled: true,
      accentColor: "#ff9900",
    },
  },
  {
    id: "preset-skincare",
    name: "Vitamin C Serum (Beauty Review)",
    product: {
      accountName: "Latif",
      storeBrand: "GlobalShop",
      searchQuery: "vitamin c brightening serum",
      breadcrumb: "Beauty & Personal Care › Skin Care › Facial Serums",
      brandLabel: "Visit the LuminaDerm Store",
      title:
        "LuminaDerm 15% Vitamin C + Hyaluronic Acid Glow Serum — Brightening Dark Spot Corrector for Daily Skincare (30ml)",
      price: "$18.50",
      originalPrice: "$28.00",
      discountBadge: "-34%",
      primeBadgeText: "Express",
      inStockText: "In Stock",
      imageUrl: createSvgProductPlaceholder("LuminaDerm 15% Vit C", "#f59e0b"),
      bullets: [
        "Stabilized 15% L-Ascorbic Acid helps visibly brighten dull skin tone in 14 days.",
        "Triple-weight Hyaluronic Acid locks in hydration without sticky residue under sunscreen or makeup.",
        "Fragrance-free, paraben-free, dermatologist-tested formula suitable for sensitive skin.",
      ],
      autoCalculateRating: true,
      manualRating: 4.7,
      manualReviewCount: 892,
      manualRatingBreakdown: { 5: 78, 4: 14, 3: 5, 2: 2, 1: 1 },
    },
    reviews: [
      {
        id: "rev-s1",
        authorName: "Rachel Green",
        avatarColor: AVATAR_COLORS[4],
        rating: 5,
        title: "No sticky film and zero irritation on my sensitive skin",
        body: "Most high-percentage Vitamin C serums sting my cheeks, but this one absorbs within 20 seconds and layers smoothly under moisturizer and SPF. Post-acne marks around my chin look noticeably lighter after 3 weeks.",
        dateText: "December 1, 2026",
        country: "the United States",
        variant: "Size: 1 Fl Oz (30ml)",
        verifiedPurchase: true,
        helpfulCount: 94,
      },
      {
        id: "rev-s2",
        authorName: "Nadia Putri",
        avatarColor: AVATAR_COLORS[3],
        rating: 5,
        title: "Glass dropper packaging keeps it fresh and clear",
        body: "Used half the bottle so far and the serum hasn't oxidized orange like cheaper brands. Worth every penny.",
        dateText: "November 22, 2026",
        country: "Singapore",
        variant: "Size: 1 Fl Oz (30ml)",
        verifiedPurchase: true,
        helpfulCount: 31,
      },
    ],
    display: {
      template: "amazon-reviews-focus",
      viewport: "desktop",
      background: "clean-white",
      zoom: 100,
      showNavbar: false,
      showRatingBreakdown: true,
      showHelpfulButtons: true,
      inlineEditEnabled: true,
      accentColor: "#ff9900",
    },
  },
];
