export const getFilterInputId = (name, value) =>
  `filter-${name}-${String(value)
    .toLowerCase()
    .replaceAll(/[^a-z\d]+/g, '-')}`
