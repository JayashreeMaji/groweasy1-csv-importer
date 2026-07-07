/**
 * Splits an array into chunks of at most `size` items, preserving order.
 * @param {Array<T>} items
 * @param {number} size
 * @returns {Array<Array<T>>}
 */
function chunk(items, size) {
  if (size <= 0) return [items];
  const chunks = [];
  for (let i = 0; i < items.length; i += size) {
    chunks.push(items.slice(i, i + size));
  }
  return chunks;
}

module.exports = { chunk };
