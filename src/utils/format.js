/**
 * Extract 1-2 uppercase avatar initials from a user's full name.
 */
export function getInitials(name, fallback = 'US') {
  if (typeof name !== 'string' || !name.trim()) return fallback;
  const parts = name.trim().split(/\s+/);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
  }
  return parts[0].slice(0, 2).toUpperCase();
}

/**
 * Format numeric amount into Malaysian Ringgit (e.g. RM250.00).
 */
export function formatCurrency(amount) {
  const num = Number(amount);
  const safe = Number.isFinite(num) ? num : 0;
  return `RM${safe.toFixed(2)}`;
}

/**
 * Safely extract YYYY-MM-DD from an ISO or date string.
 */
export function formatShortDate(value, fallback = '-') {
  if (!value) return fallback;
  const str = String(value).trim();
  return str.length >= 10 ? str.slice(0, 10) : str || fallback;
}

/**
 * Check whether an ISO/YYYY-MM-DD date string matches a ModernDateFilter state.
 */
export function matchesDateFilter(dateStr, dateFilter) {
  if (!dateFilter) return true;
  const { month, from, to } = dateFilter;
  if (!month && !(from && to)) return true;
  if (!dateStr) return false;
  const short = String(dateStr).trim().slice(0, 10);
  if (from && to) {
    return short >= from && short <= to;
  }
  if (month) {
    return short.startsWith(month);
  }
  return true;
}

/**
 * Calculate total claim amount from base installation, actual costs, and rate quantities.
 */
export function calculateClaimTotal(details = {}, ratesMap = {}) {
  const toNonNegative = (v) => {
    const n = Number(v);
    return Number.isFinite(n) && n > 0 ? n : 0;
  };

  const basic = toNonNegative(details.basicAmount ?? 250);
  const transport = toNonNegative(details.transport);
  const material = toNonNegative(details.material);
  const extraCable = toNonNegative(details.extraCable) * toNonNegative(ratesMap.extra_cable ?? 20);
  const extraHole = toNonNegative(details.extraHole) * toNonNegative(ratesMap.extra_hole ?? 30);
  const hacking = toNonNegative(details.hacking) * toNonNegative(ratesMap.hacking ?? 50);
  const grounding = details.grounding ? toNonNegative(ratesMap.grounding ?? 250) : 0;
  const extraRod = toNonNegative(details.extraRod) * toNonNegative(ratesMap.extra_rod ?? 30);
  const enclosure = toNonNegative(details.enclosure) * toNonNegative(ratesMap.enclosure ?? 50);

  return Number(
    (basic + transport + material + extraCable + extraHole + hacking + grounding + extraRod + enclosure).toFixed(2)
  );
}
