import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateClaimTotal,
  formatCurrency,
  formatShortDate,
  getInitials,
} from '../src/utils/format.js';

test('getInitials extracts uppercase initials safely', () => {
  assert.equal(getInitials('Ahmad Razak'), 'AR');
  assert.equal(getInitials('Nurul Aina Binti Ali'), 'NA');
  assert.equal(getInitials('Farah'), 'FA');
  assert.equal(getInitials('', 'AD'), 'AD');
  assert.equal(getInitials(null, 'FN'), 'FN');
});

test('formatCurrency formats numbers into RM with 2 decimals', () => {
  assert.equal(formatCurrency(250), 'RM250.00');
  assert.equal(formatCurrency('0.70'), 'RM0.70');
  assert.equal(formatCurrency(250 + 0.7), 'RM250.70');
  assert.equal(formatCurrency('440.5'), 'RM440.50');
  assert.equal(formatCurrency(NaN), 'RM0.00');
});

test('formatShortDate extracts YYYY-MM-DD safely', () => {
  assert.equal(formatShortDate('2026-12-10T20:15:00Z'), '2026-12-10');
  assert.equal(formatShortDate(null), '-');
});

test('calculateClaimTotal sums base, actual costs, and extras accurately', () => {
  const total = calculateClaimTotal({
    basicAmount: 250,
    transport: 35.5,
    material: 60,
    extraCable: 2, // 2 * 20 = 40
    extraHole: 1, // 1 * 30 = 30
    hacking: 1, // 1 * 50 = 50
    grounding: true, // 250
    extraRod: 1, // 1 * 30 = 30
    enclosure: 1, // 1 * 50 = 50
  });
  assert.equal(total, 795.5);
});

test('calculateClaimTotal clamps negative or invalid values to zero', () => {
  const total = calculateClaimTotal({
    basicAmount: 250,
    transport: -50,
    material: 'abc',
    extraCable: -3,
  });
  assert.equal(total, 250);
});
