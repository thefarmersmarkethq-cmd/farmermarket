/**
 * Tier 3: Combinatorial & Cross-Feature Integration Tests
 * Validates complex multi-party state transitions and pairwise feature interactions:
 * Buyer <-> Farmer <-> Rider <-> Wallet <-> State Sync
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
  calculateFarmerEarningsKobo,
  DELIVERY_FEES_KOBO,
} from '../shared/utils/currency';

export const suiteTier3 = createSuite(
  'Tier 3: Combinatorial & Cross-Feature Integration Tests',
  'Tier 3',
  'End-to-end multi-party interaction workflows across Buyer, Farmer, and Rider'
);

suiteTier3.test('T3-COMBO-01: Full Multi-Party E2E Order-to-Delivery-to-Payout Lifecycle', () => {
  // 1. Initialize ecosystem
  const auth = new MockAuthService();
  const catalog = new MockProductCatalog();
  const buyerWallet = new MockWalletService(0);
  const farmerWallet = new MockWalletService(0);
  const riderWallet = new MockWalletService(0);
  const orderService = new MockOrderService(catalog, buyerWallet);
  const riderLogistics = new MockRiderLogisticsService(orderService, riderWallet);

  // 2. Buyer tops up wallet
  buyerWallet.topUp(10000, 'pstk_topup_10k');
  assertEqual(buyerWallet.getBalanceKobo(), 1000000, 'Buyer has ₦10,000 in wallet');

  // 3. Buyer builds cart (2x Tomatoes @ ₦1,500 = ₦3,000 + 1x Rodo @ ₦800 = ₦800 -> Subtotal = ₦3,800)
  const cart = new MockCartService(catalog);
  cart.addItem('prod-001', 2);
  cart.addItem('prod-002', 1);
  assertEqual(cart.getSubtotalKobo(), 380000, 'Subtotal is 380,000 kobo (₦3,800.00)');

  // 4. Buyer checks out with Express Delivery (150,000 kobo) -> Total = 530,000 kobo (₦5,300.00)
  const buyerUser = auth.login('buyer@farmersmarket.ng', 'secret123').user;
  const order = orderService.createOrder({
    customer: buyerUser,
    cartItems: cart.getItems(),
    deliveryAddress: 'Plot 14 Admiralty Way, Lekki Phase 1, Lagos',
    deliveryType: 'express',
    paymentMethod: 'wallet',
  });

  assertEqual(order.status, 'pending', 'Order is created in pending status');
  assertEqual(order.totalKobo, 530000, 'Total is 530,000 kobo');
  assertEqual(buyerWallet.getBalanceKobo(), 470000, 'Buyer wallet deducted: 1M - 530k = 470,000 kobo (₦4,700.00)');

  // 5. Farmer views fulfillment queue and accepts order
  const farmOrders = orderService.getOrdersByFarm('farm-001');
  assertEqual(farmOrders.length, 1, 'Farmer sees 1 incoming order');
  orderService.farmerAcceptOrder(order.id);
  assertEqual(orderService.getOrder(order.id)?.status, 'processing', 'Order status moved to processing');

  // 6. Farmer packs order and marks ready for pickup
  orderService.farmerMarkPacked(order.id);
  assertEqual(orderService.getOrder(order.id)?.status, 'ready_for_pickup', 'Order status moved to ready_for_pickup');

  // 7. Rider views pool, sees delivery offer with ₦1,250 compensation, and accepts offer
  const pool = riderLogistics.getAvailableDeliveryPool(100);
  assertEqual(pool.length, 1, 'Rider sees 1 ready order in pool');
  assertEqual(pool[0].payoutKobo, 125000, 'Compensation preview is 125,000 kobo (₦1,250.00)');

  const task = riderLogistics.acceptOffer(order.id);
  assertEqual(task.status, 'accepted', 'Rider accepted task');

  // 8. Rider arrives at farm and confirms produce pickup
  riderLogistics.arriveAtFarm();
  riderLogistics.confirmPickup();
  assertEqual(orderService.getOrder(order.id)?.status, 'in_transit', 'Global order status moved to in_transit');
  assertEqual(orderService.getOrder(order.id)?.assignedRiderName, 'Chidi Okafor', 'Assigned rider name visible to buyer');

  // 9. Rider arrives at customer and completes delivery with POD
  riderLogistics.arriveAtCustomer();
  riderLogistics.completeDelivery({
    imageUrl: 'https://storage.farmersmarket.ng/pod/order_live_001.jpg',
    recipientName: 'Amina Bello',
    notes: 'Received in good condition at gate',
  });

  assertEqual(orderService.getOrder(order.id)?.status, 'delivered', 'Order status is now delivered');
  assertEqual(orderService.getOrder(order.id)?.proofOfDeliveryUrl, 'https://storage.farmersmarket.ng/pod/order_live_001.jpg', 'POD attached to order');

  // 10. Rider wallet credited automatically with ₦1,250
  assertEqual(riderWallet.getBalanceKobo(), 125000, 'Rider wallet credited with 125,000 kobo');

  // 11. Farmer earnings credited (Subtotal 380,000 minus 5% platform fee = 361,000 kobo = ₦3,610.00)
  const farmerNetEarningsKobo = calculateFarmerEarningsKobo(order.subtotalKobo, 5);
  assertEqual(farmerNetEarningsKobo, 361000, 'Farmer net earnings is 361,000 kobo');
  farmerWallet.credit(farmerNetEarningsKobo, `Payout for order ${order.id}`, 'Earnings');
  assertEqual(farmerWallet.getBalanceKobo(), 361000, 'Farmer wallet balance updated');
});

suiteTier3.test('T3-COMBO-02: Paystack Checkout -> Farmer Rejection -> Customer Wallet Refund Workflow', () => {
  const catalog = new MockProductCatalog();
  const buyerWallet = new MockWalletService(0);
  const orderService = new MockOrderService(catalog, buyerWallet);

  const initialStock = catalog.getProductById('prod-001')!.stockQuantity;

  // Buyer places order
  const order = orderService.createOrder({
    customer: { id: 'usr-buyer-001', name: 'Buyer', email: 'b@test.ng', phone: '+2348011223344', role: 'customer' },
    cartItems: [{ product: catalog.getProductById('prod-001')!, quantity: 4 }],
    deliveryAddress: 'Victoria Island',
    deliveryType: 'standard',
    paymentMethod: 'paystack',
  });

  assertEqual(order.paymentStatus, 'paid', 'Paystack payment succeeded');
  assertEqual(catalog.getProductById('prod-001')!.stockQuantity, initialStock - 4, 'Stock reserved');

  // Farmer rejects order due to harvest shortage
  orderService.farmerRejectOrder(order.id, 'Harvest damaged by heavy rain');

  assertEqual(order.status, 'cancelled', 'Order cancelled');
  assertEqual(order.paymentStatus, 'refunded', 'Payment marked refunded');
  assertEqual(catalog.getProductById('prod-001')!.stockQuantity, initialStock, 'Stock fully restored');
  assertEqual(buyerWallet.getBalanceKobo(), order.totalKobo, 'Buyer wallet credited with full refund');

  const refundTx = buyerWallet.getTransactions()[0];
  assertEqual(refundTx.type, 'Refund', 'Transaction type is Refund');
});

suiteTier3.test('T3-COMBO-03: Mode Switcher State Integrity during Active Operations', () => {
  const auth = new MockAuthService();
  const catalog = new MockProductCatalog();
  const cart = new MockCartService(catalog);

  auth.login('farmer@greenpastures.ng', 'secret123');
  assertEqual(auth.getMode(), 'seller', 'Initial mode seller');

  // Switch to buyer mode to shop
  auth.setMode('buyer');
  cart.addItem('prod-001', 3);
  assertEqual(cart.getItemCount(), 3, 'Cart has 3 items');

  // Switch to seller mode to manage farm
  auth.setMode('seller');
  const added = catalog.addProduct({
    farmId: 'farm-001',
    farmName: 'Green Pastures',
    name: 'Fresh Okra',
    description: 'Tender baby okra',
    category: 'Vegetables',
    priceKobo: 70000,
    unit: 'basket',
    stockQuantity: 40,
    isOrganic: true,
    harvestDate: 'Today',
    images: ['https://example.com/okra.jpg'],
  });
  assertEqual(added.name, 'Fresh Okra', 'Seller added product');

  // Switch back to buyer mode
  auth.setMode('buyer');
  assertEqual(cart.getItemCount(), 3, 'Cart items perfectly preserved');
  assertEqual(catalog.getProductById(added.id)?.name, 'Fresh Okra', 'Newly added product visible in catalog');
});

suiteTier3.test('T3-COMBO-04: Rider Disconnection & Offline Reconnect Sync', () => {
  const catalog = new MockProductCatalog();
  const orderService = new MockOrderService(catalog, new MockWalletService(1000000));
  const riderWallet = new MockWalletService(0);
  const rider = new MockRiderLogisticsService(orderService, riderWallet);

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
  rider.arriveAtFarm();
  rider.confirmPickup();
  rider.arriveAtCustomer();

  // Network drops
  rider.setNetworkStatus(false);
  rider.completeDelivery({ imageUrl: 'https://example.com/pod.jpg', recipientName: 'Customer' });
  assertEqual(rider.getOfflineQueueLength(), 1, 'Delivery action queued offline');

  // Network reconnects
  rider.setNetworkStatus(true);
  assertEqual(rider.getOfflineQueueLength(), 0, 'Offline action flushed');
  assertEqual(orderService.getOrder(order.id)?.status, 'delivered', 'Order status synchronized to delivered');
  assertEqual(riderWallet.getBalanceKobo(), 125000, 'Rider wallet credited');
});

suiteTier3.test('T3-COMBO-05: Concurrent Multi-Courier Race Condition on High-Value Delivery Offer', () => {
  const catalog = new MockProductCatalog();
  const orderService = new MockOrderService(catalog, new MockWalletService(1000000));
  const rider1 = new MockRiderLogisticsService(orderService, new MockWalletService(0));
  const rider2 = new MockRiderLogisticsService(orderService, new MockWalletService(0));
  const rider3 = new MockRiderLogisticsService(orderService, new MockWalletService(0));

  const order = orderService.createOrder({
    customer: { id: 'usr-001', name: 'Buyer', email: 'b@test.ng', phone: '+2348011223344', role: 'customer' },
    cartItems: [{ product: catalog.getProductById('prod-001')!, quantity: 1 }],
    deliveryAddress: 'Lagos',
    deliveryType: 'standard',
    paymentMethod: 'wallet',
  });
  orderService.farmerAcceptOrder(order.id);
  orderService.farmerMarkPacked(order.id);

  // Rider 1 claims offer first
  const task1 = rider1.acceptOffer(order.id);
  assertEqual(task1.status, 'accepted', 'Rider 1 successfully claimed offer');

  // Rider 2 and Rider 3 attempt to claim same offer
  assertThrows(() => {
    rider2.acceptOffer(order.id);
  }, 'Delivery offer already accepted by another rider', 'Rider 2 rejected with conflict');

  assertThrows(() => {
    rider3.acceptOffer(order.id);
  }, 'Delivery offer already accepted by another rider', 'Rider 3 rejected with conflict');

  assertEqual(order.assignedRiderId, rider1.getProfile().id, 'Order definitively assigned to Rider 1');
});
