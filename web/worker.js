if(!Object.hasOwn)Object.hasOwn=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
const structuredClone=x=>JSON.parse(JSON.stringify(x));
onmessage=({data})=>{
 try{
  const {seed,rate}=data;
  if(!Number.isInteger(rate)||rate<1||rate>5)throw Error('rate');
  const s=common(20,seed),out={},first={};
  for(const p of worlds){
   const c=restore(s);out[p]=[];
   for(let i=0;i<60;i++){
    const stats=month(c,p,{rate});
    const entries=c.b.log;
    out[p].push({stats,entries,accounts:c.b.s.balances?structuredClone(c.b.s.balances):{}});
    if(p!=='base'&&!first[p]){
      const ref=out.base[i].entries;
      for(let j=0;j<Math.max(ref.length,entries.length);j++){
       if(JSON.stringify(ref[j])!==JSON.stringify(entries[j])){
        first[p]={i,base:ref[j],other:entries[j]};break;
       }
      }
    }
   }
  }
  postMessage({out,first,seed,rate});
 }catch(e){postMessage({error:String(e)})}
};
