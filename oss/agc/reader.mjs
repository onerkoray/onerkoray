import {decode} from "./decode.mjs";

function navigate(){
  const active=location.hash==="#ledger";
  document.getElementById("overview").hidden=active;
  document.getElementById("ledger").hidden=!active;
  document.getElementById(active?"home":"book").removeAttribute("aria-current");
  document.getElementById(active?"book":"home").setAttribute("aria-current","page");
  window.scrollTo(0,0);
}
window.addEventListener("hashchange",navigate);
navigate();
const examples = [
  ["Signal Bay","*42","56"],
  ["East Quay","840","1M"],
  ["North Pier","65","48"],
  ["Cape Relay","...","37"],
  ["Hill Station","0","16"]
];
const format = n => n.toLocaleString("en-US");
const rows = document.getElementById("rows");
const readingsByRow = new Map();
function totals(){
  let a=0n,b=0n,count=0;
  for(const [x,y] of readingsByRow.values()){
    if(x===null || y===null)continue;
    a+=x;
    b+=y;
    count++;
  }
  document.getElementById("totals").textContent = count
    ? `Matched stations · ${count} of ${readingsByRow.size}   /   A  ${format(a)}   /   B  ${format(b)}   /   Change  ${b>a?"+":""}${format(b-a)}`
    : "No stations have a valid count in both editions.";
}
function addRow([name,a,b],custom=false) {
  const row = document.createElement("div");
  row.className = "grid record";
  row.innerHTML = `<strong>${name}</strong>` + ["A","B"].map(letter =>
    `<label><b>Edition ${letter}</b><input aria-label="${name} edition ${letter}" autocomplete="off" spellcheck="false" maxlength="32"><small></small></label>`
  ).join("") + '<div class="chart" aria-live="polite"></div><output></output>';
  const fields = [...row.querySelectorAll("input")];
  const chart = row.querySelector(".chart");
  if(custom){
    const input=document.createElement("input");
    input.setAttribute("aria-label","Station name");
    input.placeholder=name;
    input.maxLength=60;
    input.autocomplete="off";
    const remove=document.createElement("button");
    remove.textContent="Remove";
    remove.onclick=()=>{
      row.remove();
      readingsByRow.delete(row);
      totals();
      document.getElementById("add").focus();
    };
    row.firstChild.replaceChildren(input,remove);
  }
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
    readingsByRow.set(row,[x,y]);
    totals();
    const delta = x === null || y === null ? null : y-x;
    row.querySelector("output").value = delta === null ? "—" : (delta>0n ? "+" : "")+format(delta);
  }
  row.oninput = render;
  fields[0].value=a;
  fields[1].value=b;
  rows.append(row);
  render();
  if(custom)row.querySelector("input").focus();
}
function restore(){
  rows.replaceChildren();
  readingsByRow.clear();
  for(const entry of examples)addRow(entry);
}
let serial=0;
document.getElementById("add").onclick=()=>addRow(["Station "+(++serial),"...","..."],true);
document.getElementById("reset").onclick=restore;
restore();
