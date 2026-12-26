(async()=>{
 const report={checks:[],width:innerWidth,ua:navigator.userAgent};
 const ok=(v,n)=>{if(!v)throw Error(n);report.checks.push(n)};
 const wait=d=>new Promise(r=>setTimeout(r,d));
 const shot=async v=>{await wait(320);document.title='shot-'+v;await wait(510)};
 const change=(k,v)=>{$(k).value=v;$(k).dispatchEvent(new Event('change'))};
 async function ready(){for(let i=0;i<500&&busy;i++)await wait(30);if(!data)throw Error($('status').textContent)}
 try{
  await ready();
  ok(Object.keys(data.out).length===4&&document.documentElement.lang==='en','four worlds');
  ok($('worlds').querySelectorAll('.map button').length===80,'city map');
  ok(getComputedStyle(document.querySelector('.map button')).color==='rgb(25, 40, 37)','selected tile contrast');
  ok(document.documentElement.scrollWidth<=innerWidth,'fits');
  ok(data.first.rate.i===19&&data.out.base[19].stats.m===44,'delayed difference');
  ok(data.out.housing[3].stats.units===19&&data.out.housing[2].stats.units===18,'construction delay');
  await shot('city');
  $('jump').click();ok($('detail').textContent.includes('#'+data.first.rate.other.id),'journal divergence');
  change('party','firms');ok($('ledger').children.length>0,'sector filter');
  change('series','unemployment');ok($('party').value==='*','macro to journal');
  $('worlds').querySelectorAll('.map button')[48].click();
  ok(p==='housing'&&h===8&&filter==='H8'&&$('detail').textContent.includes('H8'),'household trace');
  await shot('household');
  $('back').click();ok(t===18,'back');$('forward').click();ok(t===19,'step');
  $('play').click();await wait(650);$('play').click();ok(t>19&&!timer,'pause');
  change('rate',1);await ready();ok(!data.first.rate&&JSON.stringify(data.out.rate)===JSON.stringify(data.out.base),'zero intervention');
  change('rate',4);await ready();ok(data.out.rate[10].stats.rate===4&&!!data.first.rate,'live recompute');
  const doc=await (await fetch($('save').href)).json();ok(doc.rate===4&&doc.month.entries.length>5,'download');
  $('lang').click();ok($('headline').textContent.includes('四条')&&document.documentElement.scrollWidth<=innerWidth,'Chinese');
  await shot('recompute');
  $('reset').click();await ready();ok(h===0&&p==='rate'&&t===19,'reset');
  window.dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowLeft'}));ok(t===18,'keyboard');
  ok([...document.querySelectorAll('button,input,a,select,canvas')].every(e=>e.textContent.trim()||e.getAttribute('aria-label')||e.labels?.length),'control names');
 }catch(e){report.error=e.message+' '+e.stack}
 await fetch('./result',{method:'POST',body:JSON.stringify(report)});
})()
