// Mirror agc v0.12.1 src/reading.rs, including signed 64-bit limits.
export function decode(raw) {
  if (raw === "...") return {status:"Unavailable", value:null};
  if (!/^\*?[0-9]+M?$/.test(raw)) return {status:"Invalid entry", value:null};
  const factor = raw.endsWith("M") ? 1000000n : 1000n;
  const value = BigInt(raw.replace(/[*M]/g,"")) * factor;
  if (value > 9223372036854775807n) return {status:"Out of range", value:null};
  return {status:raw.startsWith("*") ? "Estimated or provisional" : "Reported", value, factor};
}
