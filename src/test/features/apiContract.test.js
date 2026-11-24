// @vitest-environment node
import { it, expect } from 'vitest';
import { auditApi } from '../../../scripts/audit-api.mjs';

it('matches every exported API method and literal payload with the deployed backend schema', async () => {
  const report = await auditApi();
  expect(report.total).toBeGreaterThanOrEqual(85);
  expect(report.failures).toEqual([]);
  expect(report.callSiteWarnings).toEqual([]);
});
