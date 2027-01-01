export function reportPeriod(period, custom = {}, now = new Date()) {
  const date = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  if (custom.from && custom.to) return { from: custom.from, to: custom.to };
  if (custom.month) {
    const [year, month] = custom.month.split('-').map(Number);
    return { from: `${custom.month}-01`, to: date(new Date(year, month, 0)) };
  }
  if (period === 'today') return { from: date(now), to: date(now) };
  if (period === '7d') return { from: date(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 6)), to: date(now) };
  if (period === 'month') return { from: date(new Date(now.getFullYear(), now.getMonth(), 1)), to: date(now) };
  return {};
}

export function reportLink(screen, filter, range, now = Date.now()) {
  return { pathname: `/(tabs)/${screen}`, params: { ...range, filter, reportKey: String(now) } };
}