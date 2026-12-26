const $=id=>document.getElementById(id),text=(k,s)=>$(k).textContent=s;
const src=URL.createObjectURL(new Blob([$('engine').textContent],{type:'text/javascript'}));
const colors=['#1e6757','#a24921','#4e558a','#836307'];
const names={base:['Baseline','基线'],rate:['Loan rate','贷款利率'],housing:['More homes','增加住房'],productivity:['Productivity','生产率']};
const metrics={cash:['Cash ¢','存款 ¢'],debt:['Debt ¢','负债 ¢'],rent:['Rent ¢','租金 ¢'],income:['Income ¢','收入 ¢'],jobs:['Jobs','就业人数'],output:['Output · units','实际产出 · 件'],unemployment:['Unemployed %','失业率 %'],vacancy:['Vacancy %','空置率 %'],rentBurden:['Rent / income %','租金收入比 %'],defaults:['Defaults','违约数'],units:['Dwellings','住房数'],median:['Median wealth ¢','财富中位 ¢'],cpi:['Price index','价格指数']};
const labels={loan:'贷款',principal:'还本',interest:'付息',bankDividend:'银行分红',writeoff:'坏账核销',build:'在建住房',deliver:'住宅完工',produce:'生产',scrap:'报废',consume:'消费',wage:'工资',tax:'税收',benefit:'转移支付',rent:'租金',dividend:'分红'};
let zh=false,data=null,p='rate',t=19,h=0,metric='cash',filter='H0',worker=null,timer=null,download=null,busy=false;
const tr=(a,b)=>zh?b:a,world=k=>tr(...names[k]),number=x=>x==null?'—':Number.isInteger(x)?x.toLocaleString('en-US'):x.toFixed(1);
function value(s){
 const r=s.hh[h];
 if(metric==='rent')return r.rent;
 if(metric==='median')return s.wealth[1];
 if(['unemployment','vacancy','rentBurden'].includes(metric))return s[metric]===null?null:s[metric]*100;
 return Object.prototype.hasOwnProperty.call(r,metric)?r[metric]:s[metric];
}
function options(id,pairs,selected){
 const o=$(id);o.textContent='';
 for(const [k,n] of pairs)o.add(new Option(n,k));o.value=selected;
}
function stop(){clearInterval(timer);timer=null}
function launch(rate){
 stop();if(worker)worker.terminate();
 busy=true;data=null;$('worlds').textContent='';$('ledger').textContent='';$('detail').textContent='';$('first').textContent='';$('save').removeAttribute('href');
 text('status',tr('Auditing four ledgers…','正在核对四套账本…'));$('play').disabled=true;
 worker=new Worker(src);worker.onerror=e=>text('status',e.message);
 worker.onmessage=({data:d})=>{
  if(d.error){text('status',d.error);return}
  data=d;busy=false;$('play').disabled=false;render();
 };
 worker.postMessage({seed:541,rate});
}
function draw(canvas,values,range,col){
 const c=canvas.getContext('2d');c.clearRect(0,0,520,144);const [lo,hi]=range;
 c.strokeStyle=col;c.lineWidth=4;c.beginPath();let gap=true;
 values.forEach((v,i)=>{if(v===null){gap=true;return}
  const x=5+510*i/59,y=130-115*(v-lo)/Math.max(.001,hi-lo);
  if(gap)c.moveTo(x,y);else c.lineTo(x,y);gap=false;
 });c.stroke();c.strokeStyle='#202e2b';c.lineWidth=2;c.beginPath();c.moveTo(5+510*t/59,0);c.lineTo(5+510*t/59,143);c.stroke();
}
function summary(e){
 return e?'#'+e.id+' '+e.from+' → '+e.to+'  '+(zh?labels[e.type]:e.type)+'  '+number(e.n)+' ¢':tr('no posting','无对应分录');
}
function render(){
 if(!data)return;
 document.documentElement.lang=zh?'zh-CN':'en';
 const labelsUI={reset:['Reset','重置'],lang:['简中','English'],policy:['Loan rate / mo','月利率'],metric:['Track','跟踪'],family:['Household','家庭'],save:['Save month','保存当月记录'],jump:['Inspect first difference','查看最早分歧'],origin:['First different posting','首笔不同分录'],note:['Select a household tile, then a point on a chart. Green = working, peach = jobless, underline = no lease. Amounts in cents.','点选家庭和图表上的月份。绿色表示就业，橙色表示失业，下划线表示没有租到住房。金额单位为分。']};
 for(const id in labelsUI)text(id,tr(...labelsUI[id]));
 text('status',tr('LIVE MODEL · 20 HOUSEHOLDS · SEED 541 · V3','实时缩小模拟 · 20 户 · 种子 541 · V3'));
 text('headline',tr('One household, four histories','同一户家庭的四条历史')+'  /  H'+h);
 text('time',tr('Month ','第 ')+(t+25)+tr(' · branch +',' 月 · 分叉后 +')+(t+1));
 text('play',timer?tr('Pause','暂停'):tr('Play','播放'));
 text('truth',tr('Months 1–24 shared. 8 goods and one lease form the price basket, month 1 = 100. Simulation only. Offline study in report · 500 households × 240 months × 10 seeds.','前 24 个月为共同历史。价格指数采用 8 件消费品与 1 套租房，首月为 100。仅为模拟。报告另列离线实验，500 户 × 240 月 × 10 组种子。'));
 $('timeline').value=t;$('timeline').setAttribute('aria-label',tr('Month after split','分叉后月份'));
 options('series',Object.keys(metrics).map(k=>[k,tr(...metrics[k])]),metric);
 const root=$('worlds');root.textContent='';
 const series=Object.keys(names).map(k=>data.out[k].map(x=>value(x.stats))),all=series.flat().filter(x=>x!==null),range=[Math.min(...all),Math.max(...all)];
 Object.keys(names).forEach((k,i)=>{
  const el=document.createElement('article');el.style.setProperty('--color',colors[i]);
  const s=data.out[k][t].stats,r=s.hh[h];
  if(k===p)el.className='active';
  el.innerHTML='<div class="row"><h3>'+world(k)+'</h3><button aria-pressed="'+(p===k)+'">'+tr('Ledger','账本')+'</button></div><small>'+tr(...metrics[metric])+'</small><br><strong>'+number(value(s))+'</strong><canvas class="chart" width="520" height="144" role="img"></canvas><div class="map"></div><div class="mono"></div>';
  el.querySelector('button').onclick=()=>{stop();p=k;render()};
  const chart=el.querySelector('canvas');chart.setAttribute('aria-label',world(k)+' '+tr(...metrics[metric]));
  chart.onclick=e=>{stop();p=k;t=Math.max(0,Math.min(59,Math.round(e.offsetX/chart.clientWidth*59)));render()};
  draw(chart,series[i],range,colors[i]);
  for(const x of s.hh){
   const btn=document.createElement('button');btn.textContent=x.id;
   btn.setAttribute('aria-pressed',String(x.id==='H'+h));
   btn.setAttribute('aria-label',x.id+' '+(x.employer||tr('jobless','失业'))+' '+(x.unit?x.unit.join(' '):tr('no lease','无租约')));
   btn.className=(x.employer?'':'idle')+(x.unit?'':' bare');
   btn.onclick=()=>{stop();p=k;h=+x.id.slice(1);filter=x.id;render()};
   el.querySelector('.map').append(btn);
  }
  const who=r.employer||tr('Jobless','失业');
  const line=el.querySelector('.mono');line.style.whiteSpace='pre-line';
  line.textContent='H'+h+' · '+who+'\n'+tr('Rent ','租金 ')+r.rent+' ¢\n'+tr('Cash ','存款 ')+r.cash+' ¢\n'+tr('Debt ','贷款 ')+r.debt+' ¢';
  root.append(el);
 });
 $('household').value=h;
 const m=data.out[p][t],e=data.first[p];
 text('journal',world(p)+'  /  '+tr('Month ','月份 ')+m.stats.m);
 const parties=Object.keys(m.accounts);
 const opts=[['*',tr('All entries','全部分录')],['firms',tr('Firms','企业部门')],['people',tr('Households','居民部门')],...parties.map(k=>[k,k])];
 options('party',opts,filter);$('party').setAttribute('aria-label',tr('Filter ledger','筛选账本'));
 const rows=m.entries.filter(e=>filter==='*'||e.lines.some(([id])=>id===filter||filter==='firms'&&id.startsWith('F')||filter==='people'&&id.startsWith('H')));
 const log=$('ledger');log.textContent='';
 const stats=m.stats,r=stats.hh[h],w=stats.wealth;
 const msg={
 jobs:tr('Wage recipients','工资领取人数')+' '+stats.jobs,
 output:stats.jobs+' × '+stats.outputPerJob+' = '+stats.output,
 vacancy:(stats.units-stats.hh.length+stats.noHome)+' / '+stats.units,
 unemployment:(20-stats.jobs)+' / 20',
 median:tr('Wealth P10 / P50 / P90','财富 P10 / P50 / P90')+'  '+w.join(' / ')+' ¢',
 units:'L '+m.accounts.L.homes+' + G '+m.accounts.G.homes+' · '+tr('in progress ','在建 ')+m.accounts.G.build,
 rentBurden:tr('Average tenant ratio. Excluded zero incomes or no lease ','租户个人比率的平均值。未纳入零收入或无租约户 ')+stats.hh.filter(x=>!x.income||!x.rent).length,
 cpi:'100 × (8 × 165 + '+stats.price+') / 1870',
 defaults:tr('Look for writeoff entries','查看坏账核销分录')+' · '+stats.defaults
 };
 text('basis',msg[metric]||r.id+' · '+tr('Income ','收入 ')+r.income+' ¢ · '+tr('Net worth ','净资产 ')+(r.cash-r.debt)+' ¢');
 const show=e=>text('detail',e?summary(e)+'\n'+JSON.stringify({qty:e.qty,postings:e.lines},null,2):tr('No matching entries.','无匹配分录。'));
 for(const entry of rows){
  const b=document.createElement('button');b.textContent=summary(entry);
  b.onclick=()=>{if(timer){stop();text('play',tr('Play','播放'))}show(entry)};log.append(b);
 }
 show(rows[0]);
 $('jump').disabled=!e;
 text('first',e?tr('Month ','月份 ')+(e.i+25)+' · '+world('base')+' '+summary(e.base)+' / '+world(p)+' '+summary(e.other):tr('No difference from baseline in this window.','本窗口内与基线没有差异。'));
 if(download)URL.revokeObjectURL(download);
 $('save').href=download=URL.createObjectURL(new Blob([JSON.stringify({seed:data.seed,policy:p,rate:data.rate,month:m,first:e})],{type:'application/json'}));
}
function reset(){p='rate';h=0;filter='H0';metric='cash';t=19;$('rate').value=3;launch(3)}
options('rate',[1,2,3,4,5].map(x=>[x,x+'%']),3);options('household',Array.from({length:20},(_,i)=>[i,'H'+i]),0);
$('series').onchange=()=>{stop();metric=$('series').value;filter=['cash','debt','rent','income'].includes(metric)?'H'+h:'*';render()};
$('household').onchange=()=>{stop();h=+$('household').value;filter='H'+h;render()};
$('party').onchange=()=>{stop();filter=$('party').value;render()};
$('rate').onchange=()=>{p='rate';launch(+$('rate').value)};
$('jump').onclick=()=>{if(!data||!data.first[p])return;stop();t=data.first[p].i;filter='*';render();const x=data.first[p].other;if(x){const b=[...$('ledger').children].find(b=>b.textContent===summary(x));if(b){b.click();$('ledger').scrollTop=b.offsetTop-$('ledger').firstChild.offsetTop}}};
$('lang').onclick=()=>{zh=!zh;render()};$('reset').onclick=reset;
$('timeline').oninput=()=>{stop();t=+$('timeline').value;render()};
$('play').onclick=()=>{if(!data)return;if(timer)stop();else{if(t===59)t=0;timer=setInterval(()=>{if(++t===59)stop();render()},460)}render()};
$('back').onclick=()=>{stop();t=Math.max(0,t-1);render()};$('forward').onclick=()=>{stop();t=Math.min(59,t+1);render()};
window.addEventListener('keydown',e=>{
 if(['BUTTON','INPUT','SELECT','A'].includes(e.target.tagName))return;
 if(e.code==='Space'){e.preventDefault();$('play').click()}
 if(e.key==='ArrowRight')$('forward').click();
 if(e.key==='ArrowLeft')$('back').click();
 if(e.key==='r')reset();
});
reset();
