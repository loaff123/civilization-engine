// Assets, liabilities and net worth have positive normal balances.
// Goods are counted in units, houses and unfinished dwellings in lots.
export const blank=()=>({cash:0,goods:0,homes:0,build:0,loans:0,owed:0,deposits:0,equity:0});
export class Book{
 constructor(snapshot={balances:{},serial:0,month:0}){
  this.s=structuredClone(snapshot);this.log=[];
 }
 open(id){
  if(Object.hasOwn(this.s.balances,id))throw Error('duplicate account');
  this.s.balances[id]=blank();
 }
 get(id){return this.s.balances[id]}
 post(type,from,to,n,qty=0){
  if(!(n>0&&Number.isSafeInteger(n)&&Number.isSafeInteger(qty)&&qty>=0))throw Error('amount');
  const entry=(owner,delta)=>[owner,delta];
  const both=(a,b)=>[entry(from,a),entry(to,b)];
  let lines;
  switch(type){
   case 'loan':lines=both({loans:n,deposits:n},{cash:n,owed:n});break;
   case 'principal':lines=both({cash:-n,owed:-n},{loans:-n,deposits:-n});break;
   case 'interest':lines=both({cash:-n,equity:-n},{deposits:-n,equity:n});break;
   case 'bankDividend':lines=both({deposits:n,equity:-n},{cash:n,equity:n});break;
   case 'writeoff':lines=both({loans:-n,equity:-n},{owed:-n,equity:n});break;
   case 'build':lines=both({cash:-n,build:qty},{cash:n,equity:n});break;
   case 'deliver':lines=[entry(from,{build:-qty,homes:qty})];break;
   case 'endowHomes':lines=[entry(from,{homes:qty,equity:n})];break;
   case 'produce':case 'endowGoods':lines=[entry(from,{goods:qty,equity:n})];break;
   case 'scrap':lines=[entry(from,{goods:-qty,equity:-n})];break;
   case 'consume':lines=both({cash:-n,equity:-n},{cash:n,goods:-qty,equity:n-100*qty});break;
   case 'endowCash':case 'wage':case 'tax':case 'benefit':case 'rent':case 'dividend':
    lines=both({cash:-n,equity:-n},{cash:n,equity:n});break;
   default:throw Error('posting type');
  }
  for(const [id,delta] of lines){
   const a=this.get(id);
   for(const key in delta)a[key]+=delta[key];
  }
  const e={id:++this.s.serial,m:this.s.month,type,from,to,n,qty,lines};
  this.log.push(e);return e;
 }
}
