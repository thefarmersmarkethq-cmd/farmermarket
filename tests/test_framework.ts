/**
 * Farmers Market E2E Test Framework
 * Lightweight, high-precision, zero-dependency testing harness with colored ANSI reporting,
 * microsecond timing, assertion accounting, and strict zero-failure exit semantics.
 */

export interface TestResult {
  name: string;
  suite: string;
  tier: string;
  passed: boolean;
  durationMs: number;
  assertionsCount: number;
  error?: Error | string;
  diagnostics?: string[];
}

export interface SuiteResult {
  name: string;
  tier: string;
  total: number;
  passed: number;
  failed: number;
  durationMs: number;
  assertions: number;
  tests: TestResult[];
}

export interface RunSummary {
  totalSuites: number;
  totalTests: number;
  totalPassed: number;
  totalFailed: number;
  totalAssertions: number;
  durationMs: number;
  suites: SuiteResult[];
}

// ANSI Color Formatter
export const ANSI = {
  reset: '\x1b[0m',
  bold: '\x1b[1m',
  dim: '\x1b[2m',
  italic: '\x1b[3m',
  underline: '\x1b[4m',

  // Foreground
  black: '\x1b[30m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  magenta: '\x1b[35m',
  cyan: '\x1b[36m',
  white: '\x1b[37m',

  // Bright / Forest Themes
  forestGreen: '\x1b[38;2;45;106;79m',
  limeAccent: '\x1b[38;2;197;240;46m',
  emerald: '\x1b[38;2;22;163;74m',
  sand: '\x1b[38;2;247;250;245m',
  charcoal: '\x1b[38;2;43;52;46m',

  // Background
  bgForest: '\x1b[48;2;1;45;29m',
  bgLime: '\x1b[48;2;197;240;46m',
  bgRed: '\x1b[41m',
  bgGreen: '\x1b[42m',
};

class AssertionContext {
  private count = 0;

  increment() {
    this.count++;
  }

  getCount(): number {
    return this.count;
  }

  reset() {
    this.count = 0;
  }
}

export const assertionContext = new AssertionContext();

// ============================================================================
// ASSERTION ENGINE
// ============================================================================

export function assert(condition: boolean, message?: string): void {
  assertionContext.increment();
  if (!condition) {
    throw new Error(message || 'Assertion failed: expected condition to be truthy');
  }
}

export function assertEqual<T>(actual: T, expected: T, message?: string): void {
  assertionContext.increment();
  if (actual !== expected) {
    throw new Error(
      `${message ? message + ' -> ' : ''}Expected ${JSON.stringify(expected)}, but got ${JSON.stringify(actual)}`
    );
  }
}

export function assertNotEqual<T>(actual: T, unexpected: T, message?: string): void {
  assertionContext.increment();
  if (actual === unexpected) {
    throw new Error(
      `${message ? message + ' -> ' : ''}Expected value NOT to equal ${JSON.stringify(unexpected)}`
    );
  }
}

export function assertDeepEqual<T>(actual: T, expected: T, message?: string): void {
  assertionContext.increment();
  const actualStr = JSON.stringify(actual);
  const expectedStr = JSON.stringify(expected);
  if (actualStr !== expectedStr) {
    throw new Error(
      `${message ? message + ' -> ' : ''}Deep equality mismatch:\nExpected: ${expectedStr}\nActual:   ${actualStr}`
    );
  }
}

export function assertRoughlyEqual(
  actual: number,
  expected: number,
  tolerance = 0.001,
  message?: string
): void {
  assertionContext.increment();
  const diff = Math.abs(actual - expected);
  if (diff > tolerance) {
    throw new Error(
      `${message ? message + ' -> ' : ''}Expected ${actual} to be roughly equal to ${expected} (tolerance: ${tolerance}, diff: ${diff})`
    );
  }
}

export function assertGreaterThan(actual: number, benchmark: number, message?: string): void {
  assertionContext.increment();
  if (actual <= benchmark) {
    throw new Error(
      `${message ? message + ' -> ' : ''}Expected ${actual} > ${benchmark}`
    );
  }
}

export function assertGreaterThanOrEqual(actual: number, benchmark: number, message?: string): void {
  assertionContext.increment();
  if (actual < benchmark) {
    throw new Error(
      `${message ? message + ' -> ' : ''}Expected ${actual} >= ${benchmark}`
    );
  }
}

export function assertLessThan(actual: number, benchmark: number, message?: string): void {
  assertionContext.increment();
  if (actual >= benchmark) {
    throw new Error(
      `${message ? message + ' -> ' : ''}Expected ${actual} < ${benchmark}`
    );
  }
}

export function assertLessThanOrEqual(actual: number, benchmark: number, message?: string): void {
  assertionContext.increment();
  if (actual > benchmark) {
    throw new Error(
      `${message ? message + ' -> ' : ''}Expected ${actual} <= ${benchmark}`
    );
  }
}

export function assertBetween(actual: number, min: number, max: number, message?: string): void {
  assertionContext.increment();
  if (actual < min || actual > max) {
    throw new Error(
      `${message ? message + ' -> ' : ''}Expected ${actual} to be between ${min} and ${max}`
    );
  }
}

export function assertIncludes(
  collection: string | any[],
  item: any,
  message?: string
): void {
  assertionContext.increment();
  if (typeof collection === 'string') {
    if (!collection.includes(String(item))) {
      throw new Error(
        `${message ? message + ' -> ' : ''}Expected string "${collection}" to include "${item}"`
      );
    }
  } else if (Array.isArray(collection)) {
    if (!collection.includes(item)) {
      throw new Error(
        `${message ? message + ' -> ' : ''}Expected array to include ${JSON.stringify(item)}`
      );
    }
  } else {
    throw new Error('assertIncludes requires string or array target');
  }
}

export function assertMatches(actual: string, regex: RegExp, message?: string): void {
  assertionContext.increment();
  if (!regex.test(actual)) {
    throw new Error(
      `${message ? message + ' -> ' : ''}Expected "${actual}" to match regex ${regex}`
    );
  }
}

export function assertThrows(
  fn: () => any,
  expectedErrorSubstring?: string,
  message?: string
): void {
  assertionContext.increment();
  let threw = false;
  try {
    fn();
  } catch (err: any) {
    threw = true;
    if (expectedErrorSubstring && !String(err.message || err).includes(expectedErrorSubstring)) {
      throw new Error(
        `${message ? message + ' -> ' : ''}Expected error message to include "${expectedErrorSubstring}", got: "${err.message || err}"`
      );
    }
  }
  if (!threw) {
    throw new Error(message || 'Expected function to throw an error, but it succeeded');
  }
}

export async function assertAsyncThrows(
  asyncFn: () => Promise<any>,
  expectedErrorSubstring?: string,
  message?: string
): Promise<void> {
  assertionContext.increment();
  let threw = false;
  try {
    await asyncFn();
  } catch (err: any) {
    threw = true;
    if (expectedErrorSubstring && !String(err.message || err).includes(expectedErrorSubstring)) {
      throw new Error(
        `${message ? message + ' -> ' : ''}Expected async error to include "${expectedErrorSubstring}", got: "${err.message || err}"`
      );
    }
  }
  if (!threw) {
    throw new Error(message || 'Expected async function to throw an error, but it succeeded');
  }
}

// ============================================================================
// TEST SUITE DEFINITION & RUNNER
// ============================================================================

export type TestFunction = () => void | Promise<void>;

export interface TestCase {
  name: string;
  fn: TestFunction;
}

export class TestSuite {
  readonly name: string;
  readonly tier: string;
  readonly description?: string;
  private testCases: TestCase[] = [];

  constructor(name: string, tier: string, description?: string) {
    this.name = name;
    this.tier = tier;
    this.description = description;
  }

  test(name: string, fn: TestFunction): this {
    this.testCases.push({ name, fn });
    return this;
  }

  getTestCount(): number {
    return this.testCases.length;
  }

  async run(): Promise<SuiteResult> {
    const results: TestResult[] = [];
    let suitePassed = 0;
    let suiteFailed = 0;
    let totalAssertions = 0;
    const suiteStart = performance.now();

    for (const tc of this.testCases) {
      assertionContext.reset();
      const testStart = performance.now();
      let passed = true;
      let error: Error | undefined;

      try {
        await tc.fn();
      } catch (err: any) {
        passed = false;
        error = err;
      }

      const testDuration = performance.now() - testStart;
      const assertions = assertionContext.getCount();
      totalAssertions += assertions;

      if (passed) {
        suitePassed++;
      } else {
        suiteFailed++;
      }

      results.push({
        name: tc.name,
        suite: this.name,
        tier: this.tier,
        passed,
        durationMs: Number(testDuration.toFixed(2)),
        assertionsCount: assertions,
        error,
      });
    }

    const suiteDuration = performance.now() - suiteStart;

    return {
      name: this.name,
      tier: this.tier,
      total: this.testCases.length,
      passed: suitePassed,
      failed: suiteFailed,
      durationMs: Number(suiteDuration.toFixed(2)),
      assertions: totalAssertions,
      tests: results,
    };
  }
}

export class TestRegistry {
  private static instance: TestRegistry;
  private suites: TestSuite[] = [];

  static getInstance(): TestRegistry {
    if (!TestRegistry.instance) {
      TestRegistry.instance = new TestRegistry();
    }
    return TestRegistry.instance;
  }

  registerSuite(suite: TestSuite): void {
    this.suites.push(suite);
  }

  getSuites(): TestSuite[] {
    return this.suites;
  }

  clear(): void {
    this.suites = [];
  }
}

export function createSuite(name: string, tier: string, description?: string): TestSuite {
  const suite = new TestSuite(name, tier, description);
  TestRegistry.getInstance().registerSuite(suite);
  return suite;
}
