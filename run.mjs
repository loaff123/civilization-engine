import {common,month,restore,snapshot,worlds} from './src/city.mjs';
import {readFileSync,writeFileSync,mkdirSync,renameSync,existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const out='experiments/runs';
const hash=x=>createHash('sha256').update(x).digest('hex');
const version=hash(['src/book.mjs','src/audit.mjs','src/city.mjs','MODEL.md','run.mjs'].map(x=>readFileSync(x,'utf8')).join('\n'));
mkdirSync(out,{recursive:true});
const save=(f,x)=>{writeFileSync(f+'.tmp',JSON.stringify(x));renameSync(f+'.tmp',f)};
function slice(s,p,opts={}){
 const c=restore(s),rows=[],snapshots={};
 for(let j=1;j<=240;j++){
  const {hh,...vals}=month(c,p,opts);
  const entries=c.b.log.filter(x=>x.from==='H0'||x.to==='H0');
  const interest=c.b.log.reduce((v,e)=>v+(e.type==='interest'?e.n:0),0);
  rows.push({...vals,h0:hh[0],entries,interest,eventCount:c.b.log.length,alive:c.f.length-c.dead.length});
  if(j%60===0)snapshots[j]=snapshot(c);
 }
 return {rows,snapshots};
}
function summarize(v){
 const sum=k=>v.rows.reduce((a,b)=>a+b[k],0),end=v.rows.at(-1);
 return {output:sum('output'),interest:sum('interest'),defaults:sum('defaults'),events:sum('eventCount'),jobs:sum('jobs')/240,unemployment:sum('unemployment')/240,
  finalHomes:end.units,finalPrice:end.price,finalWealth:end.wealth[1],finalH0:end.h0.cash-end.h0.debt,endFirms:end.alive};
}
const summary={version,households:500,shared:24,months:240,results:{},sensitivity:{},failureControl:null,failed:[]};
const t=performance.now();
const seeds=process.argv.includes('--pilot')?[541]:Array.from({length:10},(_,i)=>541+i);
for(const seed of seeds){
 const s=common(500,seed),start=hash(JSON.stringify(s));
 save(out+'/'+seed+'-root.json',s);summary.results[seed]={};
 for(const p of worlds){
  const path=out+'/'+seed+'-'+p+'.json';
  let v;
  if(process.argv.includes('--resume')&&existsSync(path)){
   const x=JSON.parse(readFileSync(path));
   if(x.version===version&&x.start===start&&x.seed===seed&&x.policy===p&&x.data.rows.length===240&&hash(JSON.stringify(x.data))===x.digest)v=x.data;
  }
  if(!v){
   try{v=slice(s,p)}catch(e){
    summary.failed.push([seed,p,String(e)]);save('experiments/failure.json',summary);throw e;
   }
   save(path,{version,start,seed,policy:p,digest:hash(JSON.stringify(v)),data:v});
  }
  summary.results[seed][p]=summarize(v);
 }
 assert.equal(start,hash(JSON.stringify(s)));
 if(seed===541){
  for(const rate of [2,4])summary.sensitivity[rate]=summarize(slice(s,'rate',{rate}));
  summary.sensitivity[3]=summary.results[seed].rate;
  const shutdown=slice(s,'base',{shutdown:true});
  summary.failureControl=summarize(shutdown);assert.equal(summary.failureControl.output,0);
 }
 console.log(seed,summary.results[seed].base.events,Math.round(performance.now()-t));
}
summary.seconds=(performance.now()-t)/1000;
save(process.argv.includes('--pilot')?'experiments/pilot.json':'experiments/full.json',summary);
