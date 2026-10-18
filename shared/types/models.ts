/**
 * Farmers Market - Core Domain Data Models & TypeScript Type Definitions
 * Shared between Marketplace (Buyer & Farmer) and Rider (Logistics) applications.
 */

// ============================================================================
// 1. ROLES, AUTH & USER MODELS
// ============================================================================

export type UserRole = 'customer' | 'vendor' | 'rider' | 'admin' | 'logist';

export type AppMode = 'buyer' | 'seller';

export interface User {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: UserRole;
  roles?: UserRole[];
  activeRole?: UserRole;
  avatarUrl?: string;
  farmId?: string;
  riderId?: string;
  deliveryAddress?: string;
  createdAt?: string;
  isVerified?: boolean;
}

export interface UserProfile {
  id: string;
  email: string;
  full_name: string;
  display_name?: string;
  bio?: string;
  phone?: string;
  role: UserRole;
  roles?: UserRole[];
  delivery_address?: string;
  avatar_url?: string;
  created_at?: string;
}

export interface AuthSession {
  isAuthenticated: boolean;
  role: UserRole | null;
  roles?: UserRole[];
  activeRole?: UserRole;
  email: string;
  name?: string;
  token?: string | null;
  user?: User | null;
}

export interface AuthResponse {
  access_token: string;
  user: UserProfile;
}

// ============================================================================
// 2. PRODUCT & CATALOG MODELS
// ============================================================================

export type ProductCategory =
  | 'Vegetables'
  | 'Fruits'
  | 'Tubers'
  | 'Grains'
  | 'Dairy & Eggs'
  | 'Herbs & Spices'
  | 'Protein'
  | 'Oil';

export type ProductUnit = 'kg' | 'bunch' | 'bag' | 'basket' | 'crate' | 'piece' | 'liter';

export type ProductStatus = 'Active' | 'Low Stock' | 'Out of Stock' | 'Approved' | 'Pending Approval' | 'Rejected';

export interface Product {
  id: string;
  farmId: string;
  farmName: string;
  name: string;
  description: string;
  category: ProductCategory | string;
  priceKobo: number; // Integer in Kobo (e.g. 150000 = ₦1,500.00)
  priceValue?: number; // Numeric in Naira (e.g. 1500)
  price?: string; // Formatted display string (e.g. "₦1,500")
  unit: ProductUnit | string;
  stockQuantity: number;
  stock?: number; // Alias for stockQuantity
  isOrganic: boolean;
  inSeason?: boolean;
  harvestDate: string; // ISO date or "Today", "Yesterday"
  images: string[];
  image?: string; // Primary image URL
  imageUrl?: string; // Primary image URL
  image_url?: string; // Snake_case API compatibility
  rating: number; // 0.0 to 5.0
  reviewCount: number;
  location?: string; // Origin region (e.g. "Epe, Lagos", "Kaduna")
  origin?: string;
  status?: ProductStatus;
  vendorId?: string;
  vendor_id?: string;
}

export interface ProductApiPayload {
  id: string;
  name: string;
  category: ProductCategory | string;
  price: number; // In KOBO (integer)
  stock: number;
  origin: string;
  unit?: string;
  is_organic?: boolean;
  description?: string;
  image_url?: string;
  images?: string[];
  status: ProductStatus;
  vendor_id: string;
  farm_name?: string;
  created_at?: string;
}

export interface CartItem {
  product: Product;
  quantity: number;
}

// ============================================================================
// 3. ORDER & TRANSACTION MODELS
// ============================================================================

export type OrderStatus =
  | 'pending'
  | 'processing'
  | 'ready_for_pickup'
  | 'in_transit'
  | 'delivered'
  | 'cancelled'
  | 'rejected'
  | 'Picked Up'
  | 'In Transit'
  | 'Delivered'
  | 'Cancelled'
  | 'Processing'
  | 'Rejected';

export type PaymentMethod = 'wallet' | 'paystack' | 'cash';

export type PaymentStatus = 'pending' | 'paid' | 'failed' | 'refunded' | 'Paid' | 'Pending' | 'Refunded';

export type DeliveryType = 'standard' | 'express';

export interface OrderItem {
  productId: string;
  productName: string;
  priceKobo: number;
  quantity: number;
  unit: string;
  imageUrl?: string;
  subtotalKobo?: number;
}

export interface OrderItemClient {
  name: string;
  qty: number;
  price: number; // In Naira
  sub: number; // In Naira (qty * price)
  unit?: string;
  productId?: string;
  imageUrl?: string;
}

export interface OrderItemApi {
  product_id: string;
  products?: { name: string; image_url?: string };
  quantity: number;
  unit_price_kobo: number;
}

export interface Order {
  id: string; // e.g. "#FC-2024-0892" or "ORD-2001"
  customerId: string;
  customerName: string;
  customerPhone: string;
  deliveryAddress: string;
  deliveryLat?: number;
  deliveryLng?: number;
  farmId: string;
  farmName: string;
  farmAddress: string;
  farmPhone?: string;
  farmLat?: number;
  farmLng?: number;
  items: OrderItem[];
  order_items?: OrderItemApi[];
  subtotalKobo: number;
  deliveryFeeKobo: number;
  totalKobo: number;
  total?: number; // In Naira numeric helper
  status: OrderStatus;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  assignedRiderId?: string | null;
  assignedRiderName?: string;
  assignedRiderPhone?: string;
  deliveryType?: DeliveryType;
  proofOfDeliveryUrl?: string;
  podNotes?: string;
  notes?: string;
  createdAt: string;
  date?: string; // Display date helper
  estimatedDeliveryTime?: string;
  pickupHub?: string;
  destination?: string;
  itemsSummary?: string;
}

export interface PlaceOrderPayload {
  items: Array<{
    product_id: string;
    quantity: number;
    unit_price: number; // Unit price in KOBO
  }>;
  delivery_address: string;
  delivery_type?: DeliveryType;
  notes?: string;
  payment_method?: PaymentMethod;
}

// ============================================================================
// 4. RIDER & LOGISTICS MODELS
// ============================================================================

export type RiderStatus = 'online' | 'on_delivery' | 'offline' | 'maintenance';

export type VehicleType = 'motorcycle' | 'bicycle' | 'van' | 'car' | 'truck' | 'Motorcycle' | 'Van' | 'Bicycle' | 'Truck';

export interface RiderProfile {
  id: string;
  userId: string;
  name: string;
  phone: string;
  vehicleType: VehicleType;
  vehiclePlate: string;
  isOnline: boolean;
  currentLat: number;
  currentLng: number;
  rating: number;
  totalDeliveries: number;
  todayEarningsKobo: number;
  walletBalanceKobo: number;
  hubId?: string;
  hubName?: string;
  activeTaskId?: string | null;
  avatarUrl?: string;
}

export type DeliveryTaskStatus =
  | 'available'
  | 'accepted'
  | 'at_farm'
  | 'picked_up'
  | 'arrived_customer'
  | 'completed'
  | 'cancelled';

export interface DeliveryTask {
  id: string;
  orderId: string;
  farmName: string;
  farmAddress: string;
  farmPhone: string;
  farmLat: number;
  farmLng: number;
  customerName: string;
  customerAddress: string;
  customerPhone: string;
  customerLat: number;
  customerLng: number;
  itemsCount: number;
  itemsSummary?: string;
  payoutKobo: number;
  distanceKm: number;
  status: DeliveryTaskStatus;
  assignedRiderId?: string | null;
  createdAt?: string;
  completedAt?: string;
  proofOfDeliveryUrl?: string;
  podNotes?: string;
}

export interface Hub {
  id: string;
  name: string;
  capacity: number;
  eta: string; // e.g. "2–4 hrs"
  zone: string; // e.g. "South West"
  lat: number;
  lng: number;
  address?: string;
  phone?: string;
}

export interface GeoCoordinates {
  lat: number;
  lng: number;
}

export interface TrackedDelivery {
  id: string;
  status: OrderStatus;
  slug?: string;
  customerName: string;
  address: string;
  consumerAddress: string;
  items: string;
  total: number; // In Naira
  totalKobo?: number;
  createdAt: string;
  priority: 'low' | 'medium' | 'high';
  riderId: string | null;
  riderName: string;
  riderPhone?: string;
  hub: { name: string; lat: number; lng: number };
  consumer: GeoCoordinates;
  route: GeoCoordinates[]; // Polyline points [hub, midpoint, consumer]
  progress: number; // 0.0 to 1.0
  position: GeoCoordinates; // Current real-time marker coordinate
  etaMinutes: number | null;
}

export interface ProofOfDeliveryPayload {
  order_id: string;
  rider_id: string;
  image_url: string; // Photo captured via camera / gallery
  recipient_name: string;
  notes?: string;
  timestamp: string;
}

// ============================================================================
// 5. FARM & VENDOR PROFILE MODELS
// ============================================================================

export interface FarmProfile {
  id: string;
  userId: string;
  farmName: string;
  ownerName: string;
  bio: string;
  location: string;
  address: string;
  lat?: number;
  lng?: number;
  phone: string;
  email?: string;
  fulfillmentHub: string;
  orderCutoff: string; // e.g. "18:00"
  bankName: string;
  accountNumber: string;
  accountName: string;
  isVerified: boolean;
  rating: number; // 0.0 to 5.0
  totalProducts: number;
  totalOrdersCompleted: number;
  avatarUrl?: string;
  coverUrl?: string;
  categories?: ProductCategory[];
}

export interface VendorProfile {
  id: string;
  email: string;
  full_name: string;
  display_name: string;
  bio: string;
  farm_name: string;
  location: string;
  fulfillment_hub: string;
  order_cutoff: string;
  bank_name: string;
  account_number: string;
  account_name: string;
  phone: string;
  status: 'Active' | 'Pending Approval' | 'Suspended';
  rating: number;
  products_count: number;
}

export interface VendorSettings {
  vendorProfile: {
    fullName: string;
    displayName: string;
    bio: string;
  };
  businessInfo: {
    farmName: string;
    hub: string;
    cutoff: string;
  };
  bankDetails: {
    bankName: string;
    accountNumber: string;
    accountName: string;
  };
}

export interface VendorEarningsSummary {
  totalRevenue: number; // In Naira
  paidEarnings: number; // In Naira
  pendingPayout: number; // In Naira
  totalRevenueKobo?: number;
  paidEarningsKobo?: number;
  pendingPayoutKobo?: number;
}

export interface PayoutRecord {
  id: string;
  amount: number; // In Naira
  amount_kobo?: number;
  bankName: string;
  accountNumber?: string;
  date: string;
  status: 'Success' | 'Pending' | 'Failed';
  reference?: string;
}

// ============================================================================
// 6. WALLET & TRANSACTION MODELS
// ============================================================================

export type TransactionType = 'TopUp' | 'Purchase' | 'Payout' | 'Refund' | 'Bonus' | 'Earnings';

export type TransactionStatus = 'Success' | 'Pending' | 'Failed';

export interface Transaction {
  id: string;
  userId?: string;
  type: TransactionType;
  amountKobo: number;
  amountNaira?: number;
  description: string;
  status: TransactionStatus;
  reference: string;
  createdAt: string;
  date?: string;
}

export interface WalletTransaction {
  id: string;
  type: TransactionType | string;
  amount: number; // In Naira (positive for credit, negative for debit)
  amount_kobo?: number;
  date: string;
  created_at?: string;
  status: 'Success' | 'Pending' | 'Failed';
  reference?: string;
  user_email?: string;
  description?: string;
}

export interface PaystackInitResponse {
  reference: string;
  authorization_url: string;
}

// ============================================================================
// 7. REVIEW, DISPUTE & PLATFORM MODELS
// ============================================================================

export interface Review {
  id: string;
  productId: string;
  customerId: string;
  customerName: string;
  customerAvatar?: string;
  rating: number; // 1 to 5
  comment: string;
  createdAt: string;
}

export interface Dispute {
  id: string;
  order_id: string;
  reason: string;
  status: 'Open' | 'Under Review' | 'Resolved' | 'Closed';
  created_at: string;
  notes: Array<{ text: string; author: string; created_at: string }>;
  evidence: Array<{ file_url: string; file_type: string; description?: string }>;
}

export interface PlatformConfig {
  platform_fees: number; // Percentage (e.g. 5)
  delivery_base_fee: number; // In KOBO (e.g. 85000 = ₦850)
  delivery_express_fee: number; // In KOBO (e.g. 150000 = ₦1,500)
  gateway_mode: 'Sandbox' | 'Live';
  signup_bonus: number; // In KOBO (e.g. 50000 = ₦500)
  farmer_rewards_rate: number; // Percentage (e.g. 2)
}
