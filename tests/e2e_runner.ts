/**
 * Farmers Market - Comprehensive 4-Tier E2E Test Suite Runner
 * Central test runner executable with colorized ANSI output, assertion counting,
 * execution timing, tier grouping, and strict zero-failure exit code semantics.
 *
 * Usage:
 *   node --experimental-strip-types tests/e2e_runner.ts
 *   or
 *   npx ts-node tests/e2e_runner.ts
 */

import {
  TestRegistry,
  ANSI,
  SuiteResult,
  RunSummary,
} from './test_framework';

// Import all 4 tiers of test suites
import './tier1_feature_tests';
import './tier2_boundary_tests';
import './tier3_combinatorial_tests';
import './tier4_workload_scenarios';

async function main() {
  const runnerStart = performance.now();

  console.log('\n' + ANSI.bgForest + ANSI.limeAccent + ANSI.bold + ' ============================================================================ ' + ANSI.reset);
  console.log(ANSI.bgForest + ANSI.white + ANSI.bold + '       FARMERS MARKET MOBILE APPLICATIONS (MARKETPLACE & RIDER)         ' + ANSI.reset);
  console.log(ANSI.bgForest + ANSI.limeAccent + ANSI.bold + '       COMPREHENSIVE 4-TIER REQUIREMENT-DRIVEN E2E TEST SUITE RUNNER    ' + ANSI.reset);
  console.log(ANSI.bgForest + ANSI.limeAccent + ANSI.bold + ' ============================================================================ ' + ANSI.reset + '\n');

  const registry = TestRegistry.getInstance();
  const suites = registry.getSuites();

  const summary: RunSummary = {
    totalSuites: suites.length,
    totalTests: 0,
    totalPassed: 0,
    totalFailed: 0,
    totalAssertions: 0,
    durationMs: 0,
    suites: [],
  };

  let currentTier = '';

  for (const suite of suites) {
    if (suite.tier !== currentTier) {
      currentTier = suite.tier;
      console.log(`\n${ANSI.bold}${ANSI.cyan}>>> ═════════════════════════════════════════════════════════════════════════${ANSI.reset}`);
      console.log(`${ANSI.bold}${ANSI.limeAccent}    [TIER GROUP] ${currentTier.toUpperCase()}${ANSI.reset}`);
      console.log(`${ANSI.bold}${ANSI.cyan}<<< ═════════════════════════════════════════════════════════════════════════${ANSI.reset}`);
    }

    console.log(`\n${ANSI.bold}${ANSI.forestGreen}▶ Suite: ${suite.name}${ANSI.reset} ${suite.description ? ANSI.dim + '(' + suite.description + ')' + ANSI.reset : ''}`);

    const suiteResult = await suite.run();
    summary.suites.push(suiteResult);
    summary.totalTests += suiteResult.total;
    summary.totalPassed += suiteResult.passed;
    summary.totalFailed += suiteResult.failed;
    summary.totalAssertions += suiteResult.assertions;

    for (const test of suiteResult.tests) {
      if (test.passed) {
        console.log(
          `  ${ANSI.green}✔ PASS${ANSI.reset} ${ANSI.white}${test.name}${ANSI.reset} ${ANSI.dim}(${test.durationMs}ms, ${test.assertionsCount} asserts)${ANSI.reset}`
        );
      } else {
        console.log(
          `  ${ANSI.bgRed}${ANSI.white}${ANSI.bold} ✘ FAIL ${ANSI.reset} ${ANSI.red}${test.name}${ANSI.reset} ${ANSI.dim}(${test.durationMs}ms)${ANSI.reset}`
        );
        if (test.error) {
          const errMessage = typeof test.error === 'string' ? test.error : test.error.message || String(test.error);
          console.log(`     ${ANSI.red}${ANSI.bold}Error:${ANSI.reset} ${ANSI.red}${errMessage}${ANSI.reset}`);
          if (typeof test.error === 'object' && test.error.stack) {
            const stackLines = test.error.stack.split('\n').slice(1, 4).join('\n     ');
            console.log(`     ${ANSI.dim}${stackLines}${ANSI.reset}`);
          }
        }
      }
    }
  }

  summary.durationMs = Number((performance.now() - runnerStart).toFixed(2));

  // ==========================================================================
  // FINAL SUMMARY REPORT
  // ==========================================================================
  console.log('\n' + ANSI.bold + ANSI.cyan + '============================================================================' + ANSI.reset);
  console.log(ANSI.bold + ANSI.white + '                        E2E EXECUTION SUMMARY REPORT                        ' + ANSI.reset);
  console.log(ANSI.bold + ANSI.cyan + '============================================================================' + ANSI.reset);

  console.log(`\n  ${ANSI.bold}Suites Executed:${ANSI.reset}   ${summary.totalSuites}`);
  console.log(`  ${ANSI.bold}Total Test Cases:${ANSI.reset}  ${summary.totalTests}`);
  console.log(`  ${ANSI.bold}Total Assertions:${ANSI.reset}  ${summary.totalAssertions}`);
  console.log(`  ${ANSI.bold}Passed Tests:${ANSI.reset}      ${ANSI.green}${ANSI.bold}${summary.totalPassed}${ANSI.reset}`);
  console.log(`  ${ANSI.bold}Failed Tests:${ANSI.reset}      ${summary.totalFailed > 0 ? ANSI.red + ANSI.bold + summary.totalFailed + ANSI.reset : ANSI.green + '0' + ANSI.reset}`);
  console.log(`  ${ANSI.bold}Total Duration:${ANSI.reset}    ${summary.durationMs} ms`);

  // Tier breakdown
  const tierMap = new Map<string, { total: number; passed: number; failed: number; assertions: number; duration: number }>();
  for (const s of summary.suites) {
    const entry = tierMap.get(s.tier) || { total: 0, passed: 0, failed: 0, assertions: 0, duration: 0 };
    entry.total += s.total;
    entry.passed += s.passed;
    entry.failed += s.failed;
    entry.assertions += s.assertions;
    entry.duration += s.durationMs;
    tierMap.set(s.tier, entry);
  }

  console.log('\n' + ANSI.bold + ANSI.white + '--- TIER BREAKDOWN ---' + ANSI.reset);
  for (const [tier, data] of tierMap.entries()) {
    const statusTag = data.failed === 0 ? `${ANSI.green}✔ 100% PASS${ANSI.reset}` : `${ANSI.red}✘ ${data.failed} FAILED${ANSI.reset}`;
    console.log(
      `  ${ANSI.bold}${tier.padEnd(8)}:${ANSI.reset} ${data.passed}/${data.total} tests (${data.assertions} assertions) [${data.duration.toFixed(1)}ms] -> ${statusTag}`
    );
  }

  console.log('\n' + ANSI.bold + ANSI.cyan + '============================================================================' + ANSI.reset);

  if (summary.totalFailed === 0) {
    console.log(
      ANSI.bgGreen + ANSI.white + ANSI.bold + '   STATUS: ALL E2E REQUIREMENTS VERIFIED SUCCESSFULLY (EXIT CODE: 0)   ' + ANSI.reset + '\n'
    );
    process.exit(0);
  } else {
    console.log(
      ANSI.bgRed + ANSI.white + ANSI.bold + `   STATUS: ${summary.totalFailed} TEST(S) FAILED. VERIFICATION REJECTED (EXIT CODE: 1)   ` + ANSI.reset + '\n'
    );
    process.exit(1);
  }
}

main().catch((err) => {
  console.error(ANSI.red + 'Fatal error in E2E test runner:' + ANSI.reset, err);
  process.exit(1);
});
