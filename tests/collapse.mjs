import {common,month,restore,worlds,snapshot} from '../src/city.mjs';
import {readFileSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const seed=541,root=common(500,seed),out={};
// Mark every unsold good at full sale price. Loans and repayments cannot add to net value.
const worth=(x,k)=>{const a=x.b.get(k);return a.cash+165*a.goods-a.owed};
for(const p of worlds){
 const c=restore(root);
 const expected=JSON.parse(readFileSync('experiments/runs/'+seed+'-'+p+'.json')).data;
 let jobs=0,paid=0,written=0,scrapped=0;
 const exits=[];
 for(let i=1;i<=240;i++){
  const prior=Object.fromEntries(c.f.map(k=>[k,worth(c,k)]));
  const r=month(c,p),delta={};
  for(const k of c.f)delta[k]=0;
  for(const e of c.b.log){
   if(e.type==='produce'){jobs++;delta[e.from]+=165*e.qty}
   if(e.type==='wage')delta[e.from]-=e.n;
   if(e.type==='interest'&&e.from.startsWith('F')){paid+=e.n;delta[e.from]-=e.n}
   if(e.type==='writeoff'&&e.to.startsWith('F')){written+=e.n;delta[e.to]+=e.n;exits.push([e.m,e.to])}
   if(e.type==='scrap'){scrapped+=165*e.qty;delta[e.from]-=165*e.qty}
  }
  for(const k of c.f)assert.equal(worth(c,k)-prior[k],delta[k],p+' '+i+' '+k);
  if(i%60===0)assert.deepEqual(snapshot(c),expected.snapshots[i]);
  assert.equal(r.output,r.jobs*r.outputPerJob);
 }
 const margin=(p==='productivity'?11:9)*165-1600;
 out[p]={jobs,margin,operatingMargin:margin*jobs,paid,written,scrapped,exits};
}
writeFileSync('experiments/collapse.json',JSON.stringify(out,null,2));
console.log('Reconciled 9600 firm-months and 16 saved checkpoints');
