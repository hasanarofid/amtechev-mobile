export const quantityFields = [
  ['actual_cable_length_m', 'Cable (m)', 1000, true],
  ['actual_extra_holes', 'Extra holes', 100],
  ['actual_hacking_length_m', 'Hacking & conceal (m)', 1000, true],
  ['actual_grounding_rods', 'Grounding rods', 100],
  ['actual_enclosure_boxes', 'Enclosure boxes', 50],
];

export function validQuantities(values) {
  return quantityFields.every(([key, , max, decimal]) => {
    const text = String(values[key] ?? '');
    return (decimal ? /^\d+(\.\d{1,2})?$/ : /^\d+$/).test(text) && Number(text) <= max;
  });
}

export function labourItems(quantities, rates) {
  const rods = Number(quantities.actual_grounding_rods);
  const work = [
    ['basic_installation', 1],
    ['extra_cable', Math.max(0, Number(quantities.actual_cable_length_m) - 5)],
    ['extra_hole', Number(quantities.actual_extra_holes)],
    ['hacking_conceal', Number(quantities.actual_hacking_length_m)],
    ['grounding_3_rods', rods >= 3 ? 1 : 0],
    ['additional_grounding_rod', rods >= 3 ? rods - 3 : rods],
    ['enclosure_box', Number(quantities.actual_enclosure_boxes)],
  ];
  return work.filter(([code, qty]) => rates[code] && qty > 0).map(([code, qty]) => {
    const rate = rates[code];
    const quantity = Number(qty.toFixed(2));
    return { code, quantity, category_name: rate.name, unit_rate: rate.effective_rate,
      subtotal: Number((quantity * rate.effective_rate).toFixed(2)) };
  });
}