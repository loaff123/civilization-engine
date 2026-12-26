import {Book} from './book.mjs';
import {Audit} from './audit.mjs';
const ids=(n,s)=>Array.from({length:n},(_,i)=>s+i);
const fields=['jobs','output','defaults','constructed','rent','consumption'];
export function ticket(seed,m,i,kind){
 let z=(Math.imul(seed,7919)^Math.imul(m,0x9e3779b1)^Math.imul(i+1,0x85ebca6b)^Math.imul(kind,0xc2b2ae35))>>>0;
 z=Math.imul(z^(z>>>16),0x7feb352d);z=Math.imul(z^(z>>>15),0x846ca68b);
 return (z^(z>>>16))>>>0;
}
export function start(n=20,seed=42){
 if(!Number.isSafeInteger(n)||n<2||n>10000)throw Error('households');
 const h=ids(n,'H'),f=ids(Math.ceil(n/50),'F');
 const b=new Book();
 for(const id of ['B','G','L',...h,...f])b.open(id);
 const initial=n*(16000+50000+10000)+6000*Math.floor(n/f.length)*f.length;
 b.post('loan','B','G',initial);
 for(const id of h)b.post('endowCash','G',id,16000);
 for(const id of f){b.post('endowCash','G',id,6000*Math.floor(n/f.length));b.post('endowGoods',id,id,Math.floor(n/f.length)*300,Math.floor(n/f.length)*3)}
 b.post('endowCash','G','L',10000*n);
 b.post('endowHomes','L','L',18000*Math.floor(n*92/100),Math.floor(n*92/100));
 const audit=new Audit(Object.keys(b.s.balances));audit.ingest(b.log,b.s);
 return {b,audit,h,f,seed,arrears:{},dead:[],due:{},base:0,opening:b.log};
}
export function snapshot(c){
 const {b,audit,opening,...rest}=c;
 return structuredClone({book:b.s,verified:{...audit},...rest});
}
export function restore(s){
 const {book,verified,...rest}=structuredClone(s);
 const b=new Book(book),audit=Object.assign(new Audit([]),verified);
 audit.reconcile(b.s);
 return {b,audit,...rest};
}
export function month(c,policy='base',options={}){
 const {b,audit,h,f,seed}=c,n=h.length,m=++b.s.month;
 b.log=[];
 const get=k=>b.get(k);
 const post=(...x)=>b.post(...x);
 const live=f.filter(k=>!c.dead.includes(k));
 const rank=kind=>h.map((id,i)=>[ticket(seed,m,i,kind),id]).sort((a,b)=>a[0]-b[0]).map(z=>z[1]);
 const a=Object.fromEntries(fields.map(k=>[k,0]));
 const jobs={},rent={},income=Object.fromEntries(h.map(k=>[k,0])),homes={};
 const rate=policy==='rate'?options.rate??3:1;
 const output=policy==='productivity'?11:9;
 const price=(units)=>Math.max(280,480+Math.floor((n-units)*700/n));
 if(c.due[m]){
  const q=c.due[m];post('deliver','G','G',q*18000,q);delete c.due[m];a.constructed+=q;
 }
 const units=get('G').homes+get('L').homes;
 const cost=price(units);
 if(!c.base)c.base=8*165+cost;
 const build=Math.min(Math.ceil(n/50),Math.ceil(n*1.08)-units-get('G').build,Math.floor(get('G').cash/18000));
 if(policy==='housing'&&build>0){
  const workers=rank(9);
  for(let i=0;i<build;i++){post('build','G',workers[i],18000,1);income[workers[i]]+=18000}
  c.due[m+3]=build;
 }
 const seekers=rank(1);
 for(const id of live){
  const firm=get(id),market=Math.floor(n/live.length);
  const desired=market*(10+ticket(seed,m,+id.slice(1),3)%5);
  const count=options.shutdown?0:Math.min(Math.ceil(n/live.length),n-a.jobs,Math.max(0,Math.ceil((desired-firm.goods)/output)));
  for(let j=0;j<count;j++){
   if(firm.cash<1600){
    const loan=1600-firm.cash;if(firm.owed+loan>market*12000)break;
    post('loan','B',id,loan);
   }
   const k=seekers[a.jobs++];jobs[k]=id;
   post('wage',id,k,1600);post('tax',k,'G',160);income[k]+=1440;
   post('produce',id,id,100*output,output);a.output+=output;
  }
 }
 for(const k of seekers)if(!jobs[k]&&get('G').cash>=800){post('benefit','G',k,800);income[k]+=800}
 const tenants=rank(2);let occupied=0;
 for(const k of tenants){
  if(occupied>=units)break;
  const bank=get(k),short=cost-bank.cash;
  if(short>0&&bank.owed+short<=8000)post('loan','B',k,short);
  if(bank.cash<cost)continue;
  const owner=occupied<get('L').homes?'L':'G';
  post('rent',k,owner,cost);rent[k]=cost;homes[k]=[owner,occupied++];a.rent+=cost;
 }
 let cursor=0;
 for(const k of rank(4)){
  let need=Math.min(8,Math.floor(get(k).cash/165));
  while(need&&cursor<live.length){
   const seller=live[cursor],q=Math.min(need,get(seller).goods);
   if(q){post('consume',k,seller,165*q,q);need-=q;a.consumption+=q}
   if(get(seller).goods===0)cursor++;
  }
 }
 for(const k of [...h,...live]){
  const acc=get(k);if(!acc.owed)continue;
  const interest=Math.ceil(acc.owed*rate/100);
  if(acc.cash>=interest){
   post('interest',k,'B',interest);c.arrears[k]=0;
   const principal=Math.min(acc.owed,Math.floor(acc.cash/10));
   if(principal)post('principal',k,'B',principal);
  }else{
   c.arrears[k]=(c.arrears[k]||0)+1;
   if(c.arrears[k]===3){
    const isFirm=k.startsWith('F');
    if(isFirm&&acc.cash)post('principal',k,'B',Math.min(acc.owed,acc.cash));
    if(acc.owed)post('writeoff','B',k,acc.owed);
    if(isFirm){
     if(acc.goods)post('scrap',k,k,100*acc.goods,acc.goods);
     c.dead.push(k);
    }
    c.arrears[k]=0;a.defaults++;
   }
  }
 }
 function distribute(id,total){
  if(total<=0)return;
  const order=rank(id==='L'?6:7);
  for(let i=0;i<n;i++){
   const cents=Math.floor(total/n)+(i<total%n?1:0);
   if(cents){post(id==='B'?'bankDividend':'dividend',id,order[i],cents);income[order[i]]+=cents}
  }
 }
 distribute('L',Math.floor(Math.max(0,get('L').cash-n*10000)*.8));
 distribute('B',Math.floor(Math.max(0,get('B').equity)/2));
 const totals=audit.ingest(b.log,b.s);
 if(Object.values(c.due).reduce((x,y)=>x+y,0)!==get('G').build)throw Error('construction queue');
 const wealth=h.map(k=>get(k).equity).sort((x,y)=>x-y);
 const hh=h.map(k=>({id:k,employer:jobs[k]??null,unit:homes[k]??null,rent:rent[k]||0,income:income[k],cash:get(k).cash,debt:get(k).owed}));
 const paid=hh.filter(x=>x.rent&&x.income);
 return {m,...a,rate,outputPerJob:output,price:cost,unemployment:1-a.jobs/n,vacancy:(units-occupied)/units,
  noHome:n-occupied,noIncome:hh.filter(x=>!x.income).length,units,inventory:totals[1],deposits:totals[0],
  rentBurden:paid.length?paid.reduce((s,x)=>s+x.rent/x.income,0)/paid.length:null,wealth:[.1,.5,.9].map(p=>wealth[Math.floor(p*(n-1))]),
  cpi:100*(8*165+cost)/c.base,hh};
}
export function common(n,seed,months=24){
 const c=start(n,seed);for(let i=0;i<months;i++)month(c);return snapshot(c);
}
export const worlds=['base','rate','housing','productivity'];
