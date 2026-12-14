import {decode} from "./decode.mjs";

const root = document.documentElement;
root.dataset.theme = matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark";
document.querySelector("#theme").onclick = () => {
  root.dataset.theme = root.dataset.theme === "dark" ? "light" : "dark";
};
const examples = [
  ["Signal Bay","*42","56"],
  ["East Quay","840","1M"],
  ["North Pier","65","48"],
  ["Cape Relay","...","37"],
  ["Hill Station","0","16"]
];
const format = n => n.toLocaleString("en-US");
const reset = [];
for (const [name,a,b] of examples) {
  const row = document.createElement("div");
  row.className = "grid record";
  row.innerHTML = `<strong>${name}</strong>` + ["A","B"].map(letter =>
    `<label><b>Edition ${letter}</b><input aria-label="${name} edition ${letter}" autocomplete="off" spellcheck="false" maxlength="32"><small></small></label>`
  ).join("") + '<div class="chart" aria-live="polite"></div><output></output>';
  const fields = [...row.querySelectorAll("input")];
  const chart = row.querySelector(".chart");
  function render() {
    const readings = fields.map(field => decode(field.value));
    const top = readings.reduce((max,r) => r.value > max ? r.value : max,1n);
    chart.replaceChildren();
    readings.forEach(({value,status},i) => {
      const field = fields[i];
      field.nextElementSibling.textContent = status;
      field.setAttribute("aria-invalid",value === null && status !== "Unavailable" ? "true":"false");
      const bar = document.createElement("div");
      const meter = document.createElement("progress");
      meter.max = 1000;
      meter.value = value === null ? 0 : Number(value*1000n/top);
      meter.setAttribute("aria-hidden","true");
      bar.append(i ? "B" : "A",meter,value === null ? "—" : format(value));
      chart.append(bar);
    });
    const [x,y] = readings.map(r=>r.value);
    const delta = x === null || y === null ? null : y-x;
    row.querySelector("output").value = delta === null ? "—" : (delta>0n ? "+" : "")+format(delta);
  }
  row.oninput = render;
  reset.push(()=>{fields[0].value=a; fields[1].value=b; render();});
  document.querySelector("#rows").append(row);
}
const restore = () => reset.forEach(fn=>fn());
document.querySelector("#reset").onclick = restore;
restore();
