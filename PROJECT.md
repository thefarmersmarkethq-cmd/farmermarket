# Project: Farmers Market Mobile Applications (Marketplace & Rider)

## Architecture Overview
The project comprises two high-performance, production-grade React Native Expo applications written in TypeScript with NativeWind (Tailwind CSS v4 / v3 compat) styling, Lucide React Native icons, Zustand state management, and Expo Router navigation:
1. `farmermarket_marketplace`: Dual-role mobile application combining Consumer (Buyer) and Vendor (Farmer) modes with 1-tap animated switching, secure auth, shopping catalog, cart/checkout, live order tracking, wallet management, farm catalog manager with camera/gallery image picker, order fulfillment queue, and payout management.
2. `farmermarket_rider`: Dedicated logistics mobile app for delivery couriers featuring on/off duty status, real-time delivery pool, step-by-step active delivery workflow, external maps navigation deep links (Apple Maps / Google Maps), camera-based Proof of Delivery (POD) photo capture, live order status synchronization, and rider earnings/wallet.

### Design System & Aesthetic Foundation ("Agri-Culture")
- **Color Tokens**:
  - Primary Forest Greens: `#012d1d` (primary-950), `#1b4332` (primary-900), `#2d6a4f` (primary-800), `#40916c` (primary-700), `#52b788` (primary-600), `#74c69d` (primary-500), `#95d5b2` (primary-400), `#b7e4c7` (primary-300), `#d8f3dc` (primary-200), `#86af99` (brand green)
  - Chartreuse/Lime Accents: `#c5f02e` (accent lime), `#516600` (accent text on lime)
  - Warm Surfaces & Neutrals: `#ffffff` (card surface), `#f7faf5` (surface background), `#f1f4f0` (surface low), `#ecefea` (surface mid), `#e6e9e4` (surface high), `#2b342e` (text primary), `#414942` (text secondary), `#727971` (text tertiary/muted), `#c1c9bf` (border outline)
  - Feedback & Status:
    - Success: `#2e7d32` / `#e8f5e9`
    - Warning/Amber: `#f59e0b` / `#fffbeb`
    - Danger/Error: `#ba1a1a` / `#ffdad6` / `#93000a`
    - Info/Blue: `#0284c7` / `#e0f2fe`
- **Typography & Ergonomics**:
  - Display: `Montserrat` (Bold / SemiBold / Black)
  - Body: `Manrope` (Regular / Medium / SemiBold / Bold)
  - Minimum 44px touch target bounding boxes for all interactive elements.
  - Safe Area handling for notches, dynamic islands, and home indicators (`react-native-safe-area-context`).

---

## Feature Inventory
| # | Feature | Description | Milestone | Source |
|---|---------|-------------|-----------|--------|
| F01 | Shared Design Tokens & Theme | Forest green, lime accent, organic surface tokens, typography scale, shadows | M1 | Survey |
| F02 | Shared Base UI Components | Button (primary/secondary/outline/danger/pill), Card, Input, Badge, Tag, Modal, BottomNav, Toast, Header | M1 | Survey |
| F03 | E2E Test Suite & Test Runner | 4-Tier requirement-driven opaque-box test suite across Marketplace & Rider | M2 | Request |
| F04 | Marketplace App Scaffolding | Expo Router app layout, package.json, TypeScript config, tailwind/NativeWind setup | M3 | Request |
| F05 | Auth & Token Persistence (Marketplace) | Login, Register, Role initialization, SecureStore JWT persistence, Logout | M3 | Survey |
| F06 | 1-Tap Dual Mode Switcher | Persistent animated switcher between Buyer and Farmer/Seller modes with state sync | M3 | Request |
| F07 | Buyer: Home Feed & Produce Catalog | Search bar, category filters, featured harvest banner, produce grid, flash deals | M3 | Survey |
| F08 | Buyer: Product Details & Reviews | Image gallery, price per unit/kg, farmer badge, freshness guarantee, stock count, add to cart | M3 | Survey |
| F09 | Buyer: Cart & Checkout Flow | Item quantity modifier, delivery method (Standard ₦850 / Express ₦1,500), address selector, Wallet vs Paystack payment | M3 | Survey |
| F10 | Buyer: Order History & Tracking | 4-stage tracking timeline (Pending, Processing, In Transit, Delivered), live status updates | M3 | Survey |
| F11 | Buyer: Wallet & Balance Top-up | Current balance display, quick top-up amounts (₦2,000, ₦5,000, ₦10,000), transaction history | M3 | Survey |
| F12 | Buyer: Profile & Settings | User details, saved delivery addresses, support/help center, role badge | M3 | Survey |
| F13 | Farmer: Seller Dashboard | Total revenue KPI, active orders count, low stock warnings, quick actions | M3 | Survey |
| F14 | Farmer: Catalog & Inventory Manager | Add/Edit product modal, category selection, price, stock toggle, image picker (camera/gallery) | M3 | Request |
| F15 | Farmer: Order Fulfillment Queue | Incoming orders, Accept/Reject, Mark Packed, Ready for Courier Pickup | M3 | Survey |
| F16 | Farmer: Earnings & Payouts | Available balance, total paid out, request payout modal, bank account management | M3 | Survey |
| F17 | Farmer: Farm Profile & Settings | Farm name, location, bio, pickup availability hours, verification badge | M3 | Survey |
| F18 | Rider App Scaffolding | Expo Router app layout, package.json, TypeScript config, tailwind/NativeWind setup | M4 | Request |
| F19 | Rider: Auth & Vehicle Profile | Login, Courier onboarding, vehicle type (Bike, Van, Motorcycle), license plate | M4 | Request |
| F20 | Rider: On-Duty / Off-Duty Toggle | Global status toggle controlling visibility in order dispatch pool with haptics | M4 | Request |
| F21 | Rider: Live Order Pool & Radius Filter | Available delivery offers, pickup farm location, customer dropoff, compensation preview (₦1,250), distance filter | M4 | Request |
| F22 | Rider: Step-by-Step Delivery Workflow | Multi-stage delivery state machine: Accept Offer -> Route to Farm -> Confirm Pickup -> Route to Customer -> Complete | M4 | Request |
| F23 | Rider: External Maps & Phone Dialer | Deep link triggers to Apple Maps / Google Maps for GPS navigation, direct `tel:` customer/farmer call triggers | M4 | Request |
| F24 | Rider: Proof of Delivery (POD) Camera | In-app camera photo capture of package at delivery location, recipient name/notes | M4 | Request |
| F25 | Rider: Status Updates & Sync | REST API status sync with WebSocket event emission/mock fallback | M4 | Survey |
| F26 | Rider: Wallet & Performance Stats | Rider earnings breakdown, completed trips, acceptance rate, rating, payout history | M4 | Survey |
| F27 | Final E2E Integration & Verification | Zero type errors, 100% E2E test pass across all tiers (1-4) & Adversarial Hardening (Tier 5) | M5 | Request |

---

## Milestones
| # | Name | Scope | Dependencies | Status |
|---|------|-------|-------------|--------|
| M1 | Shared UI Design System & Components | Theme tokens, color palettes, typography, Lucide icon helpers, and reusable atomic UI components in shared library | none | IN_PROGRESS |
| M2 | E2E Testing Suite (`TEST_INFRA.md`) | Comprehensive 4-Tier test suite, runner script, test cases for both apps | none | IN_PROGRESS |
| M3 | Dual-Role Marketplace App (`farmermarket_marketplace`) | Complete Expo application: Auth, Buyer Home/Catalog/Search/Cart/Checkout/Orders/Wallet, Farmer Dashboard/Inventory/ImagePicker/Orders/Payouts, 1-tap mode switcher | M1 | PLANNED |
| M4 | Dedicated Rider Logistics App (`farmermarket_rider`) | Complete Expo application: Auth, On/Off Duty, Order Pool, Delivery Workflow, External Maps, POD Camera, Sync, Rider Wallet | M1 | PLANNED |
| M5 | E2E Verification, Build Audit & Adversarial Hardening | Running full test suite across both apps, type checking, forensic audit, Tier 5 hardening | M2, M3, M4 | PLANNED |

---

## Interface Contracts & Data Models

### Financial & Pricing Rules
- All monetary values internally handled in **Kobo** (integers) and formatted as **Naira (₦)** using `(kobo / 100).toLocaleString('en-NG', { style: 'currency', currency: 'NGN' })`.
- Standard Delivery: `85000` kobo (₦850.00)
- Express Delivery: `150000` kobo (₦1,500.00)
- Rider Base Delivery Fee: `125000` kobo (₦1,250.00)

### Shared Interfaces
```typescript
export type UserRole = 'customer' | 'vendor' | 'rider' | 'admin';
export type AppMode = 'buyer' | 'seller';

export interface User {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: UserRole;
  avatarUrl?: string;
  farmId?: string;
  riderId?: string;
}

export interface Product {
  id: string;
  farmId: string;
  farmName: string;
  name: string;
  description: string;
  category: 'Vegetables' | 'Fruits' | 'Tubers' | 'Grains' | 'Dairy & Eggs' | 'Herbs & Spices';
  priceKobo: number; // e.g. 150000 = ₦1,500.00
  unit: 'kg' | 'bunch' | 'bag' | 'basket' | 'crate' | 'piece';
  stockQuantity: number;
  isOrganic: boolean;
  harvestDate: string;
  images: string[];
  rating: number;
  reviewCount: number;
}

export interface CartItem {
  product: Product;
  quantity: number;
}

export type OrderStatus = 'pending' | 'processing' | 'ready_for_pickup' | 'in_transit' | 'delivered' | 'cancelled';
export type PaymentMethod = 'wallet' | 'paystack';

export interface Order {
  id: string;
  customerId: string;
  customerName: string;
  customerPhone: string;
  deliveryAddress: string;
  deliveryLat?: number;
  deliveryLng?: number;
  farmId: string;
  farmName: string;
  farmAddress: string;
  farmLat?: number;
  farmLng?: number;
  items: Array<{
    productId: string;
    productName: string;
    priceKobo: number;
    quantity: number;
    unit: string;
    imageUrl?: string;
  }>;
  subtotalKobo: number;
  deliveryFeeKobo: number;
  totalKobo: number;
  status: OrderStatus;
  paymentMethod: PaymentMethod;
  paymentStatus: 'pending' | 'paid' | 'failed';
  assignedRiderId?: string;
  proofOfDeliveryUrl?: string;
  podNotes?: string;
  createdAt: string;
  estimatedDeliveryTime?: string;
}

export interface RiderProfile {
  id: string;
  userId: string;
  name: string;
  phone: string;
  vehicleType: 'motorcycle' | 'bicycle' | 'van' | 'car';
  vehiclePlate: string;
  isOnline: boolean;
  currentLat: number;
  currentLng: number;
  rating: number;
  totalDeliveries: number;
  todayEarningsKobo: number;
  walletBalanceKobo: number;
}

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
  payoutKobo: number;
  distanceKm: number;
  status: 'available' | 'accepted' | 'at_farm' | 'picked_up' | 'arrived_customer' | 'completed';
}
```

---

## Code Layout

```
farmermarket/
├── shared/                              # Shared Design System, Models & Utilities
│   ├── theme/
│   │   ├── colors.ts                    # Forest green, lime accent, surface hierarchy
│   │   ├── typography.ts                # Montserrat & Manrope scales
│   │   └── index.ts
│   ├── components/
│   │   ├── Button.tsx
│   │   ├── Card.tsx
│   │   ├── Input.tsx
│   │   ├── Badge.tsx
│   │   ├── Tag.tsx
│   │   ├── Modal.tsx
│   │   ├── Toast.tsx
│   │   ├── Skeleton.tsx
│   │   ├── Header.tsx
│   │   ├── ModeSwitchBar.tsx
│   │   └── index.ts
│   ├── types/
│   │   └── models.ts                    # User, Product, Order, Rider, Delivery, Wallet
│   ├── utils/
│   │   ├── currency.ts                  # Kobo to Naira formatters
│   │   ├── date.ts
│   │   └── navigation.ts                # Deep linking for Apple/Google Maps & tel:
│   └── package.json
│
├── farmermarket_marketplace/            # Dual-Role Marketplace Mobile App
│   ├── app/                             # Expo Router Navigation
│   │   ├── (auth)/
│   │   │   ├── login.tsx
│   │   │   ├── register.tsx
│   │   │   └── _layout.tsx
│   │   ├── (buyer)/
│   │   │   ├── (tabs)/
│   │   │   │   ├── index.tsx            # Home produce feed
│   │   │   │   ├── catalog.tsx          # Full produce catalog & filters
│   │   │   │   ├── orders.tsx           # Order history & live tracking
│   │   │   │   ├── wallet.tsx           # Balance & top-up
│   │   │   │   ├── profile.tsx          # Buyer profile & mode switch trigger
│   │   │   │   └── _layout.tsx
│   │   │   ├── product/[id].tsx         # Product detail modal/screen
│   │   │   ├── cart.tsx                 # Cart modal
│   │   │   ├── checkout.tsx             # Checkout with Wallet/Paystack
│   │   │   └── order/[id].tsx           # Detailed 4-stage tracking screen
│   │   ├── (seller)/
│   │   │   ├── (tabs)/
│   │   │   │   ├── index.tsx            # Farmer KPI dashboard
│   │   │   │   ├── inventory.tsx        # Produce catalog manager
│   │   │   │   ├── orders.tsx           # Order fulfillment queue
│   │   │   │   ├── earnings.tsx         # Revenue & payout modal
│   │   │   │   ├── settings.tsx         # Farm profile & bank info
│   │   │   │   └── _layout.tsx
│   │   │   ├── add-product.tsx          # Add produce with camera/gallery picker
│   │   │   └── edit-product/[id].tsx    # Edit produce
│   │   ├── _layout.tsx                  # Root layout with Mode Switch Banner & Providers
│   │   └── index.tsx                    # Entry redirector
│   ├── src/
│   │   ├── stores/
│   │   │   ├── authStore.ts
│   │   │   ├── modeStore.ts             # Buyer vs Seller 1-tap state
│   │   │   ├── cartStore.ts
│   │   │   ├── productStore.ts
│   │   │   ├── orderStore.ts
│   │   │   ├── sellerOrderStore.ts
│   │   │   └── walletStore.ts
│   │   ├── services/
│   │   │   ├── api.ts                   # Mock/REST client with network latency simulation
│   │   │   └── storage.ts               # SecureStore & AsyncStorage persistence
│   │   └── components/
│   │       ├── ProductCard.tsx
│   │       ├── ModeToggle.tsx
│   │       ├── OrderStatusTimeline.tsx
│   │       └── FilterModal.tsx
│   ├── app.json
│   ├── package.json
│   ├── tsconfig.json
│   └── tailwind.config.js
│
├── farmermarket_rider/                  # Dedicated Delivery Courier Mobile App
│   ├── app/                             # Expo Router Navigation
│   │   ├── (auth)/
│   │   │   ├── login.tsx
│   │   │   ├── register.tsx
│   │   │   └── _layout.tsx
│   │   ├── (tabs)/
│   │   │   ├── index.tsx                # Available Order Pool & Radius Filter
│   │   │   ├── active.tsx               # Step-by-step active delivery task
│   │   │   ├── earnings.tsx             # Rider wallet & daily/weekly payout stats
│   │   │   ├── profile.tsx              # Vehicle specs, rating, on-duty toggle
│   │   │   └── _layout.tsx
│   │   ├── delivery/
│   │   │   ├── [id].tsx                 # Detailed delivery order details
│   │   │   └── pod-capture.tsx          # Proof of Delivery camera photo capture screen
│   │   ├── _layout.tsx                  # Root layout with On-Duty indicator & Toast
│   │   └── index.tsx                    # Entry redirector
│   ├── src/
│   │   ├── stores/
│   │   │   ├── riderAuthStore.ts
│   │   │   ├── riderDutyStore.ts        # On-Duty / Off-Duty state & geolocation
│   │   │   ├── deliveryPoolStore.ts     # Available & accepted jobs
│   │   │   └── riderWalletStore.ts
│   │   ├── services/
│   │   │   ├── riderApi.ts              # REST client + mock fallback
│   │   │   ├── mapsService.ts           # Apple/Google Maps deep-link URL generator
│   │   │   └── cameraService.ts         # expo-camera / expo-image-picker POD handler
│   │   └── components/
│   │       ├── DeliveryPoolCard.tsx
│   │       ├── DutyHeader.tsx
│   │       ├── ActiveDeliveryStepper.tsx
│   │       └── PODPhotoPreview.tsx
│   ├── app.json
│   ├── package.json
│   ├── tsconfig.json
│   └── tailwind.config.js
│
└── tests/                               # E2E Test Suite (Dual Track)
    ├── e2e_runner.ts                    # Automated E2E verification runner
    ├── tier1_feature_tests.ts           # ≥5 tests per feature (T1)
    ├── tier2_boundary_tests.ts          # Boundary & corner cases (T2)
    ├── tier3_combinatorial_tests.ts     # Cross-feature interactions (T3)
    └── tier4_workload_scenarios.ts      # Real-world end-to-end user journeys (T4)
```
