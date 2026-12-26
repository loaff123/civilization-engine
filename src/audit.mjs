// No imports. Decode postings from the journal using an independent full balance vector.
const names=['cash','goods','homes','build','loans','owed','deposits','equity'];
const requireAt=(v,e,msg)=>{if(!v)throw Error('event '+e.id+' '+msg)};
export class Audit{
 constructor(ids){
  this.id=0;this.month=0;this.stock=0;this.units=0;this.work=0;
  this.b=Object.fromEntries(ids.map(id=>[id,Array(8).fill(0)]));
 }
 apply(e){
  const {id,m,from:a,to:b,type:t,n,qty:q,lines}=e;
  requireAt(id===this.id+1&&Number.isSafeInteger(m)&&m>=this.month,e,'journal order');
  requireAt(Number.isSafeInteger(n)&&n>0&&Number.isSafeInteger(q)&&q>=0,e,'amount');
  const internal=['deliver','produce','endowHomes','endowGoods','scrap'].includes(t);
  requireAt(internal?a===b:a!==b,e,'counterparty');
  requireAt(lines.length===(internal?1:2)&&lines[0][0]===a&&(internal||lines[1][0]===b),e,'missing leg');
  const [d,r]=lines.map(([k,x])=>{
   requireAt(Object.hasOwn(this.b,k)&&Object.keys(x).every(f=>names.includes(f)),e,'unknown account');
   const v=names.map(f=>Object.hasOwn(x,f)?x[f]:0);
   requireAt(v.every(Number.isSafeInteger),e,'fractional');
   requireAt(v[0]+100*v[1]+18000*(v[2]+v[3])+v[4]===v[5]+v[6]+v[7],e,'unbalanced '+k);
   return v;
  });
  const ck=x=>requireAt(x,e,'terms of '+t);
  if(t==='loan')ck(a==='B'&&d[4]===n&&d[6]===n&&r[0]===n&&r[5]===n);
  else if(t==='principal')ck(b==='B'&&d[0]===-n&&d[5]===-n&&r[4]===-n&&r[6]===-n);
  else if(t==='interest')ck(b==='B'&&d[0]===-n&&r[6]===-n&&r[7]===n);
  else if(t==='writeoff')ck(a==='B'&&d[4]===-n&&r[5]===-n&&d[7]===-n&&r[7]===n);
  else if(t==='bankDividend')ck(a==='B'&&d[6]===n&&r[0]===n&&d[7]===-n);
  else if(t==='endowHomes'){ck(n===q*18000&&d[2]===q);this.units+=q}
  else if(t==='build'){ck(n===q*18000&&d[3]===q&&d[0]===-n&&r[0]===n);this.work+=q}
  else if(t==='deliver'){ck(n===q*18000&&d[3]===-q&&d[2]===q);this.work-=q;this.units+=q}
  else if(t==='produce'||t==='endowGoods'){ck(n===q*100&&d[1]===q);this.stock+=q}
  else if(t==='scrap'){ck(n===q*100&&d[1]===-q);this.stock-=q}
  else if(t==='consume'){ck(q*165===n&&d[0]===-n&&r[0]===n&&r[1]===-q);this.stock-=q}
  else ck(['wage','tax','dividend','rent','benefit','endowCash'].includes(t)&&d[0]===-n&&r[0]===n&&d[7]===-n&&r[7]===n);
  const add=(k,v)=>{
   const bal=this.b[k];
   for(let i=0;i<8;i++){
    const next=bal[i]+v[i];
    requireAt(Number.isSafeInteger(next)&&(i===7||next>=0),e,'invalid balance '+k);
    bal[i]=next;
   }
  };
  add(a,d);if(!internal)add(b,r);
  this.month=m;this.id=id;
 }
 reconcile(state){
  const totals=Array(8).fill(0),e={id:this.id};
  requireAt(this.id===state.serial&&Object.keys(state.balances).length===Object.keys(this.b).length,e,'book size');
  for(const [k,v] of Object.entries(this.b)){
   for(let i=0;i<8;i++){
    requireAt(v[i]===state.balances[k][names[i]],e,'book mismatch '+k);
    totals[i]+=v[i];
   }
   requireAt(v[0]+100*v[1]+18000*(v[2]+v[3])+v[4]===v[5]+v[6]+v[7],e,'balance sheet '+k);
  }
  requireAt(totals[0]===totals[6]&&totals[4]===totals[5],e,'financial clearing');
  requireAt(totals[1]===this.stock&&totals[2]===this.units&&totals[3]===this.work,e,'physical stock');
  return totals;
 }
 ingest(log,state){for(const e of log)this.apply(e);return this.reconcile(state)}
}
