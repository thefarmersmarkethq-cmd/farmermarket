/**
 * Tier 2: Boundary & Edge Condition Tests
 * Comprehensive boundary, corner-case, and error-handling tests.
 */

import {
  createSuite,
  assert,
  assertEqual,
  assertNotEqual,
  assertDeepEqual,
  assertRoughlyEqual,
  assertGreaterThan,
  assertGreaterThanOrEqual,
  assertLessThan,
  assertBetween,
  assertIncludes,
  assertMatches,
  assertThrows,
} from './test_framework';

import {
  MockAuthService,
  MockProductCatalog,
  MockCartService,
  MockWalletService,
  MockOrderService,
  MockRiderLogisticsService,
} from './mock_domain';

import {
  formatKoboToNaira,
  formatNaira,
  parseNairaToKobo,
  parseKoboToNaira,
  calculateSubtotalKobo,
  calculateTotalKobo,
  calculateFarmerEarningsKobo,
  getDeliveryFeeKobo,
  validateTopUpAmount,
  DELIVERY_FEES_KOBO,
  DEFAULT_PLATFORM_FEE_PERCENT,
} from '../shared/utils/currency';
import {
  getAppleMapsUrl,
  getGoogleMapsUrl,
  getPhoneCallUrl,
} from '../shared/utils/navigation';
import {
  formatDate,
  formatDateTime,
  formatRelativeTime,
  formatHarvestFreshness,
  formatDeliveryETA,
} from '../shared/utils/date';

// ============================================================================
// SUITE: Monetary & Financial Boundary Tests
// ============================================================================
export const suiteTier2Monetary = createSuite(
  'Tier 2: Monetary & Financial Precision Boundaries',
  'Tier 2',
  'Zero, 1 kobo, negative values, fractional rounding, and high-volume limits'
);

suiteTier2Monetary.test('T2-MON-01: Zero Kobo formats correctly as ₦0.00 and ₦0 without decimals', () => {
  assertEqual(formatKoboToNaira(0), '₦0.00', '0 kobo with decimals');
  assertEqual(formatKoboToNaira(0, false), '₦0', '0 kobo without decimals');
  assertEqual(parseKoboToNaira(0), 0, 'Parse 0 kobo to 0 Naira');
});

suiteTier2Monetary.test('T2-MON-02: 1 Kobo (minimal unit) formats accurately as ₦0.01', () => {
  assertEqual(formatKoboToNaira(1), '₦0.01', '1 kobo formats to ₦0.01');
  assertEqual(parseNairaToKobo('₦0.01'), 1, 'Parse ₦0.01 to 1 kobo');
});

suiteTier2Monetary.test('T2-MON-03: Negative Kobo values format with leading minus sign', () => {
  assertEqual(formatKoboToNaira(-150000), '-₦1,500.00', '-150000 kobo formats to -₦1,500.00');
  assertEqual(formatNaira(-2500), '-₦2,500.00', '-2500 Naira formats to -₦2,500.00');
});

suiteTier2Monetary.test('T2-MON-04: Fractional Kobo rounding rounds to nearest integer Kobo', () => {
  assertEqual(parseNairaToKobo(1500.554), 150055, 'Rounds 1500.554 -> 150055 kobo');
  assertEqual(parseNairaToKobo(1500.556), 150056, 'Rounds 1500.556 -> 150056 kobo');
  assertEqual(parseNairaToKobo('1500.999'), 150100, 'Rounds string 1500.999 -> 150100 kobo');
});

suiteTier2Monetary.test('T2-MON-05: Massive monetary transactions (₦100,000,000.00 = 10 billion Kobo) maintain precision', () => {
  const massiveNaira = 100000000;
  const massiveKobo = parseNairaToKobo(massiveNaira); // 10,000,000,000 kobo
  assertEqual(massiveKobo, 10000000000, '10 billion kobo integer');
  assertEqual(formatKoboToNaira(massiveKobo), '₦100,000,000.00', 'Formatted 100M Naira');
  assertEqual(parseKoboToNaira(massiveKobo), 100000000, 'Back to 100M Naira');
});

suiteTier2Monetary.test('T2-MON-06: Null, undefined, and NaN inputs fallback safely to ₦0.00 without throwing', () => {
  assertEqual(formatKoboToNaira(null), '₦0.00', 'Null kobo');
  assertEqual(formatKoboToNaira(undefined), '₦0.00', 'Undefined kobo');
  assertEqual(formatKoboToNaira(NaN), '₦0.00', 'NaN kobo');
  assertEqual(parseNairaToKobo(null), 0, 'Parse null');
  assertEqual(parseNairaToKobo('invalid_text'), 0, 'Parse invalid text');
});

// ============================================================================
// SUITE: Stock & Inventory Depletion Boundaries
// ============================================================================
export const suiteTier2Stock = createSuite(
  'Tier 2: Stock & Inventory Depletion Boundaries',
  'Tier 2',
  'Stock zero boundaries, overselling prevention, and inventory rollback'
);

suiteTier2Stock.test('T2-STK-01: Ordering exact available stock depletes inventory to exactly 0', () => {
  const catalog = new MockProductCatalog();
  const product = catalog.getProductById('prod-003')!; // stock: 15
  assertEqual(product.stockQuantity, 15, 'Initial stock is 15');

  catalog.decrementStock('prod-003', 15);
  assertEqual(product.stockQuantity, 0, 'Stock reduced to exactly 0');
});

suiteTier2Stock.test('T2-STK-02: Ordering 1 unit beyond available stock is blocked with error', () => {
  const catalog = new MockProductCatalog();
  assertThrows(() => {
    catalog.decrementStock('prod-003', 16); // 16 > 15
  }, 'Insufficient stock for product', 'Throws on over-allocation');
  assertEqual(catalog.getProductById('prod-003')?.stockQuantity, 15, 'Stock remains unchanged after rejected attempt');
});

suiteTier2Stock.test('T2-STK-03: Multi-item cart decrement reserves stock across all items or fails cleanly', () => {
  const catalog = new MockProductCatalog();
  const cart = new MockCartService(catalog);

  cart.addItem('prod-001', 10);
  cart.addItem('prod-002', 10);

  assertEqual(catalog.getProductById('prod-001')!.stockQuantity, 45, 'Stock before order');
  assertEqual(catalog.getProductById('prod-002')!.stockQuantity, 20, 'Stock before order');

  const orderService = new MockOrderService(catalog, new MockWalletService(10000000));
  orderService.createOrder({
    customer: { id: 'usr-001', name: 'Buyer', email: 'b@test.ng', phone: '+2348011223344', role: 'customer' },
    cartItems: cart.getItems(),
    deliveryAddress: 'Lagos',
    deliveryType: 'standard',
    paymentMethod: 'wallet',
  });

  assertEqual(catalog.getProductById('prod-001')!.stockQuantity, 35, 'prod-001 stock decremented');
  assertEqual(catalog.getProductById('prod-002')!.stockQuantity, 10, 'prod-002 stock decremented');
});

suiteTier2Stock.test('T2-STK-04: Cancelled order restores exact reserved stock back to catalog', () => {
  const catalog = new MockProductCatalog();
  const orderService = new MockOrderService(catalog, new MockWalletService(10000000));

  const initialStock = catalog.getProductById('prod-001')!.stockQuantity; // 45
  const order = orderService.createOrder({
    customer: { id: 'usr-001', name: 'Buyer', email: 'b@test.ng', phone: '+2348011223344', role: 'customer' },
    cartItems: [{ product: catalog.getProductById('prod-001')!, quantity: 15 }],
    deliveryAddress: 'Lagos',
    deliveryType: 'standard',
    paymentMethod: 'wallet',
  });

  assertEqual(catalog.getProductById('prod-001')!.stockQuantity, 30, 'Stock decremented to 30');
  orderService.farmerRejectOrder(order.id, 'Weather disruption');
  assertEqual(catalog.getProductById('prod-001')!.stockQuantity, 45, 'Stock restored to exact 45');
});

// ============================================================================
// SUITE: Phone Number & Contact Validation Boundaries
// ============================================================================
export const suiteTier2Phone = createSuite(
  'Tier 2: Phone & Contact Sanitization Boundaries',
  'Tier 2',
  'Nigerian prefix patterns (+234, 080, 090), symbol stripping, and tel: linking'
);

suiteTier2Phone.test('T2-PHN-01: International Nigerian format (+2348012345678) cleans and formats', () => {
  const phone = '+234 801 234 5678';
  assertEqual(getPhoneCallUrl(phone), 'tel:+2348012345678', 'Cleaned tel link with +234');
});

suiteTier2Phone.test('T2-PHN-02: Local Nigerian format with leading zero (08023456789) formats properly', () => {
  const phone = '0802-345-6789';
  assertEqual(getPhoneCallUrl(phone), 'tel:08023456789', 'Cleaned tel link with 080');
});

suiteTier2Phone.test('T2-PHN-03: Phone strings with alphabetic text are stripped of invalid letters', () => {
  const phone = '+234 (0) 803 FARMERS';
  const dialer = getPhoneCallUrl(phone);
  assertEqual(dialer, 'tel:+2340803', 'Strips FARMERS letters');
});

suiteTier2Phone.test('T2-PHN-04: Empty or null phone inputs generate empty dialer URL safely', () => {
  assertEqual(getPhoneCallUrl(''), '', 'Empty string');
  assertEqual(getPhoneCallUrl(null as any), '', 'Null input');
});

// ============================================================================
// SUITE: Cart & Checkout Boundaries
// ============================================================================
export const suiteTier2Cart = createSuite(
  'Tier 2: Cart & Checkout Boundaries',
  'Tier 2',
  'Empty cart checkout attempts, missing delivery addresses, and discount overflows'
);

suiteTier2Cart.test('T2-CRT-01: Attempting to create order with empty cart throws validation error', () => {
  const catalog = new MockProductCatalog();
  const orderService = new MockOrderService(catalog, new MockWalletService(1000000));

  assertThrows(() => {
    orderService.createOrder({
      customer: { id: 'usr-001', name: 'Buyer', email: 'b@test.ng', phone: '+2348011223344', role: 'customer' },
      cartItems: [],
      deliveryAddress: '12 Victoria Island',
      deliveryType: 'standard',
      paymentMethod: 'wallet',
    });
  }, 'Cannot create order with an empty cart', 'Throws on empty cart');
});

suiteTier2Cart.test('T2-CRT-02: Attempting to checkout without delivery address throws validation error', () => {
  const catalog = new MockProductCatalog();
  const orderService = new MockOrderService(catalog, new MockWalletService(1000000));

  assertThrows(() => {
    orderService.createOrder({
      customer: { id: 'usr-001', name: 'Buyer', email: 'b@test.ng', phone: '+2348011223344', role: 'customer' },
      cartItems: [{ product: catalog.getProductById('prod-001')!, quantity: 1 }],
      deliveryAddress: '   ', // whitespace only
      deliveryType: 'standard',
      paymentMethod: 'wallet',
    });
  }, 'Delivery address is required', 'Throws on missing address');
});

suiteTier2Cart.test('T2-CRT-03: Subtotal of empty cart returns 0 Kobo', () => {
  assertEqual(calculateSubtotalKobo([]), 0, 'Empty items array returns 0 kobo');
  assertEqual(calculateSubtotalKobo(null as any), 0, 'Null items returns 0 kobo');
});

suiteTier2Cart.test('T2-CRT-04: Total calculation when discount exceeds subtotal clamps total to 0 Kobo', () => {
  const subtotal = 100000; // ₦1,000.00
  const delivery = 85000; // ₦850.00
  const massiveDiscount = 500000; // ₦5,000.00 promo

  const total = calculateTotalKobo(subtotal, delivery, massiveDiscount);
  assertEqual(total, 0, 'Total is clamped to 0 kobo, never negative');
});

// ============================================================================
// SUITE: Rider Geofencing & State Machine Guard Boundaries
// ============================================================================
export const suiteTier2Rider = createSuite(
  'Tier 2: Rider Geofencing & State Machine Guards',
  'Tier 2',
  'Radius boundaries, duplicate claim prevention, and invalid state transitions'
);

suiteTier2Rider.test('T2-RDR-01: Distance between identical coordinates is exactly 0.00 km', () => {
  const rider = new MockRiderLogisticsService(new MockOrderService(new MockProductCatalog(), new MockWalletService()), new MockWalletService());
  const dist = rider.calculateDistanceKm(6.5244, 3.3792, 6.5244, 3.3792);
  assertEqual(dist, 0, 'Distance is 0.00 km');
});

suiteTier2Rider.test('T2-RDR-02: Micro radius filter (0.01 km) excludes distant orders', () => {
  const catalog = new MockProductCatalog();
  const orderService = new MockOrderService(catalog, new MockWalletService(1000000));
  const rider = new MockRiderLogisticsService(orderService, new MockWalletService(0));

  const order = orderService.createOrder({
    customer: { id: 'usr-001', name: 'Buyer', email: 'b@test.ng', phone: '+2348011223344', role: 'customer' },
    cartItems: [{ product: catalog.getProductById('prod-001')!, quantity: 1 }],
    deliveryAddress: 'Lagos',
    deliveryType: 'standard',
    paymentMethod: 'wallet',
  });
  orderService.farmerAcceptOrder(order.id);
  orderService.farmerMarkPacked(order.id);

  const pool = rider.getAvailableDeliveryPool(0.01);
  assertEqual(pool.length, 0, '0 orders within 10 meters');
});

suiteTier2Rider.test('T2-RDR-03: Attempting to accept an already accepted offer throws duplicate error', () => {
  const catalog = new MockProductCatalog();
  const orderService = new MockOrderService(catalog, new MockWalletService(1000000));
  const rider1 = new MockRiderLogisticsService(orderService, new MockWalletService(0));
  const rider2 = new MockRiderLogisticsService(orderService, new MockWalletService(0));

  const order = orderService.createOrder({
    customer: { id: 'usr-001', name: 'Buyer', email: 'b@test.ng', phone: '+2348011223344', role: 'customer' },
    cartItems: [{ product: catalog.getProductById('prod-001')!, quantity: 1 }],
    deliveryAddress: 'Lagos',
    deliveryType: 'standard',
    paymentMethod: 'wallet',
  });
  orderService.farmerAcceptOrder(order.id);
  orderService.farmerMarkPacked(order.id);

  rider1.acceptOffer(order.id);

  assertThrows(() => {
    rider2.acceptOffer(order.id);
  }, 'Delivery offer already accepted by another rider', 'Prevents race condition duplicate claims');
});

suiteTier2Rider.test('T2-RDR-04: Cannot skip steps in delivery state machine (accepted -> complete)', () => {
  const catalog = new MockProductCatalog();
  const orderService = new MockOrderService(catalog, new MockWalletService(1000000));
  const rider = new MockRiderLogisticsService(orderService, new MockWalletService(0));

  const order = orderService.createOrder({
    customer: { id: 'usr-001', name: 'Buyer', email: 'b@test.ng', phone: '+2348011223344', role: 'customer' },
    cartItems: [{ product: catalog.getProductById('prod-001')!, quantity: 1 }],
    deliveryAddress: 'Lagos',
    deliveryType: 'standard',
    paymentMethod: 'wallet',
  });
  orderService.farmerAcceptOrder(order.id);
  orderService.farmerMarkPacked(order.id);

  rider.acceptOffer(order.id);

  assertThrows(() => {
    rider.completeDelivery({ imageUrl: 'https://example.com/pod.jpg', recipientName: 'Buyer' });
  }, 'Must arrive at customer location before completing delivery', 'Blocks skipping to complete');
});
