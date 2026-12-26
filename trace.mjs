// Recreate any month on a 500-household branch, retaining the original journal.
import {common,month,restore,worlds,snapshot} from './src/city.mjs';
import {readFileSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const [seedArg='541',policy='rate',monthArg='97',owner='*']=process.argv.slice(2);
const seed=Number(seedArg),m=Number(monthArg);
assert(Number.isInteger(seed)&&seed>=541&&seed<=550&&Number.isInteger(m)&&m>=25&&m<=264&&worlds.includes(policy));
const part=JSON.parse(readFileSync('experiments/runs/'+seed+'-'+policy+'.json')).data;
const j=Math.floor((m-25)/60)*60;
const initial=j?part.snapshots[j]:common(500,seed);
const c=restore(initial);let stats,start;
for(let i=25+j;i<=m;i++){
 if(i===m)start=snapshot(c);
 stats=month(c,policy);const ref=part.rows[i-25];
 assert.deepEqual(stats.hh[0],ref.h0);assert.equal(c.b.log.length,ref.eventCount);
 const {hh,...rest}=stats;
 for(const [k,v] of Object.entries(rest))assert.deepEqual(v,ref[k]);
}
const journal=c.b.log.filter(e=>owner==='*'||e.from===owner||e.to===owner);
writeFileSync('experiments/trace.json',JSON.stringify({seed,policy,m,owner,stats,start,journal,end:snapshot(c)}));
console.log(seed,policy,m,owner,journal.length,'events');
