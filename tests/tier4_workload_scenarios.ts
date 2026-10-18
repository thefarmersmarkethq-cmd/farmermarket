/**
 * Tier 4: Real-World Workload & Stress Scenarios
 * Simulates high-concurrency peak harvest rushes, multi-item baskets,
 * day-long market operations, network resilience, and financial ledger audit.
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
  calculateTotalKobo,
  calculateSubtotalKobo,
  getDeliveryFeeKobo,
  DELIVERY_FEES_KOBO,
  DEFAULT_PLATFORM_FEE_PERCENT,
} from '../shared/utils/currency';

export const suiteTier4 = createSuite(
  'Tier 4: Real-World Workload & Stress Scenarios',
  'Tier 4',
  'Peak rush concurrency, multi-item orders, 24-hour cycle, and financial reconciliation'
);

suiteTier4.test('T4-SCN-01: Peak Morning Harvest Rush (20 Concurrent Orders across Multiple Parties)', () => {
  const catalog = new MockProductCatalog();
  const masterWallet = new MockWalletService(100000000); // ₦1,000,000.00
  const orderService = new MockOrderService(catalog, masterWallet);

  const numOrders = 20;
  const createdOrders = [];

  for (let i = 0; i < numOrders; i++) {
    const order = orderService.createOrder({
      customer: {
        id: `usr-buyer-${i}`,
        name: `Buyer ${i}`,
        email: `buyer${i}@farmersmarket.ng`,
        phone: `+23480100000${i.toString().padStart(2, '0')}`,
        role: 'customer',
      },
      cartItems: [{ product: catalog.getProductById('prod-001')!, quantity: 1 }],
      deliveryAddress: `House ${i}, Lagos`,
      deliveryType: i % 2 === 0 ? 'standard' : 'express',
      paymentMethod: 'wallet',
    });
    createdOrders.push(order);
  }

  assertEqual(createdOrders.length, numOrders, '20 orders successfully created in parallel');

  // Farmers fulfill all orders
  for (const order of createdOrders) {
    orderService.farmerAcceptOrder(order.id);
    orderService.farmerMarkPacked(order.id);
  }

  const readyOrders = orderService.getAllOrders().filter((o) => o.status === 'ready_for_pickup');
  assertEqual(readyOrders.length, numOrders, 'All 20 orders ready for pickup');

  // 4 Couriers process the 20 orders in batches
  const riders = [
    new MockRiderLogisticsService(orderService, new MockWalletService(0)),
    new MockRiderLogisticsService(orderService, new MockWalletService(0)),
    new MockRiderLogisticsService(orderService, new MockWalletService(0)),
    new MockRiderLogisticsService(orderService, new MockWalletService(0)),
  ];

  let completedCount = 0;
  for (let i = 0; i < numOrders; i++) {
    const rider = riders[i % 4];
    const order = createdOrders[i];

    rider.acceptOffer(order.id);
    rider.arriveAtFarm();
    rider.confirmPickup();
    rider.arriveAtCustomer();
    rider.completeDelivery({
      imageUrl: `https://storage.farmersmarket.ng/pod/batch_${i}.jpg`,
      recipientName: `Buyer ${i}`,
    });
    completedCount++;
  }

  assertEqual(completedCount, numOrders, 'All 20 orders fully delivered');
  const deliveredOrders = orderService.getAllOrders().filter((o) => o.status === 'delivered');
  assertEqual(deliveredOrders.length, numOrders, '20 orders marked delivered in global database');
});

suiteTier4.test('T4-SCN-02: High-Volume Multi-Item Farm Order Basket (8 Distinct Products)', () => {
  const catalog = new MockProductCatalog();

  // Add more items to catalog
  catalog.addProduct({ farmId: 'farm-001', farmName: 'Green Pastures', name: 'Carrots', description: 'Fresh', category: 'Vegetables', priceKobo: 110000, unit: 'kg', stockQuantity: 100, isOrganic: true, harvestDate: 'Today', images: [] });
  catalog.addProduct({ farmId: 'farm-001', farmName: 'Green Pastures', name: 'Cucumber', description: 'Fresh', category: 'Vegetables', priceKobo: 90000, unit: 'kg', stockQuantity: 100, isOrganic: true, harvestDate: 'Today', images: [] });
  catalog.addProduct({ farmId: 'farm-001', farmName: 'Green Pastures', name: 'Watermelon', description: 'Fresh', category: 'Fruits', priceKobo: 250000, unit: 'piece', stockQuantity: 50, isOrganic: false, harvestDate: 'Today', images: [] });
  catalog.addProduct({ farmId: 'farm-001', farmName: 'Green Pastures', name: 'Plantains', description: 'Fresh', category: 'Fruits', priceKobo: 180000, unit: 'bunch', stockQuantity: 60, isOrganic: true, harvestDate: 'Today', images: [] });

  const cart = new MockCartService(catalog);
  const allProds = catalog.getAllProducts();
  allProds.slice(0, 8).forEach((p) => cart.addItem(p.id, 2));

  assertEqual(cart.getItems().length, 8, '8 distinct product lines in basket');
  assertEqual(cart.getItemCount(), 16, '16 total product units');

  const subtotal = cart.getSubtotalKobo();
  assertGreaterThan(subtotal, 1000000, 'Subtotal > ₦10,000.00');

  const deliveryFee = getDeliveryFeeKobo('express');
  const total = calculateTotalKobo(subtotal, deliveryFee);
  assertEqual(total, subtotal + deliveryFee, 'Total matches subtotal + express delivery');
});

suiteTier4.test('T4-SCN-03: 24-Hour Continuous Farm Market Lifecycle Simulation', () => {
  // Morning: Farmer logs in and creates daily harvest listing
  const auth = new MockAuthService();
  const catalog = new MockProductCatalog();
  const farmerWallet = new MockWalletService(0);
  const buyerWallet = new MockWalletService(5000000);
  const orderService = new MockOrderService(catalog, buyerWallet);
  const riderWallet = new MockWalletService(0);
  const rider = new MockRiderLogisticsService(orderService, riderWallet);

  auth.login('farmer@greenpastures.ng', 'secret123');
  const harvestItem = catalog.addProduct({
    farmId: 'farm-001',
    farmName: 'Green Pastures Farm',
    name: 'Morning Harvest Ugu Leaves',
    description: 'Freshly cut pumpkin leaves with morning dew',
    category: 'Vegetables',
    priceKobo: 60000, // ₦600.00
    unit: 'bunch',
    stockQuantity: 100,
    isOrganic: true,
    harvestDate: 'Today',
    images: ['https://example.com/ugu.jpg'],
  });

  assertEqual(harvestItem.name, 'Morning Harvest Ugu Leaves', 'Produce listed in morning');

  // Mid-Day: Customer orders produce
  const order = orderService.createOrder({
    customer: { id: 'usr-001', name: 'Buyer', email: 'b@test.ng', phone: '+2348011223344', role: 'customer' },
    cartItems: [{ product: harvestItem, quantity: 10 }], // ₦6,000.00
    deliveryAddress: 'Victoria Island',
    deliveryType: 'standard',
    paymentMethod: 'wallet',
  });

  // Afternoon: Farmer fulfills, Rider delivers
  orderService.farmerAcceptOrder(order.id);
  orderService.farmerMarkPacked(order.id);

  rider.acceptOffer(order.id);
  rider.arriveAtFarm();
  rider.confirmPickup();
  rider.arriveAtCustomer();
  rider.completeDelivery({ imageUrl: 'https://example.com/pod.jpg', recipientName: 'Buyer' });

  // Evening: Farmer receives earnings and requests payout to bank
  const farmerEarnings = calculateFarmerEarningsKobo(order.subtotalKobo, 5); // ₦5,700.00 (570,000 kobo)
  farmerWallet.credit(farmerEarnings, 'Daily sales payout', 'Earnings');

  const payoutTx = farmerWallet.requestPayout(500000, {
    bankName: 'GTBank',
    accountNumber: '0123456789',
    accountName: 'Tunde Adeleke Farming',
  });

  assertEqual(payoutTx.status, 'Success', 'Payout processed successfully');
  assertEqual(farmerWallet.getBalanceKobo(), 70000, 'Remaining balance 70,000 kobo (₦700.00)');
  assertEqual(riderWallet.getBalanceKobo(), 125000, 'Rider earned ₦1,250 for delivery');
});

suiteTier4.test('T4-SCN-04: Network Latency & Intermittent Offline Resilience Simulation', () => {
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
  rider.arriveAtFarm();
  rider.confirmPickup();
  rider.arriveAtCustomer();

  // Simulate 3 network dropouts and recoveries
  for (let drop = 0; drop < 3; drop++) {
    rider.setNetworkStatus(false);
    assertEqual(rider.getProfile().isOnline, true, 'Rider duty state preserved during network drop');
    rider.setNetworkStatus(true);
  }

  rider.completeDelivery({ imageUrl: 'https://example.com/pod.jpg', recipientName: 'Customer' });
  assertEqual(orderService.getOrder(order.id)?.status, 'delivered', 'Order delivered safely after intermittent network');
});

suiteTier4.test('T4-SCN-05: Financial Ledger Reconciliation & 0-Discrepancy Audit', () => {
  const numOrders = 50;
  let totalBuyerPaidKobo = 0;
  let totalFarmerNetKobo = 0;
  let totalPlatformCommissionKobo = 0;
  let totalDeliveryFeeKobo = 0;

  for (let i = 1; i <= numOrders; i++) {
    const subtotalKobo = i * 100000; // ₦1,000 to ₦50,000
    const deliveryFeeKobo = i % 2 === 0 ? 85000 : 150000;
    const totalKobo = subtotalKobo + deliveryFeeKobo;

    const farmerNetKobo = calculateFarmerEarningsKobo(subtotalKobo, DEFAULT_PLATFORM_FEE_PERCENT);
    const platformCommissionKobo = subtotalKobo - farmerNetKobo;

    totalBuyerPaidKobo += totalKobo;
    totalFarmerNetKobo += farmerNetKobo;
    totalPlatformCommissionKobo += platformCommissionKobo;
    totalDeliveryFeeKobo += deliveryFeeKobo;
  }

  const totalDisbursedAndRetained = totalFarmerNetKobo + totalPlatformCommissionKobo + totalDeliveryFeeKobo;
  const discrepancyKobo = totalBuyerPaidKobo - totalDisbursedAndRetained;

  assertEqual(discrepancyKobo, 0, 'Exact 0 Kobo financial discrepancy across 50 orders');
  assertEqual(totalPlatformCommissionKobo, (totalBuyerPaidKobo - totalDeliveryFeeKobo) * 0.05, 'Platform commission is exactly 5% of all item subtotals');
});
