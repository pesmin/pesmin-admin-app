import { describe, expect, it } from 'vitest';
import { formatMoney } from './revenue.component';

describe('formatMoney', () => {
  it('treats USD as cents and VND as whole dong', () => {
    expect(formatMoney(12345, 'USD')).toBe('$123.45');
    expect(formatMoney(1500000, 'VND')).toContain('1.500.000');
  });
});
