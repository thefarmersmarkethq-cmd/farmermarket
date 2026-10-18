/**
 * Farmers Market Domain Mock & State Machine Engine
 * Faithfully implements the domain rules, state machines, financial calculations,
 * and business validations according to PROJECT.md and shared libraries.
 */

import {
  User,
  UserRole,
  AppMode,
  Product,
  CartItem,
  Order,
  OrderStatus,
  PaymentMethod,
  RiderProfile,
  DeliveryTask,
  DeliveryTaskStatus,
  Transaction,
  FarmProfile,
  ProofOfDeliveryPayload,
} from '../shared/types/models';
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
  LocationDestination,
} from '../shared/utils/navigation';
import {
  formatDate,
  formatDateTime,
  formatRelativeTime,
  formatHarvestFreshness,
  formatDeliveryETA,
} from '../shared/utils/date';
import { colors, statusColors } from '../shared/theme/colors';

// ============================================================================
// 1. AUTH & SESSION MANAGER
// ============================================================================

export interface AuthState {
  currentUser: User | null;
  token: string | null;
  mode: AppMode;
  savedAddresses: string[];
}

export class MockAuthService {
  private state: AuthState = {
    currentUser: null,
    token: null,
    mode: 'buyer',
    savedAddresses: ['12 Victoria Island, Lagos', '45 Lekki Phase 1, Lagos'],
  };

  private usersDatabase: Map<string, { user: User; passwordHash: string }> = new Map();

  constructor() {
    this.seedDefaultUsers();
  }

  private seedDefaultUsers() {
    // Customer
    this.usersDatabase.set('buyer@farmersmarket.ng', {
      user: {
        id: 'usr-buyer-001',
        name: 'Amina Bello',
        email: 'buyer@farmersmarket.ng',
        phone: '+2348012345678',
        role: 'customer',
        roles: ['customer'],
        deliveryAddress: '12 Victoria Island, Lagos',
        isVerified: true,
      },
      passwordHash: 'secret123',
    });

    // Dual-Role Farmer / Buyer
    this.usersDatabase.set('farmer@greenpastures.ng', {
      user: {
        id: 'usr-farmer-001',
        name: 'Tunde Adeleke',
        email: 'farmer@greenpastures.ng',
        phone: '+2348023456789',
        role: 'vendor',
        roles: ['customer', 'vendor'],
        farmId: 'farm-001',
        deliveryAddress: 'Green Pastures Farm, Epe, Lagos',
        isVerified: true,
      },
      passwordHash: 'secret123',
    });

    // Rider / Courier
    this.usersDatabase.set('rider@swiftlogistics.ng', {
      user: {
        id: 'usr-rider-001',
        name: 'Chidi Okafor',
        email: 'rider@swiftlogistics.ng',
        phone: '+2348034567890',
        role: 'rider',
        roles: ['rider'],
        riderId: 'rider-001',
        isVerified: true,
      },
      passwordHash: 'secret123',
    });
  }

  login(email: string, password: string): { user: User; token: string } {
    if (!email || !password) {
      throw new Error('Email and password are required');
    }
    const record = this.usersDatabase.get(email.toLowerCase().trim());
    if (!record || record.passwordHash !== password) {
      throw new Error('Invalid email or password');
    }
    const token = `jwt_mock_${Buffer.from(record.user.id + ':' + Date.now()).toString('base64')}`;
    this.state.currentUser = record.user;
    this.state.token = token;
    this.state.mode = record.user.role === 'vendor' ? 'seller' : 'buyer';
    return { user: record.user, token };
  }

  register(payload: {
    name: string;
    email: string;
    phone: string;
    password: string;
    role: UserRole;
    farmName?: string;
  }): { user: User; token: string } {
    const emailKey = payload.email.toLowerCase().trim();
    if (this.usersDatabase.has(emailKey)) {
      throw new Error('User with this email already exists');
    }
    if (!payload.phone.match(/^\+?[0-9]{10,14}$/)) {
      throw new Error('Invalid phone number format');
    }

    const newUser: User = {
      id: `usr-${Date.now()}`,
      name: payload.name,
      email: payload.email,
      phone: payload.phone,
      role: payload.role,
      roles: payload.role === 'vendor' ? ['customer', 'vendor'] : [payload.role],
      farmId: payload.role === 'vendor' ? `farm-${Date.now()}` : undefined,
      isVerified: false,
    };

    this.usersDatabase.set(emailKey, {
      user: newUser,
      passwordHash: payload.password,
    });

    const token = `jwt_mock_${Buffer.from(newUser.id + ':' + Date.now()).toString('base64')}`;
    this.state.currentUser = newUser;
    this.state.token = token;
    this.state.mode = payload.role === 'vendor' ? 'seller' : 'buyer';
    return { user: newUser, token };
  }

  logout(): void {
    this.state.currentUser = null;
    this.state.token = null;
    this.state.mode = 'buyer';
  }

  getCurrentUser(): User | null {
    return this.state.currentUser;
  }

  getToken(): string | null {
    return this.state.token;
  }

  isAuthenticated(): boolean {
    return !!this.state.token && !!this.state.currentUser;
  }

  setMode(mode: AppMode): AppMode {
    if (mode === 'seller' && this.state.currentUser?.role !== 'vendor') {
      // Auto-assign dual vendor role if allowed or upgrade
      if (this.state.currentUser) {
        this.state.currentUser.role = 'vendor';
        this.state.currentUser.farmId = this.state.currentUser.farmId || `farm-${this.state.currentUser.id}`;
      }
    }
    this.state.mode = mode;
    return this.state.mode;
  }

  getMode(): AppMode {
    return this.state.mode;
  }

  getSavedAddresses(): string[] {
    return [...this.state.savedAddresses];
  }

  addSavedAddress(address: string): void {
    if (address && !this.state.savedAddresses.includes(address)) {
      this.state.savedAddresses.push(address);
    }
  }
}

// ============================================================================
// 2. PRODUCT & INVENTORY STORE
// ============================================================================

export class MockProductCatalog {
  private products: Map<string, Product> = new Map();

  constructor() {
    this.seedDefaultProducts();
  }

  private seedDefaultProducts() {
    const seedList: Product[] = [
      {
        id: 'prod-001',
        farmId: 'farm-001',
        farmName: 'Green Pastures Farm',
        name: 'Fresh Roma Tomatoes',
        description: 'Vine-ripened organic tomatoes packed with rich flavor.',
        category: 'Vegetables',
        priceKobo: 150000, // ₦1,500.00
        unit: 'kg',
        stockQuantity: 45,
        isOrganic: true,
        harvestDate: 'Today',
        images: ['https://example.com/tomatoes.jpg'],
        rating: 4.9,
        reviewCount: 38,
      },
      {
        id: 'prod-002',
        farmId: 'farm-001',
        farmName: 'Green Pastures Farm',
        name: 'Organic Habanero Peppers (Rodo)',
        description: 'Extra fiery and aromatic scotch bonnet rodo peppers.',
        category: 'Vegetables',
        priceKobo: 80000, // ₦800.00
        unit: 'basket',
        stockQuantity: 20,
        isOrganic: true,
        harvestDate: 'Today',
        images: ['https://example.com/rodo.jpg'],
        rating: 4.8,
        reviewCount: 22,
      },
      {
        id: 'prod-003',
        farmId: 'farm-002',
        farmName: 'Sunrise Agro Estate',
        name: 'Sweet Golden Papaya',
        description: 'Naturally sweetened, antioxidant-rich ripe pawpaw.',
        category: 'Fruits',
        priceKobo: 120000, // ₦1,200.00
        unit: 'piece',
        stockQuantity: 15,
        isOrganic: false,
        harvestDate: 'Yesterday',
        images: ['https://example.com/papaya.jpg'],
        rating: 4.7,
        reviewCount: 14,
      },
      {
        id: 'prod-004',
        farmId: 'farm-002',
        farmName: 'Sunrise Agro Estate',
        name: 'White Yam Tubers (Medium)',
        description: 'Dry sand cured white yam tubers, ideal for pounded yam.',
        category: 'Tubers',
        priceKobo: 350000, // ₦3,500.00
        unit: 'piece',
        stockQuantity: 30,
        isOrganic: true,
        harvestDate: '2 days ago',
        images: ['https://example.com/yam.jpg'],
        rating: 5.0,
        reviewCount: 50,
      },
    ];

    seedList.forEach((p) => this.products.set(p.id, p));
  }

  getAllProducts(): Product[] {
    return Array.from(this.products.values());
  }

  getProductById(id: string): Product | undefined {
    return this.products.get(id);
  }

  getProductsByFarm(farmId: string): Product[] {
    return Array.from(this.products.values()).filter((p) => p.farmId === farmId);
  }

  filterProducts(params: {
    category?: string;
    search?: string;
    isOrganic?: boolean;
    sortBy?: 'price_asc' | 'price_desc' | 'rating' | 'newest';
  }): Product[] {
    let result = Array.from(this.products.values());

    if (params.category && params.category !== 'All') {
      result = result.filter((p) => p.category.toLowerCase() === params.category!.toLowerCase());
    }

    if (params.search) {
      const q = params.search.toLowerCase();
      result = result.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.farmName.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q)
      );
    }

    if (params.isOrganic !== undefined) {
      result = result.filter((p) => p.isOrganic === params.isOrganic);
    }

    if (params.sortBy) {
      switch (params.sortBy) {
        case 'price_asc':
          result.sort((a, b) => a.priceKobo - b.priceKobo);
          break;
        case 'price_desc':
          result.sort((a, b) => b.priceKobo - a.priceKobo);
          break;
        case 'rating':
          result.sort((a, b) => b.rating - a.rating);
          break;
      }
    }

    return result;
  }

  addProduct(product: Omit<Product, 'id' | 'rating' | 'reviewCount'>): Product {
    if (product.priceKobo <= 0) {
      throw new Error('Price must be greater than zero kobo');
    }
    if (product.stockQuantity < 0) {
      throw new Error('Stock quantity cannot be negative');
    }
    const newProduct: Product = {
      ...product,
      id: `prod-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      rating: 5.0,
      reviewCount: 0,
    };
    this.products.set(newProduct.id, newProduct);
    return newProduct;
  }

  updateProduct(id: string, updates: Partial<Product>): Product {
    const existing = this.products.get(id);
    if (!existing) {
      throw new Error(`Product with ID ${id} not found`);
    }
    if (updates.priceKobo !== undefined && updates.priceKobo <= 0) {
      throw new Error('Price must be greater than zero kobo');
    }
    if (updates.stockQuantity !== undefined && updates.stockQuantity < 0) {
      throw new Error('Stock quantity cannot be negative');
    }
    const updated = { ...existing, ...updates };
    this.products.set(id, updated);
    return updated;
  }

  deleteProduct(id: string): boolean {
    return this.products.delete(id);
  }

  decrementStock(id: string, quantity: number): void {
    const p = this.products.get(id);
    if (!p) throw new Error(`Product ${id} not found`);
    if (p.stockQuantity < quantity) {
      throw new Error(`Insufficient stock for product ${p.name}. Available: ${p.stockQuantity}, Requested: ${quantity}`);
    }
    p.stockQuantity -= quantity;
  }

  restoreStock(id: string, quantity: number): void {
    const p = this.products.get(id);
    if (p) {
      p.stockQuantity += quantity;
    }
  }
}

// ============================================================================
// 3. CART & CHECKOUT MANAGER
// ============================================================================

export class MockCartService {
  private items: CartItem[] = [];

  constructor(private catalog: MockProductCatalog) {}

  getItems(): CartItem[] {
    return [...this.items];
  }

  addItem(productId: string, quantity = 1): void {
    const product = this.catalog.getProductById(productId);
    if (!product) throw new Error(`Product ${productId} not found`);
    if (product.stockQuantity <= 0) throw new Error(`Product ${product.name} is out of stock`);

    const existingIndex = this.items.findIndex((i) => i.product.id === productId);
    if (existingIndex >= 0) {
      const newQty = this.items[existingIndex].quantity + quantity;
      if (newQty > product.stockQuantity) {
        throw new Error(`Cannot add more than available stock (${product.stockQuantity})`);
      }
      this.items[existingIndex].quantity = newQty;
    } else {
      if (quantity > product.stockQuantity) {
        throw new Error(`Cannot add more than available stock (${product.stockQuantity})`);
      }
      this.items.push({ product, quantity });
    }
  }

  updateQuantity(productId: string, quantity: number): void {
    const product = this.catalog.getProductById(productId);
    if (!product) throw new Error(`Product ${productId} not found`);

    if (quantity <= 0) {
      this.removeItem(productId);
      return;
    }

    if (quantity > product.stockQuantity) {
      throw new Error(`Quantity exceeds available stock (${product.stockQuantity})`);
    }

    const index = this.items.findIndex((i) => i.product.id === productId);
    if (index >= 0) {
      this.items[index].quantity = quantity;
    }
  }

  removeItem(productId: string): void {
    this.items = this.items.filter((i) => i.product.id !== productId);
  }

  clear(): void {
    this.items = [];
  }

  getSubtotalKobo(): number {
    return calculateSubtotalKobo(
      this.items.map((i) => ({ priceKobo: i.product.priceKobo, quantity: i.quantity }))
    );
  }

  getDeliveryFeeKobo(deliveryType: 'standard' | 'express' = 'standard'): number {
    return getDeliveryFeeKobo(deliveryType);
  }

  getTotalKobo(deliveryType: 'standard' | 'express' = 'standard'): number {
    return calculateTotalKobo(this.getSubtotalKobo(), this.getDeliveryFeeKobo(deliveryType));
  }

  getItemCount(): number {
    return this.items.reduce((sum, item) => sum + item.quantity, 0);
  }
}

// ============================================================================
// 4. WALLET & TRANSACTION SERVICE
// ============================================================================

export class MockWalletService {
  private balanceKobo = 0;
  private transactions: Transaction[] = [];

  constructor(initialBalanceKobo = 0) {
    this.balanceKobo = initialBalanceKobo;
  }

  getBalanceKobo(): number {
    return this.balanceKobo;
  }

  getBalanceNaira(): number {
    return parseKoboToNaira(this.balanceKobo);
  }

  getTransactions(): Transaction[] {
    return [...this.transactions];
  }

  topUp(nairaAmount: number | string, reference?: string): Transaction {
    const validation = validateTopUpAmount(nairaAmount);
    if (!validation.isValid || !validation.koboAmount) {
      throw new Error(validation.error || 'Invalid top-up amount');
    }

    const kobo = validation.koboAmount;
    this.balanceKobo += kobo;

    const tx: Transaction = {
      id: `tx-topup-${Date.now()}`,
      type: 'TopUp',
      amountKobo: kobo,
      amountNaira: parseKoboToNaira(kobo),
      description: `Wallet Top-up of ${formatKoboToNaira(kobo)}`,
      status: 'Success',
      reference: reference || `ref-paystack-${Date.now()}`,
      createdAt: new Date().toISOString(),
    };

    this.transactions.unshift(tx);
    return tx;
  }

  deduct(koboAmount: number, description: string, reference?: string): Transaction {
    if (koboAmount <= 0) {
      throw new Error('Deduction amount must be greater than zero');
    }
    if (this.balanceKobo < koboAmount) {
      throw new Error(`Insufficient wallet balance. Available: ${formatKoboToNaira(this.balanceKobo)}, Required: ${formatKoboToNaira(koboAmount)}`);
    }

    this.balanceKobo -= koboAmount;

    const tx: Transaction = {
      id: `tx-deduct-${Date.now()}`,
      type: 'Purchase',
      amountKobo: -koboAmount,
      amountNaira: -parseKoboToNaira(koboAmount),
      description,
      status: 'Success',
      reference: reference || `ref-order-${Date.now()}`,
      createdAt: new Date().toISOString(),
    };

    this.transactions.unshift(tx);
    return tx;
  }

  credit(koboAmount: number, description: string, type: 'Earnings' | 'Refund' | 'Bonus' = 'Earnings'): Transaction {
    if (koboAmount <= 0) {
      throw new Error('Credit amount must be greater than zero');
    }

    this.balanceKobo += koboAmount;

    const tx: Transaction = {
      id: `tx-credit-${Date.now()}`,
      type,
      amountKobo: koboAmount,
      amountNaira: parseKoboToNaira(koboAmount),
      description,
      status: 'Success',
      reference: `ref-credit-${Date.now()}`,
      createdAt: new Date().toISOString(),
    };

    this.transactions.unshift(tx);
    return tx;
  }

  requestPayout(koboAmount: number, bankDetails: { bankName: string; accountNumber: string; accountName: string }): Transaction {
    if (koboAmount <= 0) {
      throw new Error('Payout amount must be greater than zero');
    }
    if (this.balanceKobo < koboAmount) {
      throw new Error('Payout amount exceeds available wallet balance');
    }
    if (!bankDetails.bankName || !bankDetails.accountNumber || !bankDetails.accountName) {
      throw new Error('Complete bank details are required for payout');
    }

    this.balanceKobo -= koboAmount;

    const tx: Transaction = {
      id: `tx-payout-${Date.now()}`,
      type: 'Payout',
      amountKobo: -koboAmount,
      amountNaira: -parseKoboToNaira(koboAmount),
      description: `Payout to ${bankDetails.bankName} (${bankDetails.accountNumber})`,
      status: 'Success',
      reference: `ref-payout-${Date.now()}`,
      createdAt: new Date().toISOString(),
    };

    this.transactions.unshift(tx);
    return tx;
  }
}

// ============================================================================
// 5. ORDER & FULFILLMENT STATE MACHINE
// ============================================================================

let orderCounter = 1;

export class MockOrderService {
  private orders: Map<string, Order> = new Map();
  private subscribers: Array<(order: Order) => void> = [];

  constructor(
    private catalog: MockProductCatalog,
    private wallet: MockWalletService
  ) {}

  subscribe(callback: (order: Order) => void): () => void {
    this.subscribers.push(callback);
    return () => {
      this.subscribers = this.subscribers.filter((s) => s !== callback);
    };
  }

  private notify(order: Order) {
    this.subscribers.forEach((s) => s(order));
  }

  createOrder(payload: {
    customer: User;
    cartItems: CartItem[];
    deliveryAddress: string;
    deliveryType: 'standard' | 'express';
    paymentMethod: PaymentMethod;
  }): Order {
    if (!payload.cartItems || payload.cartItems.length === 0) {
      throw new Error('Cannot create order with an empty cart');
    }
    if (!payload.deliveryAddress.trim()) {
      throw new Error('Delivery address is required');
    }

    // Validate stock and deduct
    for (const item of payload.cartItems) {
      this.catalog.decrementStock(item.product.id, item.quantity);
    }

    const subtotalKobo = calculateSubtotalKobo(
      payload.cartItems.map((i) => ({ priceKobo: i.product.priceKobo, quantity: i.quantity }))
    );
    const deliveryFeeKobo = getDeliveryFeeKobo(payload.deliveryType);
    const totalKobo = calculateTotalKobo(subtotalKobo, deliveryFeeKobo);

    let paymentStatus: Order['paymentStatus'] = 'pending';

    if (payload.paymentMethod === 'wallet') {
      this.wallet.deduct(totalKobo, `Payment for order`);
      paymentStatus = 'paid';
    } else if (payload.paymentMethod === 'paystack') {
      // Mock Paystack instant payment success
      paymentStatus = 'paid';
    }

    const firstProduct = payload.cartItems[0].product;

    const newOrder: Order = {
      id: `ord_${Date.now()}_${orderCounter++}_${Math.random().toString(36).substring(2, 6)}`,
      customerId: payload.customer.id,
      customerName: payload.customer.name,
      customerPhone: payload.customer.phone,
      deliveryAddress: payload.deliveryAddress,
      deliveryLat: 6.435,
      deliveryLng: 3.421,
      farmId: firstProduct.farmId,
      farmName: firstProduct.farmName,
      farmAddress: 'Green Pastures Farm, Epe, Lagos',
      farmPhone: '+2348023456789',
      farmLat: 6.582,
      farmLng: 3.985,
      items: payload.cartItems.map((item) => ({
        productId: item.product.id,
        productName: item.product.name,
        priceKobo: item.product.priceKobo,
        quantity: item.quantity,
        unit: String(item.product.unit),
        imageUrl: item.product.images[0],
      })),
      subtotalKobo,
      deliveryFeeKobo,
      totalKobo,
      status: 'pending',
      paymentMethod: payload.paymentMethod,
      paymentStatus,
      deliveryType: payload.deliveryType,
      createdAt: new Date().toISOString(),
      estimatedDeliveryTime: formatDeliveryETA(payload.deliveryType),
    };

    this.orders.set(newOrder.id, newOrder);
    this.notify(newOrder);
    return newOrder;
  }

  getOrder(id: string): Order | undefined {
    return this.orders.get(id);
  }

  getAllOrders(): Order[] {
    return Array.from(this.orders.values());
  }

  getOrdersByCustomer(customerId: string): Order[] {
    return Array.from(this.orders.values()).filter((o) => o.customerId === customerId);
  }

  getOrdersByFarm(farmId: string): Order[] {
    return Array.from(this.orders.values()).filter((o) => o.farmId === farmId);
  }

  // Farmer Actions
  farmerAcceptOrder(orderId: string): Order {
    const order = this.orders.get(orderId);
    if (!order) throw new Error(`Order ${orderId} not found`);
    if (order.status !== 'pending') {
      throw new Error(`Cannot accept order in status "${order.status}"`);
    }

    order.status = 'processing';
    this.notify(order);
    return order;
  }

  farmerMarkPacked(orderId: string): Order {
    const order = this.orders.get(orderId);
    if (!order) throw new Error(`Order ${orderId} not found`);
    if (order.status !== 'processing') {
      throw new Error(`Cannot pack order in status "${order.status}"`);
    }

    order.status = 'ready_for_pickup';
    this.notify(order);
    return order;
  }

  farmerRejectOrder(orderId: string, reason: string): Order {
    const order = this.orders.get(orderId);
    if (!order) throw new Error(`Order ${orderId} not found`);
    if (order.status === 'delivered' || order.status === 'in_transit') {
      throw new Error(`Cannot reject order in status "${order.status}"`);
    }

    // Restore inventory
    for (const item of order.items) {
      this.catalog.restoreStock(item.productId, item.quantity);
    }

    // Refund if paid
    if (order.paymentStatus === 'paid') {
      this.wallet.credit(order.totalKobo, `Refund for cancelled order ${order.id}`, 'Refund');
      order.paymentStatus = 'refunded';
    }

    order.status = 'cancelled';
    order.notes = `Rejected by farmer: ${reason}`;
    this.notify(order);
    return order;
  }

  updateOrderStatus(orderId: string, status: OrderStatus, extra?: Partial<Order>): Order {
    const order = this.orders.get(orderId);
    if (!order) throw new Error(`Order ${orderId} not found`);
    order.status = status;
    if (extra) {
      Object.assign(order, extra);
    }
    this.notify(order);
    return order;
  }
}

// ============================================================================
// 6. RIDER DISPATCH & DELIVERY STATE MACHINE
// ============================================================================

export class MockRiderLogisticsService {
  private riderProfile: RiderProfile;
  private activeTask: DeliveryTask | null = null;
  private completedTasks: DeliveryTask[] = [];
  private offlineActionQueue: Array<{ type: string; payload: any }> = [];
  private isOnlineNetwork = true;

  constructor(
    private orderService: MockOrderService,
    private riderWallet: MockWalletService
  ) {
    this.riderProfile = {
      id: 'rider-001',
      userId: 'usr-rider-001',
      name: 'Chidi Okafor',
      phone: '+2348034567890',
      vehicleType: 'motorcycle',
      vehiclePlate: 'LAG-849-XY',
      isOnline: true,
      currentLat: 6.5244,
      currentLng: 3.3792,
      rating: 4.9,
      totalDeliveries: 142,
      todayEarningsKobo: 0,
      walletBalanceKobo: 0,
    };
  }

  getProfile(): RiderProfile {
    return { ...this.riderProfile };
  }

  setDutyStatus(isOnline: boolean): boolean {
    if (!isOnline && this.activeTask && this.activeTask.status !== 'completed') {
      throw new Error('Cannot go off-duty while an active delivery task is in progress');
    }
    this.riderProfile.isOnline = isOnline;
    return this.riderProfile.isOnline;
  }

  updateLocation(lat: number, lng: number): void {
    this.riderProfile.currentLat = lat;
    this.riderProfile.currentLng = lng;
  }

  // Haversine formula calculation in kilometers
  calculateDistanceKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
    const R = 6371; // Earth radius in km
    const dLat = ((lat2 - lat1) * Math.PI) / 180;
    const dLon = ((lon2 - lon1) * Math.PI) / 180;
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos((lat1 * Math.PI) / 180) *
        Math.cos((lat2 * Math.PI) / 180) *
        Math.sin(dLon / 2) *
        Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return Number((R * c).toFixed(2));
  }

  getAvailableDeliveryPool(maxRadiusKm = 100): DeliveryTask[] {
    if (!this.riderProfile.isOnline) {
      return []; // Inactive/off-duty riders cannot see delivery pool
    }

    const readyOrders = this.orderService
      .getAllOrders()
      .filter((o) => o.status === 'ready_for_pickup' && !o.assignedRiderId);

    return readyOrders
      .map((order) => {
        const farmLat = order.farmLat || 6.582;
        const farmLng = order.farmLng || 3.985;
        const dist = this.calculateDistanceKm(
          this.riderProfile.currentLat,
          this.riderProfile.currentLng,
          farmLat,
          farmLng
        );
        const task: DeliveryTask = {
          id: `task-${order.id}`,
          orderId: order.id,
          farmName: order.farmName,
          farmAddress: order.farmAddress,
          farmPhone: order.farmPhone || '+2348023456789',
          farmLat,
          farmLng,
          customerName: order.customerName,
          customerAddress: order.deliveryAddress,
          customerPhone: order.customerPhone,
          customerLat: order.deliveryLat || 6.435,
          customerLng: order.deliveryLng || 3.421,
          itemsCount: order.items.reduce((s, i) => s + i.quantity, 0),
          payoutKobo: DELIVERY_FEES_KOBO.riderBase, // ₦1,250.00
          distanceKm: dist,
          status: 'available',
        };
        return task;
      })
      .filter((task) => task.distanceKm <= maxRadiusKm);
  }

  acceptOffer(orderId: string): DeliveryTask {
    if (!this.riderProfile.isOnline) {
      throw new Error('Rider must be On-Duty to accept delivery offers');
    }
    if (this.activeTask && this.activeTask.status !== 'completed') {
      throw new Error('Rider already has an ongoing delivery task');
    }

    const order = this.orderService.getOrder(orderId);
    if (!order) throw new Error(`Order ${orderId} not found`);
    if (order.status !== 'ready_for_pickup') {
      throw new Error(`Order ${orderId} is not ready for pickup (current status: ${order.status})`);
    }
    if (order.assignedRiderId) {
      throw new Error('Delivery offer already accepted by another rider');
    }

    // Assign to rider
    order.assignedRiderId = this.riderProfile.id;
    order.assignedRiderName = this.riderProfile.name;
    order.assignedRiderPhone = this.riderProfile.phone;

    const farmLat = order.farmLat || 6.582;
    const farmLng = order.farmLng || 3.985;
    const dist = this.calculateDistanceKm(
      this.riderProfile.currentLat,
      this.riderProfile.currentLng,
      farmLat,
      farmLng
    );

    this.activeTask = {
      id: `task-${order.id}`,
      orderId: order.id,
      farmName: order.farmName,
      farmAddress: order.farmAddress,
      farmPhone: order.farmPhone || '+2348023456789',
      farmLat,
      farmLng,
      customerName: order.customerName,
      customerAddress: order.deliveryAddress,
      customerPhone: order.customerPhone,
      customerLat: order.deliveryLat || 6.435,
      customerLng: order.deliveryLng || 3.421,
      itemsCount: order.items.reduce((s, i) => s + i.quantity, 0),
      payoutKobo: DELIVERY_FEES_KOBO.riderBase,
      distanceKm: dist,
      status: 'accepted',
      assignedRiderId: this.riderProfile.id,
      createdAt: new Date().toISOString(),
    };

    return this.activeTask;
  }

  arriveAtFarm(): DeliveryTask {
    if (!this.activeTask) throw new Error('No active delivery task');
    if (this.activeTask.status !== 'accepted') {
      throw new Error(`Invalid transition: cannot arrive at farm from status "${this.activeTask.status}"`);
    }
    this.activeTask.status = 'at_farm';
    return this.activeTask;
  }

  confirmPickup(): DeliveryTask {
    if (!this.activeTask) throw new Error('No active delivery task');
    if (this.activeTask.status !== 'at_farm') {
      throw new Error(`Invalid transition: cannot confirm pickup before arriving at farm`);
    }
    this.activeTask.status = 'picked_up';

    // Synchronize order to in_transit
    this.orderService.updateOrderStatus(this.activeTask.orderId, 'in_transit', {
      assignedRiderId: this.riderProfile.id,
      assignedRiderName: this.riderProfile.name,
      assignedRiderPhone: this.riderProfile.phone,
    });

    return this.activeTask;
  }

  arriveAtCustomer(): DeliveryTask {
    if (!this.activeTask) throw new Error('No active delivery task');
    if (this.activeTask.status !== 'picked_up') {
      throw new Error(`Invalid transition: cannot arrive at customer before picking up produce`);
    }
    this.activeTask.status = 'arrived_customer';
    return this.activeTask;
  }

  completeDelivery(pod: {
    imageUrl: string;
    recipientName: string;
    notes?: string;
  }): DeliveryTask {
    if (!this.activeTask) throw new Error('No active delivery task');
    if (this.activeTask.status !== 'arrived_customer') {
      throw new Error('Must arrive at customer location before completing delivery');
    }
    if (!pod.imageUrl || !pod.imageUrl.trim()) {
      throw new Error('Proof of Delivery (POD) photo capture is mandatory');
    }
    if (!pod.recipientName || !pod.recipientName.trim()) {
      throw new Error('Recipient name is required for Proof of Delivery');
    }

    if (!this.isOnlineNetwork) {
      // Queue offline
      this.offlineActionQueue.push({
        type: 'COMPLETE_DELIVERY',
        payload: { taskId: this.activeTask.id, pod },
      });
    }

    this.activeTask.status = 'completed';
    this.activeTask.proofOfDeliveryUrl = pod.imageUrl;
    this.activeTask.podNotes = pod.notes;
    this.activeTask.completedAt = new Date().toISOString();

    // Credit Rider Wallet
    this.riderWallet.credit(
      this.activeTask.payoutKobo,
      `Delivery Payout for order ${this.activeTask.orderId}`,
      'Earnings'
    );
    this.riderProfile.todayEarningsKobo += this.activeTask.payoutKobo;
    this.riderProfile.totalDeliveries += 1;

    // Update global order
    this.orderService.updateOrderStatus(this.activeTask.orderId, 'delivered', {
      proofOfDeliveryUrl: pod.imageUrl,
      podNotes: pod.notes,
    });

    const finished = { ...this.activeTask };
    this.completedTasks.push(finished);
    this.activeTask = null;
    return finished;
  }

  getActiveTask(): DeliveryTask | null {
    return this.activeTask;
  }

  getCompletedTasks(): DeliveryTask[] {
    return [...this.completedTasks];
  }

  // Network Simulation & Offline Sync
  setNetworkStatus(isOnline: boolean): void {
    this.isOnlineNetwork = isOnline;
    if (isOnline && this.offlineActionQueue.length > 0) {
      this.flushOfflineQueue();
    }
  }

  getOfflineQueueLength(): number {
    return this.offlineActionQueue.length;
  }

  private flushOfflineQueue(): void {
    this.offlineActionQueue = [];
  }
}
