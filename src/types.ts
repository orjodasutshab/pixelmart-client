export type UserRole = 'buyer' | 'seller' | 'admin';
export type AccountStatus = 'active' | 'blocked';
export type ProductStatus = 'pending' | 'approved' | 'rejected' | 'archived';
export type ApplicationStatus = 'pending' | 'approved' | 'rejected';
export type PaymentStatus = 'pending' | 'paid' | 'failed' | 'cancelled' | 'refunded';
export type OrderStatus = 'pending' | 'completed' | 'failed' | 'cancelled' | 'refunded';
export type PaymentRecordStatus = 'pending' | 'verified' | 'failed' | 'cancelled' | 'refunded';
export type RefundRequestStatus = 'pending' | 'approved' | 'rejected';

export interface SellerApplication {
  storeName: string;
  storeDescription: string;
  portfolioUrl: string;
  specialty: string;
  status: ApplicationStatus;
  submittedAt: string;
  reviewedAt?: string;
  rejectionReason?: string;
}

export interface SellerVerification {
  status: ApplicationStatus;
  website: string;
  businessNote: string;
  submittedAt: string;
  reviewedAt?: string;
  rejectionReason?: string;
}

export interface PublicUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  status: AccountStatus;
  photo: string;
  phone: string;
  bio: string;
  storeName?: string;
  storeDescription?: string;
  isVerifiedSeller: boolean;
  sellerApplication?: SellerApplication | null;
  verification?: SellerVerification | null;
  wishlist: string[];
  referralCode?: string;
  referredByCode?: string;
  rewardPoints?: number;
  authProvider?: 'password' | 'google' | 'both';
  hasPassword?: boolean;
  emailVerified?: boolean;
  lastLoginAt?: string;
  createdAt: string;
}

export interface CreatorSummary {
  id: string;
  name: string;
  storeName: string;
  storeDescription: string;
  photo: string;
  bio: string;
  isVerifiedSeller: boolean;
  productCount: number;
  totalSales: number;
  avgRating: number;
  reviewCount?: number;
  createdAt: string;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string;
  active: boolean;
  productCount?: number;
}

export interface Coupon {
  id: string;
  code: string;
  type: 'percent' | 'fixed';
  value: number;
  minOrder: number;
  maxUses: number;
  perUserLimit?: number;
  description?: string;
  usedCount: number;
  remainingUses?: number;
  expiresAt: string;
  isExpired?: boolean;
  active: boolean;
  createdAt: string;
}

export interface RewardTransaction {
  id: string;
  type:
    | 'referral_referrer'
    | 'referral_referee'
    | 'purchase_earn'
    | 'order_redeem'
    | 'order_refund_clawback'
    | 'order_refund_restore';
  points: number;
  description: string;
  referenceId: string;
  createdAt: string;
}

export interface ReferralSummaryItem {
  id: string;
  code: string;
  referrerUserId?: string;
  referrerName?: string;
  referrerEmail?: string;
  refereeUserId?: string;
  refereeName: string;
  refereeEmail?: string;
  status: 'pending' | 'rewarded' | 'blocked_duplicate' | 'revoked';
  referrerPoints: number;
  refereePoints: number;
  orderId?: string;
  createdAt: string;
  rewardedAt?: string;
  note?: string;
}

export interface RewardsDashboardPayload {
  referralCode: string;
  referralLink: string;
  referredByCode: string;
  canApplyReferral: boolean;
  rewardPoints: number;
  rewardValueUsd: number;
  reservedPoints: number;
  availablePoints: number;
  constants: {
    pointsPerDollar: number;
    earnPerDollar: number;
    referrerBonus: number;
    refereeBonus: number;
    maxDiscountRatio: number;
  };
  stats: {
    totalReferrals: number;
    rewardedReferrals: number;
    pendingReferrals: number;
    totalReferralPointsEarned: number;
  };
  referrals: ReferralSummaryItem[];
  rewardHistory: RewardTransaction[];
}

export interface ProductUpdateNote {
  version: string;
  note: string;
  updatedAt: string;
}

export interface Product {
  id: string;
  sellerId: string;
  sellerName: string;
  sellerStoreName: string;
  sellerVerified: boolean;
  name: string;
  slug: string;
  categoryId: string;
  categoryName: string;
  shortDescription: string;
  fullDescription: string;
  thumbnail: string;
  previewImages: string[];
  price: number;
  discountPrice: number | null;
  tags: string[];
  fileType: string;
  fileSize: string;
  originalFileName?: string;
  hasPrivateFile?: boolean;
  status: ProductStatus;
  rejectionReason?: string;
  isFeatured: boolean;
  featuredUntil?: string | null;
  totalSales: number;
  ratingAvg: number;
  ratingCount: number;
  version: string;
  updateNotes: ProductUpdateNote[];
  createdAt: string;
  updatedAt: string;
}

export interface TagFacet {
  tag: string;
  count: number;
}

export interface PaginatedProducts {
  items: Product[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
  fileTypes: string[];
  availableTags?: TagFacet[];
  priceBounds?: { min: number; max: number };
}

export interface SearchSuggestions {
  query: string;
  products: Array<{
    id: string;
    name: string;
    categoryId: string;
    categoryName: string;
    thumbnail: string;
    fileType: string;
    price: number;
    discountPrice: number | null;
    ratingAvg: number;
    sellerStoreName: string;
  }>;
  categories: Array<{
    id: string;
    name: string;
    slug: string;
    productCount: number;
  }>;
  tags: TagFacet[];
  creators: Array<{
    id: string;
    name: string;
    storeName: string;
    photo: string;
    isVerifiedSeller: boolean;
    productCount: number;
  }>;
}

export interface OrderItem {
  productId: string;
  productName: string;
  thumbnail: string;
  sellerId: string;
  sellerName: string;
  fileType: string;
  fileSize: string;
  purchasedVersion: string;
  latestVersion?: string;
  hasUpdate?: boolean;
  updateNotes?: ProductUpdateNote[];
  unitPrice: number;
  quantity: number;
  lineTotal: number;
  commission: number;
  netEarnings: number;
  downloadCount: number;
  lastDownloadedAt?: string;
  downloadHistory?: Array<{ version: string; downloadedAt: string }>;
}

export interface RefundRequest {
  status: RefundRequestStatus;
  reason: string;
  requestedAmount: number;
  requestedAt: string;
  reviewedAt?: string;
  reviewedBy?: string;
  adminNote?: string;
  refundReference?: string;
}

export interface Order {
  id: string;
  orderNumber: string;
  invoiceNumber?: string;
  buyerId: string;
  buyerName: string;
  buyerEmail: string;
  items: OrderItem[];
  subtotal: number;
  couponCode: string | null;
  discountAmount: number;
  pointsRedeemed?: number;
  pointsDiscountAmount?: number;
  pointsEarned?: number;
  totalAmount: number;
  paymentStatus: PaymentStatus;
  orderStatus: OrderStatus;
  paymentGateway: 'stripe' | 'sandbox';
  transactionId?: string;
  paidAt?: string;
  refundedAt?: string;
  refundRequest?: RefundRequest | null;
  createdAt: string;
  updatedAt: string;
}

export interface PaymentRecord {
  id: string;
  transactionId: string;
  orderId: string;
  orderNumber: string;
  buyerId: string;
  buyerEmail: string;
  gateway: 'stripe' | 'sandbox';
  gatewayPaymentIntentId?: string;
  stripeRefundId?: string;
  amount: number;
  refundedAmount?: number;
  currency: string;
  status: PaymentRecordStatus;
  validationDetails: {
    method: string;
    reference: string;
    mode: 'live' | 'test' | 'sandbox';
    note: string;
  };
  validatedAt?: string;
  refundedAt?: string;
  createdAt: string;
}

export interface InvoicePayload {
  invoiceNumber: string;
  issuedAt: string;
  paidAt?: string;
  refundedAt?: string;
  sellerEntity: {
    name: string;
    tagline: string;
    supportEmail: string;
  };
  order: Order;
  payment: PaymentRecord | null;
  includeCommissionBreakdown: boolean;
  platformCommissionTotal?: number;
  sellerNetTotal?: number;
}

export interface Review {
  id: string;
  productId: string;
  productName: string;
  productThumbnail?: string;
  sellerId: string;
  buyerId: string;
  buyerName: string;
  buyerPhoto: string;
  orderId: string;
  rating: number;
  comment: string;
  verifiedPurchase: boolean;
  moderationStatus: 'active' | 'removed';
  moderationReason?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CartItem {
  productId: string;
  quantity: number;
  product: Product;
}

export interface AiExtractedFilters {
  keywords?: string;
  category?: string;
  maxPrice?: number | null;
  minPrice?: number | null;
  fileType?: string;
  minRating?: number | null;
  sort?: 'popular' | 'recent' | 'rating_desc' | 'price_asc' | 'price_desc';
}

export interface AiPreferences {
  categories: string[];
  maxPrice: number | null;
  fileTypes: string[];
  goal: string;
}

export interface AiRecommendation {
  productId: string;
  reason: string;
  matchScore?: number;
  product: Product;
}

export interface AiAssistantTurn {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  recommendations?: AiRecommendation[];
  extractedFilters?: AiExtractedFilters;
  exploreUrl?: string;
  followUpPrompts?: string[];
  error?: string;
  createdAt: string;
}

export interface AiAssistantResponse {
  reply: string;
  extractedFilters: AiExtractedFilters;
  exploreUrl: string;
  recommendations: AiRecommendation[];
  followUpPrompts: string[];
  catalogCount: number;
}

export interface SimilarProductItem {
  product: Product;
  score: number;
  reasons: string[];
}

export interface PersonalizedDiscoveryResponse {
  mode: 'personalized' | 'preferences' | 'trending';
  basis: {
    summary: string;
    topCategories: string[];
    topTags: string[];
    excludedOwnedCount: number;
  };
  items: Array<{
    product: Product;
    score: number;
    reason: string;
  }>;
}

export interface CategorySuggestionItem {
  label: string;
  reason: string;
  product: Product;
}

export interface AuthConfig {
  needsAdminSetup: boolean;
  stripeConfigured: boolean;
  aiConfigured: boolean;
  googleConfigured?: boolean;
  dbMode: 'mongodb' | 'embedded';
}

export interface DownloadLibraryItem {
  orderId: string;
  orderNumber: string;
  purchaseDate: string;
  productId: string;
  productName: string;
  thumbnail: string;
  sellerId: string;
  sellerName: string;
  categoryName: string;
  fileType: string;
  fileSize: string;
  purchasedVersion: string;
  latestVersion: string;
  hasUpdate: boolean;
  hasFile: boolean;
  downloadCount: number;
  lastDownloadedAt?: string;
  updateNotes: ProductUpdateNote[];
}

export interface DownloadHistoryItem {
  id: string;
  orderId: string;
  orderNumber: string;
  productId: string;
  productName: string;
  thumbnail: string;
  fileType: string;
  fileSize: string;
  version: string;
  downloadedAt: string;
}

export interface ProductUpdateItem {
  productId: string;
  productName: string;
  thumbnail: string;
  orderId: string;
  orderNumber: string;
  purchasedVersion: string;
  latestVersion: string;
  hasUpdate: boolean;
  version: string;
  note: string;
  updatedAt: string;
}

export interface RecentlyViewedItem {
  product: Product;
  viewedAt: string;
}

export interface BuyerStats {
  totalPurchases: number;
  totalSpent: number;
  downloadableProducts: number;
  totalDownloadsCount?: number;
  updatesAvailableCount?: number;
  wishlistCount?: number;
  totalReviews: number;
  recentOrders: Order[];
  recentDownloads: Array<{
    orderId: string;
    orderNumber: string;
    productId: string;
    productName: string;
    fileType: string;
    fileSize: string;
    downloadCount: number;
    lastDownloadedAt: string;
  }>;
  eligibleReviewProducts: Array<{
    productId: string;
    productName: string;
    orderId: string;
    thumbnail: string;
  }>;
}

export interface SellerMonthlyPoint {
  month: string;
  monthKey?: string;
  orders?: number;
  sales: number;
  gross: number;
  commission?: number;
  earnings: number;
}

export interface SellerProductPerformance {
  productId: string;
  name: string;
  categoryName: string;
  status: ProductStatus;
  version: string;
  price: number;
  unitsSold: number;
  grossRevenue: number;
  commission: number;
  netEarnings: number;
  revenueShare: number;
  ratingAvg: number;
  reviewCount: number;
  lastSoldAt?: string;
}

export interface SellerStats {
  totalProducts: number;
  approvedProducts: number;
  pendingProducts: number;
  rejectedProducts: number;
  archivedProducts?: number;
  totalSales: number;
  paidOrdersCount?: number;
  pendingOrdersCount?: number;
  refundedOrdersCount?: number;
  refundedAmount?: number;
  grossSales: number;
  platformCommission: number;
  estimatedEarnings: number;
  averageOrderValue?: number;
  commissionRate?: number;
  sellerShareRate?: number;
  averageRating: number;
  totalReviews?: number;
  ratingDistribution?: Record<number, number>;
  monthsWindow?: number;
  monthlySeries: SellerMonthlyPoint[];
  productPerformance?: SellerProductPerformance[];
  bestSelling: Product[];
}

export interface SellerApplicationSummary {
  storeName: string;
  storeDescription: string;
  isVerifiedSeller: boolean;
  sellerApplication: SellerApplication | null;
  verification: SellerVerification | null;
}

export interface SellerSaleItem {
  orderId: string;
  orderNumber: string;
  buyerName: string;
  buyerEmail: string;
  productId: string;
  productName: string;
  quantity: number;
  unitPrice: number;
  grossSale: number;
  commission: number;
  netEarnings: number;
  purchaseDate: string;
}

export interface SellerReport {
  generatedAt: string;
  monthsWindow: number;
  commissionRate: number;
  sellerShareRate: number;
  seller: {
    id: string;
    name: string;
    storeName: string;
    isVerifiedSeller: boolean;
  };
  stats: SellerStats;
  recentSales: SellerSaleItem[];
}

export interface AdminActivityLog {
  id: string;
  adminId: string;
  adminName: string;
  adminEmail: string;
  action: string;
  targetType:
    | 'user'
    | 'seller_application'
    | 'verification'
    | 'product'
    | 'review'
    | 'category'
    | 'coupon'
    | 'refund'
    | 'referral'
    | 'system';
  targetId: string;
  summary: string;
  metadata?: Record<string, string | number | boolean | null>;
  createdAt: string;
}

export interface SystemHealthPayload {
  startedAt: string;
  uptimeSeconds: number;
  environment: 'production' | 'development';
  nodeVersion: string;
  dbMode: 'mongodb' | 'embedded';
  onlineUsersCount: number;
  traffic: {
    totalApiRequests: number;
    responses2xx: number;
    responses4xx: number;
    responses5xx: number;
    rateLimited: number;
    avgLatencyMs: number;
    p95LatencyMs: number;
  };
  memory: {
    rssLabel: string;
    heapUsedLabel: string;
    heapTotalLabel: string;
    heapUsagePct: number;
  };
  storage: {
    dataDir: { fileCount: number; bytes: number; sizeLabel: string };
    privateUploads: { fileCount: number; bytes: number; sizeLabel: string };
    publicUploads: { fileCount: number; bytes: number; sizeLabel: string };
  };
  securityChecks: {
    persistentJwtSecret: boolean;
    strictCors: boolean;
    securityHeaders: boolean;
    rateLimiting: boolean;
    stripeLiveConfigured: boolean;
    googleOAuthConfigured: boolean;
    aiConfigured: boolean;
    emailConfigured: boolean;
    appUrlConfigured: boolean;
  };
  collections: Record<'users' | 'categories' | 'products' | 'orders' | 'payments' | 'reviews', number>;
  backups: Array<{ fileName: string; bytes: number; createdAt: string }>;
}

export interface AdminCategoryItem extends Category {
  productCount: number;
  approvedCount: number;
}

export interface AdminStats {
  totalUsers: number;
  totalSellers: number;
  totalBuyers: number;
  totalAdmins: number;
  activeAdmins: number;
  blockedUsers: number;
  totalProducts: number;
  pendingApprovals: number;
  pendingSellerApps: number;
  pendingVerifications: number;
  pendingRefunds?: number;
  totalOrders: number;
  paidOrders: number;
  refundedOrders?: number;
  refundedVolume?: number;
  totalReviews: number;
  removedReviews: number;
  verifiedGrossRevenue: number;
  platformCommissionTotal: number;
  monthsWindow: number;
  monthlyRevenue: Array<{
    month: string;
    orders: number;
    revenue: number;
    commission: number;
  }>;
  userRegistrations: Array<{
    month: string;
    users: number;
  }>;
  categoryDistribution: Array<{
    category: string;
    count: number;
  }>;
  recentActivity: AdminActivityLog[];
}

export type NotificationType =
  | 'order_status'
  | 'product_approval'
  | 'product_update'
  | 'seller_application'
  | 'reward'
  | 'message'
  | 'support'
  | 'system';

export type SupportTicketStatus = 'open' | 'in_progress' | 'resolved' | 'closed';
export type SupportTicketPriority = 'low' | 'normal' | 'high';
export type SupportTicketCategory = 'order' | 'payment' | 'product' | 'account' | 'seller' | 'other';

export interface ChatAttachment {
  id: string;
  originalName: string;
  kind: 'image' | 'file';
  mimeType: string;
  sizeBytes: number;
  sizeLabel: string;
  url: string;
  createdAt: string;
}

export interface ChatMessage {
  id: string;
  senderId: string;
  senderName: string;
  senderRole: UserRole;
  text: string;
  attachments: ChatAttachment[];
  createdAt: string;
}

export interface ConversationSummary {
  id: string;
  buyerId: string;
  sellerId: string;
  productId: string;
  productName: string;
  productThumbnail: string;
  otherUser: {
    id: string;
    name: string;
    role: UserRole;
    photo: string;
    isVerifiedSeller: boolean;
    online: boolean;
  };
  unreadCount: number;
  lastMessage: {
    id: string;
    senderId: string;
    text: string;
    createdAt: string;
  } | null;
  lastMessageAt: string;
  createdAt: string;
}

export interface AppNotification {
  id: string;
  userId: string;
  type: NotificationType;
  title: string;
  body: string;
  link?: string;
  read: boolean;
  emailStatus?: 'sent' | 'skipped_unconfigured' | 'failed';
  createdAt: string;
}

export interface SupportTicketSummary {
  id: string;
  ticketNumber: string;
  userId: string;
  userName: string;
  userEmail?: string;
  userRole: UserRole;
  subject: string;
  category: SupportTicketCategory;
  priority: SupportTicketPriority;
  status: SupportTicketStatus;
  unreadCount: number;
  userOnline?: boolean;
  messageCount: number;
  lastMessage: {
    id: string;
    senderName: string;
    senderRole: UserRole;
    text: string;
    createdAt: string;
  } | null;
  messages?: ChatMessage[];
  createdAt: string;
  updatedAt: string;
}

export interface EmailLogEntry {
  id: string;
  toEmail: string;
  toUserId?: string;
  subject: string;
  category: NotificationType;
  status: 'sent' | 'skipped_unconfigured' | 'failed';
  provider: 'resend' | 'none';
  providerMessageId?: string;
  error?: string;
  createdAt: string;
}

