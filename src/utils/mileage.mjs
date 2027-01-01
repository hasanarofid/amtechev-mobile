export function mileageRouteUrl(baseAddress, customerAddress) {
  const origin = baseAddress?.trim();
  const destination = customerAddress?.trim();
  if (!origin || !destination) return null;
  return `https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(origin)}&destination=${encodeURIComponent(destination)}&travelmode=driving`;
}

export function requiresMileageProof(items) {
  return items.some((item) => item.code === 'mileage' && Number(item.quantity) > 0);
}

export function findMileageProof(evidences, id) {
  return evidences.find((ev) => ev.evidence_type === 'mileage_proof' && ev.is_mine && ev.file_path &&
    (id == null || String(ev.id) === String(id)));
}