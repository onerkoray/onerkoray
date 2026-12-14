export const terms='https://www.worldbank.org/ext/en/legal/terms-conditions/datasets';
export const aggregates={WLD:'World',MEA:'Middle East & North Africa',AFW:'Western & Central Africa',ECS:'Europe & Central Asia',LCN:'Latin America & Caribbean',EAS:'East Asia & Pacific',NAC:'North America',AFE:'Eastern & Southern Africa',CHI:'Channel Islands',SSF:'Sub-Saharan Africa',SAS:'South Asia'};
export const bank={};
function add(key,label,unit,note){
  bank[key]=[label,unit,'World Bank',note];
}
for(const [code,name] of Object.entries({DECT:'Total external debt',DPPG:'Public & publicly guaranteed debt',MLAT:'Multilateral debt'})){
  add('DT.DOD.'+code+'.CD','IDS · '+name,'million current USD','Debt stocks. The 2021 series starts a separate archive track.');
}
add('GEP_GDP','GEP · Real GDP growth','%','Calendar years. Current and future estimates are marked and excluded from revision deltas. Earlier years may still be estimates. Differences in percentage points.');
add('WDI_SI_POV_GINI','WDI · Gini index','index points','World Bank estimates only. Distribution and source history only. No independent revision deltas or SWIID joins. One flagged zero is omitted.');
const measures={
  PLI:['Price level','world = 100'],PPP:['PPP conversion','local currency per international dollar'],
  PPP_PC:['PPP per person','PPP USD/person'],PPP_TOTAL:['PPP total','billion PPP USD'],
  USD_PC:['USD per person','USD/person'],USD_TOTAL:['USD total','billion USD']
};
for(const [key,title] of Object.entries({GDP:'GDP',AIC:'Actual individual consumption',HEALTH:'Health',EDUCATION:'Education'})){
  for(const [code,[metric,unit]] of Object.entries(measures)){
    add('ICP_'+key+'_'+code,'ICP · '+title+' · '+metric,unit,code==='PPP'?
      'Local currencies may differ or change. Differences are disabled pending currency review.':
      'Benchmark cycle and publication year differ. Compare only the same reference year.');
  }
}
for(const [base,line] of [['2017','$2.15'],['2021','$3.00']]){
  const suffix=' · '+base+' PPP';
  const note=line+' per day at '+base+' PPP. Values are fractions. Changes require matching survey context. Country gaps are suppressed.';
  add('PIP_GROUP_'+base,'PIP · Regional headcount'+suffix,'fraction','2022 regional estimates. '+note);
  add('PIP_LINEUP_'+base,'PIP · Filled headcount'+suffix,'fraction','2022 gap-filled estimates. '+note);
  for(const [metric,title] of Object.entries({headcount:'Headcount',poverty_gap:'Poverty gap',poverty_severity:'Poverty severity'})){
    for(const basis of ['income','consumption']){
      add('PIP_'+metric+'_'+base+'_'+basis,'PIP · '+title+' · '+basis+suffix,'fraction',note);
    }
  }
}
export function screen(pack,id,y){
  const currency=id.endsWith('_PPP'), pip=id.startsWith('PIP_');
  const projection=i=>id==='GEP_GDP' && +y>=Number(pack.editions[i][1].slice(0,4));
  function adjacent(code,i){
    if(!i||currency||id==='WDI_SI_POV_GINI')return false;
    if(!pack.tracks)return true;
    const [track,n]=pack.tracks[i], [prior,m]=pack.tracks[i-1];
    if(track!==prior||n!==m+1||projection(i)||projection(i-1))return false;
    const ctx=pack.contexts?.[code]?.[y];
    return !pip||Boolean(ctx?.[i]&&ctx[i]===ctx[i-1]);
  }
  return {adjacent,projection,gap:!pip&&!currency};
}