import test from 'node:test';
import assert from 'node:assert/strict';
import { reportLink, reportPeriod } from '../src/utils/reportPeriod.mjs';
import { labourItems, validQuantities } from '../src/utils/autoClaim.mjs';

test('dashboard links preserve local calendar dates and the selected group', () => {
  const now = new Date(2027, 0, 1, 0, 10);
  const range = reportPeriod('7d', {}, now);
  assert.deepEqual(range, { from: '2026-12-26', to: '2027-01-01' });
  assert.deepEqual(reportPeriod('today', {}, now), { from: '2027-01-01', to: '2027-01-01' });
  assert.deepEqual(reportPeriod('custom', { month: '2028-02' }), { from: '2028-02-01', to: '2028-02-29' });
  assert.deepEqual(reportLink('admin-assign', 'completed_jobs', range, 5), {
    pathname: '/(tabs)/admin-assign', params: { ...range, filter: 'completed_jobs', reportKey: '5' },
  });
  assert.deepEqual(reportPeriod('all'), {});
});

test('Auto Claim preview uses confirmed work and excludes mileage from labour', () => {
  const values = { actual_cable_length_m: '10', actual_extra_holes: '0', actual_hacking_length_m: '0', actual_grounding_rods: '4', actual_enclosure_boxes: '0' };
  assert.ok(validQuantities(values));
  assert.equal(validQuantities({ ...values, actual_cable_length_m: '' }), false);
  assert.equal(validQuantities({ ...values, actual_extra_holes: '1.5' }), false);
  const rates = { basic_installation: { effective_rate: 250 }, extra_cable: { effective_rate: 20 }, grounding_3_rods: { effective_rate: 80 }, additional_grounding_rod: { effective_rate: 30 }, mileage: { effective_rate: 0.7 } };
  assert.deepEqual(labourItems(values, rates).map((item) => item.subtotal), [250, 100, 80, 30]);
});