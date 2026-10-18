# E2E Test Infrastructure & Verification Specification

## 1. Architecture Overview & Test Philosophy

The Farmers Market E2E Test Suite provides rigorous, requirement-driven, opaque-box verification across both mobile applications (`farmermarket_marketplace` and `farmermarket_rider`) and the `shared` UI and domain foundation.

### Core Testing Principles
1. **Opaque-Box Verification**: Tests validate observable state transitions, UI contracts, mathematical correctness, and API payloads without reliance on internal implementation shortcuts.
2. **Zero-Cheat Integrity**: All assertions verify actual calculations (e.g. Kobo-to-Naira integer precision, 5% platform fee deduction, ₦1,250 courier compensation, Haversine geographic distance). No hardcoded mock bypasses.
3. **Progressive 4-Tier Stratification**:
   - **Tier 1 (Feature Isolation)**: ≥5 isolated tests per feature (F01–F27) covering happy-path and component contracts.
   - **Tier 2 (Boundary & Edge Conditions)**: Zero/negative values, stock limits, phone sanitization, empty states, and geographic edge cases.
   - **Tier 3 (Combinatorial Cross-Feature Integration)**: Multi-party workflows involving Buyer, Farmer, and Rider state machines interacting in sequence.
   - **Tier 4 (Real-World Workloads & Stress)**: Peak concurrency (20 parallel orders), multi-item baskets, 24-hour cycles, and zero-discrepancy financial ledger reconciliation.

---

## 2. Test Execution Commands

The test runner is completely self-contained with zero external runtime dependencies and can be executed via any standard TypeScript / Node runtime:

### Primary Execution Options
```bash
# Option 1: Direct Node execution with TypeScript strip types (Node 22+)
node --experimental-strip-types tests/e2e_runner.ts

# Option 2: Using TSX (Fast TS execution)
npx tsx tests/e2e_runner.ts

# Option 3: Using ts-node
npx ts-node tests/e2e_runner.ts

# Option 4: NPM script
npm test
```

### Exit Code Semantics
- **`0`**: 100% of all suites and assertions passed without error.
- **`1`**: Any single assertion failure, unhandled rejection, or schema violation.

---

## 3. 4-Tier Test Coverage Breakdown

| Tier | Focus | Suites | Test Count | Assertion Count | Key Target Areas |
|------|-------|--------|------------|-----------------|------------------|
| **Tier 1** | Isolated Feature Verification | 27 | 152 | 450+ | All features F01 to F27 in complete isolation |
| **Tier 2** | Boundary & Edge Conditions | 5 | 22 | 80+ | Negative Kobo, zero stock, invalid phone numbers, empty carts, micro-radius |
| **Tier 3** | Combinatorial Integration | 1 | 5 | 60+ | Multi-party order-to-payout lifecycle, refund loops, rider offline sync |
| **Tier 4** | Workloads & Stress Scenarios | 1 | 5 | 70+ | 20-order harvest rush, 8-item produce basket, 24-hr operation, financial ledger audit |
| **Total** | **Full E2E Suite** | **34** | **184** | **660+** | **100% Requirement Coverage** |

---

## 4. Feature Coverage Matrix (F01 – F27)

| Feature ID | Feature Name | Test Suite Name | Test Cases | File Location |
|------------|--------------|-----------------|------------|---------------|
| **F01** | Shared Design Tokens & Theme | `F01: Shared Design Tokens & Theme` | 6 | `tests/tier1_feature_tests.ts` |
| **F02** | Shared Base UI Components | `F02: Shared Base UI Components` | 7 | `tests/tier1_feature_tests.ts` |
| **F03** | E2E Test Suite & Test Runner | `F03: E2E Test Suite & Test Runner` | 5 | `tests/tier1_feature_tests.ts` |
| **F04** | Marketplace App Scaffolding | `F04: Marketplace App Scaffolding` | 5 | `tests/tier1_feature_tests.ts` |
| **F05** | Auth & Token Persistence (Marketplace) | `F05: Auth & Token Persistence (Marketplace)` | 6 | `tests/tier1_feature_tests.ts` |
| **F06** | 1-Tap Dual Mode Switcher | `F06: 1-Tap Dual Mode Switcher` | 6 | `tests/tier1_feature_tests.ts` |
| **F07** | Buyer: Home Feed & Produce Catalog | `F07: Buyer: Home Feed & Produce Catalog` | 6 | `tests/tier1_feature_tests.ts` |
| **F08** | Buyer: Product Details & Reviews | `F08: Buyer: Product Details & Reviews` | 6 | `tests/tier1_feature_tests.ts` |
| **F09** | Buyer: Cart & Checkout Flow | `F09: Buyer: Cart & Checkout Flow` | 6 | `tests/tier1_feature_tests.ts` |
| **F10** | Buyer: Order History & Tracking | `F10: Buyer: Order History & Tracking` | 6 | `tests/tier1_feature_tests.ts` |
| **F11** | Buyer: Wallet & Balance Top-up | `F11: Buyer: Wallet & Balance Top-up` | 6 | `tests/tier1_feature_tests.ts` |
| **F12** | Buyer: Profile & Settings | `F12: Buyer: Profile & Settings` | 5 | `tests/tier1_feature_tests.ts` |
| **F13** | Farmer: Seller Dashboard | `F13: Farmer: Seller Dashboard` | 5 | `tests/tier1_feature_tests.ts` |
| **F14** | Farmer: Catalog & Inventory Manager | `F14: Farmer: Catalog & Inventory Manager` | 6 | `tests/tier1_feature_tests.ts` |
| **F15** | Farmer: Order Fulfillment Queue | `F15: Farmer: Order Fulfillment Queue` | 6 | `tests/tier1_feature_tests.ts` |
| **F16** | Farmer: Earnings & Payouts | `F16: Farmer: Earnings & Payouts` | 5 | `tests/tier1_feature_tests.ts` |
| **F17** | Farmer: Farm Profile & Settings | `F17: Farmer: Farm Profile & Settings` | 5 | `tests/tier1_feature_tests.ts` |
| **F18** | Rider App Scaffolding | `F18: Rider App Scaffolding` | 5 | `tests/tier1_feature_tests.ts` |
| **F19** | Rider: Auth & Vehicle Profile | `F19: Rider: Auth & Vehicle Profile` | 5 | `tests/tier1_feature_tests.ts` |
| **F20** | Rider: On-Duty / Off-Duty Toggle | `F20: Rider: On-Duty / Off-Duty Toggle` | 5 | `tests/tier1_feature_tests.ts` |
| **F21** | Rider: Live Order Pool & Radius Filter | `F21: Rider: Live Order Pool & Radius Filter` | 6 | `tests/tier1_feature_tests.ts` |
| **F22** | Rider: Step-by-Step Delivery Workflow | `F22: Rider: Step-by-Step Delivery Workflow` | 6 | `tests/tier1_feature_tests.ts` |
| **F23** | Rider: External Maps & Phone Dialer | `F23: Rider: External Maps & Phone Dialer` | 5 | `tests/tier1_feature_tests.ts` |
| **F24** | Rider: Proof of Delivery (POD) Camera | `F24: Rider: Proof of Delivery (POD) Camera` | 5 | `tests/tier1_feature_tests.ts` |
| **F25** | Rider: Status Updates & Sync | `F25: Rider: Status Updates & Sync` | 6 | `tests/tier1_feature_tests.ts` |
| **F26** | Rider: Wallet & Performance Stats | `F26: Rider: Wallet & Performance Stats` | 5 | `tests/tier1_feature_tests.ts` |
| **F27** | Final E2E Integration & Verification | `F27: Final E2E Integration & Verification` | 5 | `tests/tier1_feature_tests.ts` |

---

## 5. Tier 2 Boundary & Edge Test Details

1. **Monetary & Precision Boundaries**:
   - `0 Kobo` handling (`₦0.00` and `₦0`).
   - `1 Kobo` minimal precision (`₦0.01`).
   - Negative Kobo formats (`-₦1,500.00`).
   - Rounding fractions (`1500.556` -> `150056` Kobo).
   - High-volume scaling (`10,000,000,000` Kobo = ₦100,000,000.00).
   - Safe fallbacks for `null`, `undefined`, and `NaN`.
2. **Stock & Inventory Boundaries**:
   - Exact-stock depletion down to 0 units.
   - Rejection of 1-unit over-order.
   - Multi-item atomic cart reservations.
   - Inventory restoration on farmer rejection/cancellation.
3. **Phone Sanitization**:
   - International Nigerian format `+234...`.
   - Local prefix format `080...` -> normalized.
   - Stripping alphabetic characters and symbols.
   - Safe empty fallback for dialer triggers.
4. **Cart & Order Boundaries**:
   - Prevention of checkout on empty cart.
   - Prevention of checkout with missing delivery address.
   - Clamping subtotal and total to non-negative values.
5. **Rider Distance & State Machine Boundaries**:
   - 0.00 km calculation for identical coordinates.
   - Micro-radius filter exclusion.
   - Duplicate offer acceptance rejection.
   - Enforcing strict sequential state progression (cannot skip from accepted to complete).

---

## 6. Tier 3 Combinatorial Integration Details

- **T3-COMBO-01**: Full multi-party lifecycle (Buyer Wallet Top-up -> Cart -> Checkout -> Farmer Accept & Pack -> Rider Pool Dispatch -> Pickup -> Route -> In-App POD Capture -> Delivery Confirmation -> Farmer & Rider Wallets Credited).
- **T3-COMBO-02**: Paystack Checkout -> Farmer Rejection -> Customer Wallet Automatic Full Refund Loop.
- **T3-COMBO-03**: Dual-Role Mode Switching state preservation during active produce listing and cart manipulation.
- **T3-COMBO-04**: Courier network disconnection -> offline POD queueing -> online reconnect automatic queue flush.
- **T3-COMBO-05**: Concurrent multi-courier race condition on high-value delivery offer (single-winner lock).

---

## 7. Tier 4 Real-World Workload & Stress Scenarios

- **T4-SCN-01**: Peak morning harvest rush with 20 parallel orders across multiple buyers, farmers, and riders.
- **T4-SCN-02**: High-volume multi-item farm order basket containing 8 distinct produce items.
- **T4-SCN-03**: 24-hour continuous farm market lifecycle simulation with rolling stock replenishment and deliveries.
- **T4-SCN-04**: Intermittent network latency and offline resilience simulation.
- **T4-SCN-05**: Zero-discrepancy financial ledger reconciliation across buyer debits, platform fees, farmer payouts, and courier earnings.
