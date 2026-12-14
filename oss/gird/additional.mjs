export const additional={
  ILO_EPR_15:['ILO · Employment-to-population · 15+','%','ILOSTAT'],
  ILO_LFPR_15:['ILO · Labour force participation · 15+','%','ILOSTAT'],
  ILO_UNE_RT_15:['ILO · Unemployment · 15+','%','ILOSTAT'],
  ILO_UNE_RT_15_24:['ILO · Youth unemployment · 15–24','%','ILOSTAT'],
  MPD_POP:['Maddison · Population','thousand people','Maddison Project','Mid-year population. Cite the original studies listed below.'],
  MPD_PC_2011:['Maddison · Real GDP per capita growth','%','Maddison Project','Growth from consecutive years within each edition. Two flagged zeros omitted. Cite the original studies below.'],
  PWT_RGDPNA:['PWT · Real GDP growth','%','Penn World Table','Annual growth at constant national prices, calculated within each edition.'],
  UCDP_SB:['UCDP · State-based conflict','deaths','UCDP'],
  UCDP_NS:['UCDP · Non-state conflict','deaths','UCDP'],
  UCDP_OS:['UCDP · One-sided violence','deaths','UCDP']
};
export function asGrowth(pack){
  const values={};
  for(const [area,years] of Object.entries(pack.values)){
    for(const [year,current] of Object.entries(years)){
      const prior=years[year-1];
      if(!prior)continue;
      const rates=current.map((v,i)=>v==null||prior[i]==null||+prior[i]<=0?null:
        +((v-prior[i])*100/prior[i]).toPrecision(10));
      if(rates.some(v=>v!=null))(values[area]??={})[year]=rates;
    }
  }
  return {...pack,values,growth:true};
}
export function labourRows(values,a,b,y,fmt){
  const other=b!=='None';
  const years=Object.keys(values[a]).filter(t=>+t<=+y).sort();
  const delta=(v,p)=>v==null||p==null?'—':fmt(+(v-p).toPrecision(10));
  return years.map(t=>{
    const v=values[a][t][0],w=values[b]?.[t]?.[0];
    const prev=values[a][t-1]?.[0],prior=values[b]?.[t-1]?.[0];
    return {
      value:+v,peer:w==null?null:+w,axis:t,join:prev!=null,joinPeer:prior!=null&&prev!=null,
      title:'Reference year · '+t+(+t>2023?' · projection':''),big:fmt(v)+'%',
      flow:other?[a+' · '+v+'%',b+' · '+(w==null?'—':w+'%')]:[a+' · '+t,'Annual change · '+delta(v,prev)+' pp'],
      detail:other?a+' − '+b+' · '+delta(v,w)+' pp':'November 2023 estimates',
      cells:[+t>2023?t+' · projection':t,v,delta(v,prev),...(other?[w??'—',delta(w,prior),delta(v,w)]:[])]
    };
  });
}