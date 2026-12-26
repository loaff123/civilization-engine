import {start,common,month,restore,snapshot,ticket,worlds} from '../src/city.mjs';
import {Book} from '../src/book.mjs';
import {Audit} from '../src/audit.mjs';
import assert from 'node:assert/strict';
import {writeFileSync} from 'node:fs';
const checks=[];
function check(name,f){f();checks.push(name)}
const c=start(20,541),opening=snapshot(c);
const one=(type,a,b,n,q=0)=>{
 const e=c.b.post(type,a,b,n,q);c.audit.apply(e);return c.audit.reconcile(c.b.s);
};
const get=k=>c.b.get(k);
check('opening',()=>{
 assert.equal(get('G').cash,1000000);assert.equal(get('B').loans,1640000);assert.equal(get('B').deposits,1640000);
 assert.equal(get('L').homes,18);assert.equal(get('F0').goods,60);
});
check('deposit creation',()=>{
 one('loan','B','H0',1000);assert.equal(get('B').deposits,1641000);assert.equal(get('H0').cash,17000);
});
check('interest',()=>{one('interest','H0','B',10);assert.equal(get('B').equity,10);assert.equal(get('H0').owed,1000)});
check('principal',()=>{one('principal','H0','B',1000);assert.equal(get('H0').owed,0);assert.equal(get('B').loans,1640000)});
check('dividend',()=>{one('bankDividend','B','H0',10);assert.equal(get('B').equity,0);assert.equal(get('H0').cash,16000)});
check('writeoff',()=>{one('loan','B','H1',250);one('writeoff','B','H1',250);assert.equal(get('H1').owed,0);assert.equal(get('B').equity,-250)});
check('wage tax benefit',()=>{one('wage','F0','H0',1600);one('tax','H0','G',160);one('benefit','G','H1',800);assert.equal(get('H0').cash,17440)});
check('housing delay',()=>{one('build','G','H0',18000,1);assert.equal(get('G').homes,0);one('deliver','G','G',18000,1);assert.equal(get('G').homes,1)});
check('inventory',()=>{one('produce','F0','F0',900,9);one('consume','H0','F0',1320,8);assert.equal(get('F0').goods,61)});
check('rent',()=>{one('rent','H1','L',550);assert.equal(get('L').cash,200550)});
check('duplicate detected',()=>{const e=c.b.log.at(-1);assert.throws(()=>c.audit.apply(e),new RegExp('event '+e.id+' journal order'))});
check('bad amount detected',()=>{const e=structuredClone(c.b.log.at(-1));e.id++;e.lines[0][1].cash++;assert.throws(()=>c.audit.apply(e),new RegExp('event '+e.id+' unbalanced'))});
check('compensating error detected',()=>{const e=structuredClone(c.b.log.at(-1));e.id++;e.n++;assert.throws(()=>c.audit.apply(e),/terms of rent/)});
check('cross-book tamper',()=>{const altered=snapshot(c);altered.book.balances.H0.cash++;assert.throws(()=>restore(altered),/mismatch/)});
check('scarcity',()=>{const city=restore(opening);assert.equal(month(city).noHome,2)});
check('shutdown',()=>{assert.equal(month(restore(opening),'base',{shutdown:true}).unemployment,1)});
check('firm exit',()=>{
 const x=restore(opening);
 x.b.log=[];x.b.post('loan','B','F0',2000);x.b.post('tax','F0','G',122000);x.b.post('scrap','F0','F0',6000,60);x.audit.ingest(x.b.log,x.b.s);
 for(let i=0;i<3;i++)month(x,'base',{shutdown:true});
 assert.deepEqual(x.dead,['F0']);assert.equal(x.b.get('F0').owed,0);assert.equal(month(x).jobs,0);
});
const joint=common(20,541),city=restore(joint);
check('identical shocks',()=>{const a=ticket(541,8,7,1);ticket(541,8,5,2);assert.equal(ticket(541,8,7,1),a)});
check('zero effect',()=>{
 const d=restore(joint);for(let i=0;i<24;i++){const a=month(city),b=month(d,'rate',{rate:1});assert.deepEqual(a,b);assert.deepEqual(city.b.log,d.b.log)}
});
check('resume',()=>{const d=restore(snapshot(city));for(let i=0;i<12;i++)assert.deepEqual(month(city),month(d));assert.deepEqual(snapshot(d),snapshot(city))});
check('integer rent & construction cost',()=>{
 const x=restore(joint);for(let i=0;i<3;i++){const v=month(x,'housing');assert.equal(v.units,18);assert.equal(x.b.log.find(e=>e.type==='build').n,18000)}
 assert.equal(month(x,'housing').units,19);
});
const tiny=start(20,541),journal=tiny.opening.slice(),history=[];
for(let i=0;i<24;i++){history.push(month(tiny));journal.push(...tiny.b.log)}
const cases={};
for(const p of worlds){
 const x=restore(snapshot(tiny)),log=[],rows=[];
 for(let j=0;j<24;j++){rows.push(month(x,p));log.push(...x.b.log)}
 const audit=new Audit(Object.keys(x.b.s.balances));audit.ingest(journal.concat(log),x.b.s);
 cases[p]={log,rows,final:x.b.s};
}
check('four independent replays',()=>{assert.notDeepEqual(cases.rate.final,cases.base.final);assert.equal(cases.housing.rows[11].units,22)});
writeFileSync('experiments/small.json',JSON.stringify({n:20,seed:541,journal,history,cases}));
check('no borrowers exposed within first 12 months',()=>{
 const first=w=>cases[w].log.filter(e=>e.m<=36);
 assert.deepEqual(first('rate'),first('base'));
 const changed=cases.rate.log.find((x,i)=>JSON.stringify(x)!==JSON.stringify(cases.base.log[i]));
 assert.equal(changed.m,44);
});
writeFileSync('experiments/tests.json',JSON.stringify({checks},null,2));
console.log(checks.length,'passed',journal.length,'common events',worlds.map(p=>cases[p].log.length));
