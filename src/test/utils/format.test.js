import { describe, it, expect } from 'vitest';
import { formatCurrency, generateId } from '../../utils/format';

describe('formatCurrency', () => {
  it('formats a number as Nigerian Naira', () => {
    expect(formatCurrency(12000)).toBe('₦12,000');
  });

  it('handles zero', () => {
    expect(formatCurrency(0)).toBe('₦0');
  });

  it('handles null/undefined with fallback', () => {
    expect(formatCurrency(null)).toBe('₦0');
    expect(formatCurrency(undefined)).toBe('₦0');
  });

  it('formats decimal values', () => {
    expect(formatCurrency(1500.5)).toBe('₦1,500.5');
  });
});

describe('generateId', () => {
  it('returns a string', () => {
    const id = generateId();
    expect(typeof id).toBe('string');
    expect(id.length).toBeGreaterThan(0);
  });

  it('prepends prefix when provided', () => {
    const id = generateId('FM');
    expect(id).toMatch(/^FM-/);
  });

  it('generates unique IDs', () => {
    const a = generateId();
    const b = generateId();
    expect(a).not.toBe(b);
  });
});
