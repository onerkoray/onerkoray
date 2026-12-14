export const nameOf = r => r.from + " → " + r.to;
export const cost = (r,n) => r.rate*n+(r.fixed ?? 0);
export const capacity = (r,w) => Math.floor((w.shillings*24-(r.fixed ?? 0))/r.rate);
export const share = (r,n,w) => (cost(r,n)*100/(24*w.shillings)).toFixed(2)+"%";

export function money(n) {
  const s=Math.floor(n/24), d=Math.floor(n%24/2);
  const pennies=(d || !(n%2) ? d : "")+(n%2 ? "½" : "")+"d";
  return [s && s+"s",(n%24 || !s) && pennies].filter(Boolean).join(" ");
}
