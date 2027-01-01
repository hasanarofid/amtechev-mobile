import test from 'node:test';
import assert from 'node:assert/strict';
import { findMileageProof, mileageRouteUrl, requiresMileageProof } from '../src/utils/mileage.mjs';

test('Maps route uses the registered base and customer site, never device location', () => {
  const url = new URL(mileageRouteUrl('  Base A & B ', 'Lot 1, Shah Alam'));
  assert.equal(url.searchParams.get('origin'), 'Base A & B');
  assert.equal(url.searchParams.get('destination'), 'Lot 1, Shah Alam');
  assert.equal(url.searchParams.get('travelmode'), 'driving');
  assert.equal(mileageRouteUrl('', 'Site'), null);
  assert.equal(mileageRouteUrl('Base', undefined), null);
});

test('only positive mileage needs a screenshot', () => {
  assert.equal(requiresMileageProof([{ code: 'mileage', quantity: 0 }]), false);
  assert.equal(requiresMileageProof([{ code: 'extra_cable', quantity: 1 }]), false);
  assert.equal(requiresMileageProof([{ code: 'mileage', quantity: '1' }]), true);
});

test('review uses the chosen screenshot belonging to this installer', () => {
  const proof = { id: 3, is_mine: true, evidence_type: 'mileage_proof', file_path: 'route.jpg' };
  const files = [{ ...proof, id: 5, is_mine: false }, { ...proof, id: 4, evidence_type: 'work_photo' }, proof];
  assert.equal(findMileageProof(files), proof);
  assert.equal(findMileageProof(files, '3'), proof);
  assert.equal(findMileageProof(files, '5'), undefined);
  assert.equal(findMileageProof(files, '4'), undefined);
});