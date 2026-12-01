/** Parses "150 × 120 cm" (height × width) into centimetres. */
export function parseDimensions(dimensions: string, aspect: number) {
  const m = dimensions.match(/(\d+(?:\.\d+)?)\s*[×x]\s*(\d+(?:\.\d+)?)/);
  if (!m) return { height: 100, width: 100 * aspect };
  return { height: Number(m[1]), width: Number(m[2]) };
}
