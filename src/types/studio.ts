export type TemplateId =
  | "amazon-product-page"
  | "amazon-reviews-focus"
  | "amazon-single-review"
  | "video-overlay-cards";

export type ViewportMode = "desktop" | "mobile" | "shorts";

export type CanvasBackground = "default" | "clean-white" | "dark-studio" | "chroma-green";

export type AIProvider = "gateway" | "gemini" | "openai";

export type ReviewSentiment =
  | "mostly-positive"
  | "all-five-star"
  | "balanced"
  | "critical-mix";

export type ReviewLanguage = "English (US)" | "Indonesian" | "English (UK)";

export type RatingBreakdown = Record<1 | 2 | 3 | 4 | 5, number>;

export type RatingDistribution = Partial<Record<1 | 2 | 3 | 4 | 5, number>>;

export interface AIModelOption {
  id: string;
  name: string;
}

export interface ReviewItem {
  id: string;
  authorName: string;
  avatarColor: string;
  rating: number;
  title: string;
  body: string;
  dateText: string;
  country: string;
  variant: string;
  verifiedPurchase: boolean;
  helpfulCount: number;
  imageUrl?: string;
}

export interface ProductData {
  accountName: string;
  storeBrand: string;
  searchQuery: string;
  breadcrumb: string;
  brandLabel: string;
  title: string;
  price: string;
  originalPrice: string;
  discountBadge: string;
  primeBadgeText: string;
  inStockText: string;
  imageUrl: string;
  bullets: string[];
  autoCalculateRating: boolean;
  manualRating: number;
  manualReviewCount: number;
  manualRatingBreakdown: RatingBreakdown;
}

export interface StudioDisplaySettings {
  template: TemplateId;
  viewport: ViewportMode;
  background: CanvasBackground;
  zoom: number;
  showNavbar: boolean;
  showRatingBreakdown: boolean;
  showHelpfulButtons: boolean;
  inlineEditEnabled: boolean;
  accentColor: string;
}

export interface StudioProject {
  id: string;
  name: string;
  product: ProductData;
  reviews: ReviewItem[];
  display: StudioDisplaySettings;
}

export interface GenerateReviewsRequest {
  prompt: string;
  productTitle: string;
  count: number;
  language: ReviewLanguage;
  sentiment: ReviewSentiment;
  exactRating?: number;
  ratingDistribution?: RatingDistribution;
  includeProductDetails: boolean;
  provider: AIProvider;
  apiKey?: string;
  model?: string;
}

export interface GenerateReviewsResponse {
  reviews: Omit<ReviewItem, "id" | "avatarColor">[];
  productUpdate?: Partial<Pick<ProductData, "title" | "brandLabel" | "price" | "originalPrice" | "discountBadge" | "bullets" | "breadcrumb">>;
}
