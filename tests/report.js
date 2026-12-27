// Run from the project root with node tests/report.js. No network or browser.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
for (const name of ['values','equipment','party','lang','combat','bridge']) {
  const filename = 'update/'+name+'.js';
  vm.runInThisContext(fs.readFileSync(filename,'utf8'),{filename});
}
const C = GICombat, U = GIUpdate, P = GIParty;
const near = (a,b,tag='') => assert.ok(Number.isFinite(a) &&
  Math.abs(a-b)<=Math.max(1e-6,Math.abs(b)*1e-9),tag+' '+a+' vs '+b);
const elements = {ice:'cryo',rock:'geo',grass:'dendro',water:'hydro',fire:'pyro',wind:'anemo',electric:'electro'};
const stats = {as:50000,bo:2500,cu:2000,ap:0,bs:0,bK:0,FQ:1,FR:1,ai4:1,ai5:1,vv:1,
  zW:1,Tb:1,a7:100,bG:100,df:0,b8E:0,b8F:0,bj3:0,p9:0,kn:0,b2Z:0,rL:0,T2:0,T1:0,b3_:0,eW:0,vq:0,ahR:0,FG:0,fR:0,cd:0};
const idOf = code => typeof code==='string'?code:String(10000000+code);
const ally = (code,options) => ({['party:'+idOf(code)]:options});
function build(code,opts={},allies={},panel={},reaction={},cons=0) {
  const id=idOf(code);
  const json=fs.readFileSync('assets/assets/character/'+id+'.json','utf8');
  const ch=JSON.parse(json);
  U.character(json,{a:x=>x,at:()=>null,A:class{},aE:class{}},
    {bj:{b:{},c:[],$ti:null},aC:[],cb:{h:()=>null}},{});
  U.restore(JSON.stringify({[id]:opts,reaction,...allies}));
  const m={y:id,ax:cons,z:90,as:10,at:10,Q:10,ay:'',cx:'',cy:'',fx:{p:()=>{}},aj:()=>10};
  function recalc() {
    const v=U.prepare(m,{bj:{h:()=>({h:(_,k)=>k==='element'?elements[ch.element]:80})}});
    const $={...stats,...panel,l:id};
    $.bo+=v.flatAtk||0;
    $.ap+=v.em||0;
    U.bonuses($,v);
    return {v,$,m,recalc,hits:(slot,lang='CN')=>C.attacks(ch,slot,v,lang),
      damage:row=>C.reaction(row,v,$)};
  }
  return recalc();
}
const parts=C.contributions({state:{element:'diy'}},1446.8535);
const direct=(reaction,el)=>({reaction,el,terms:[['fix',1000]]});
const delta=(row,a,b)=>a.damage(row)[0]-b.damage(row)[0];

{
  const song=ally(127,{'爆发':1,'队友元素精通':1000,'队友爆发等级':10,'水岩人数（至多3）':3});
  const catalog=ally(130,{'1命':1,'队友防御力':2000});
  const directGeo=direct('crystallize','geo'), indirect=parts[1];
  const off=build(126);
  const on=build(126,{},song);
  near(U.flat('geo','skill',on.$),844.8);
  near(delta(directGeo,on,off),5666.56);
  near(delta(indirect,on,off),0,'01 reaction');
  const both=build(126,{},{...catalog,...song},{ap:400});
  const none=build(126,{},{},{ap:400});
  near(delta(directGeo,both,none),7166.56);
  near(delta(indirect,both,none),1500);
  near(U.flat('geo','skill',none.$),0);
  near(delta(indirect,build(126,{},catalog),off),1500);
  near(delta(directGeo,build(126,{},song),off),5666.56);
  near(delta(parts[0],on,off),0);
  console.log('01 direct, reaction, Geo and stacked bonuses OK');
}

{
  const mark=ally(109,{'1命':1,'队友元素精通':1000});
  const song=ally(140,{'领唱或重唱':1,'流荡风旋':1,'队友生命上限 / 100':500});
  const rows=[direct('starSwirl','anemo'),direct('starSwirl','cryo'),...parts.slice(2)];
  for(const self of [false,true]){
    const make=enabled=>self?build(109,{'命座1':+enabled},{},{ap:1000}):
      build(150,{},enabled?mark:{},{ap:320});
    const off=make(false), on=make(true);
    near(on.v.swirlFlat-off.v.swirlFlat,11000);
    for(const [i,row] of rows.entries())
      near(delta(row,on,off),i===2?5500:0,'02 row '+i);
    near(make(false).v.swirlFlat,0);
    near(make(true).v.swirlFlat,11000);
  }
  const off=build(150), mixed=build(150,{},{...mark,...song});
  rows.forEach((row,i)=>near(delta(row,mixed,off),2600+(i===2?5500:0)));
  near(build(109,{},mark,{ap:1000}).v.swirlFlat,0);
  // A mark uses the source EM at application, independent of later panel changes.
  const panel={ap:1000};
  const self=build(109,{'命座1':1},{},panel);
  const saved=U.serialize();
  panel.ap=1200;
  near(self.recalc().v.swirlFlat,11000);
  U.restore(saved);
  near(self.recalc().v.swirlFlat,11000);
  near(build(109,{'命座1':1},{},panel).v.swirlFlat,13200);
  console.log('02 self, ally, EM snapshot, vortex and ordinary Swirl OK');
}

{
  const k='命座1·历览编录';
  for(const [rank,stacks,regular,hammer] of [[1,0,0,0],[1,1,1500,3000],[1,5,1500,15000],
    [6,0,0,0],[6,2,2250,4500],[6,4,2250,9000],[6,10,2250,22500],[6,18,2250,22500]]){
    near(P.catalogBonus(2000,rank,stacks),regular,'03 normal '+stacks);
    near(P.catalogBonus(2000,rank,stacks,true),hammer,'03 hammer '+stacks);
    const cfg={'命座6':+(rank===6)};
    const off=build(130,cfg),on=build(130,{...cfg,[k]:stacks});
    const rows=on.hits(1).filter(r=>r.reaction==='crystallize');
    assert.equal(rows.length,2);
    const multiplier=1+(on.v.crystallizeElevation||0)/100;
    rows.forEach(r=>near(delta(r,on,off)/multiplier,r.hammer?hammer:regular));
    near(delta(parts[1],on,off)/multiplier,regular);
    const saved=U.serialize();
    U.restore(saved);
    near(on.recalc().damage(rows[1])[0],on.damage(rows[1])[0]);
  }
  for(const c6 of [0,1,0,1]){
    const cfg={'1命':1,'6命':c6,'队友防御力':2000};
    const allyBuild=opt=>build(126,{},ally(130,{...cfg,...opt}));
    near(allyBuild({}).v.crystallizeFlat,c6?2250:1500);
    near(allyBuild({'层数':0}).v.crystallizeFlat||0,0);
    near(allyBuild({'1命':0}).v.crystallizeFlat||0,0);
    const legacy=allyBuild({'层数':1});
    near(legacy.v.crystallizeFlat,c6?2250:1500);
    const saved=U.serialize();
    assert.equal(JSON.parse(saved)['party:10000130']['层数'],c6?2:1);
    U.restore(saved);
    near(legacy.recalc().v.crystallizeFlat,c6?2250:1500);
  }
  for(const odd of [1,3,5]){
    const unknown=build(130,{'命座6':1,[k]:odd});
    assert.equal(unknown.v.state.catalog,null);
    assert.equal(JSON.parse(U.serialize())[idOf(130)][k],odd);
    assert.equal(P.catalogBonus(2000,6,odd,true),null);
  }
  console.log('03 consumed stacks, caps, ordinary/hammer, old and new saves OK');
}

{
  for(const self of [true,false]){
    const make=ranks=>{
      const keys=Object.fromEntries(ranks.map(i=>[self?'命座'+i:i+'命',1]));
      return self?build(125,keys):build(126,{},ally(125,keys));
    };
    for(const [i,expected] of [0,1.5,8.5,10,11.5,13,20].entries()){
      const x=make(Array.from({length:i},(_,n)=>n+1));
      near(x.v.lunarElevation||0,expected,'04 C'+i);
      assert.deepEqual(x.v.state.levels,[10,10,10]);
      for(const row of [parts[0],parts[1],direct('lunarBloom','dendro')]){
        const base=C.reaction(row,{...x.v,lunarElevation:0},x.$);
        x.damage(row).forEach((a,k)=>near(a,base[k]*(1+expected/100)));
      }
      const saved=U.serialize();
      U.restore(saved);
      near(x.recalc().v.lunarElevation||0,expected);
    }
    for(const rank of [3,5]){
      near(make([rank]).v.lunarElevation,1.5);
      near(make([]).v.lunarElevation||0,0);
      near(make([rank]).v.lunarElevation,1.5);
    }
  }
  const x=build(125,{'命座3':1,'命座5':1},ally(125,{'3命':1,'5命':1}),{},{},6);
  near(x.v.lunarElevation,3);
  x.m.q=()=>{};
  assert.equal(U.importTalents(x.m),true);
  assert.deepEqual(x.recalc().v.state.levels,[10,13,13]);
  assert.deepEqual(x.recalc().v.state.levels,[10,13,13]);
  near(x.recalc().v.lunarElevation,3);
  console.log('04 elevations C0-C6, split toggles and imported talents OK');
}

// Exercise both view.wi (single rows) and the bridge's evalAtomic (totals).
// The native stub isolates the base, resistance and three CRIT display modes.
function display(x,slot,locale='zh',includeFlat=false){
  const singles=[], totals=[], labels=[], $=x.$;
  function calc(list,bonus,el,type,mode,cd,cr){
    const base=C.base(list.map(f=>f.term),$)+(includeFlat?U.flat(el,type,$):0);
    const res=$[{anemo:'ai4',pyro:'zW',dendro:'vv',geo:'ai5',electro:'FR',cryo:'FQ',hydro:'Tb'}[el]]??1;
    const rate=($.bK+(cr||0))/100, dmg=($.bs+(cd||0))/100;
    return base*res*({nc:1,exp:1+rate*dmg,c:1+dmg}[mode]);
  }
  const A={cj:()=>locale,a:x=>x,b:x=>x,f:class{j(n,k){this.term=[k,n]}},
    e:()=>{},z:class{},aO:()=>{},cD:calc,a2:text=>labels.push(text),j:()=>{},m7:()=>{}};
  const B={c:'main',n:'secondary',z:'third',cb:{h:()=>({b:{h:()=>0}})}};
  const view={
    wi(label,title,list,bonus,el,type,count,cd,cr){
      if(label==='main')singles.push({title,el,type,count,terms:list.map(f=>f.term),
        values:['nc','exp','c'].map(mode=>calc(list,bonus,el,type,mode,cd,cr)*count)});
    },
    hk(label,title,c1,c2,c3,...values){if(label==='main')totals.push({title,values})}
  };
  U.rows([],slot,view,{},A,B,{},$);
  return {singles,totals,labels};
}

{
  const params=[3,4,6,8,10,12,14,16];
  const talent=JSON.parse(fs.readFileSync('assets/assets/character/10000128.json','utf8')).talentdata[1].levelmultiplier[9];
  for(const conversion of [0,1,2,3,4,0,1]){
    const x=build(128,{'转化元素':conversion},{},{bo:2500,ai4:.8,zW:.5,bK:50,bs:100});
    const el=['anemo','pyro','hydro','electro','cryo'][conversion];
    const rows=x.hits(1).filter(r=>!r.parts);
    const keys=rows.map(r=>talent.params.findIndex(k=>Math.abs(k*100-r.terms[0][1])<1e-9)+1);
    assert.equal(keys.length,16);
    assert.deepEqual(keys.filter((k,i)=>rows[i].el!=='anemo').sort((a,b)=>a-b),conversion?params:[]);
    for(const [name,wind,other] of [['二段',59.2739,110.0801],['三段',80.148,148.8463]]){
      const pair=rows.filter(r=>r.name.includes(name));
      assert.deepEqual(pair.map(r=>r.el),['anemo',el]);
      near(pair[0].terms[0][1],wind);
      near(pair[1].terms[0][1],other);
      const {singles,totals}=display(x,1);
      const hits=singles.filter(r=>r.title.includes(name));
      assert.equal(hits.length,2);
      const total=totals.find(r=>r.title.includes(name));
      const expected=25*(wind*.8+other*[.8,.5,1,1,1][conversion]);
      [1,1.5,2].forEach((factor,i)=>{
        near(total.values[i],expected*factor);
        near(total.values[i],hits[0].values[i]+hits[1].values[i]);
      });
    }
  }
  console.log('05 converted parameters, different resistances and displayed totals OK');
}

{
  function dragons(c1,a4,bo){
    const x=build(123,{'命座1':c1,'肇象熔炼':a4,'命座6':1},{},{bo,bK:50,bs:100});
    const rows=x.hits(2);
    const black=rows.find(r=>r.name.includes('黑蚀之龙'));
    assert.equal(black.ignore,70);
    assert.equal(rows.find(r=>r.name.includes('白焰之龙')).ignore,30);
    // No fixed tick count in this calculator. Send one actual tick through
    // the totals path as well, without adding a fictitious rotation to the UI.
    const attacks=C.attacks;
    try{
      C.attacks=()=>[...rows,{name:'tick check',el:'pyro',type:'burst',parts:[{row:black,mult:1}]}];
      return display(x,2);
    }finally{C.attacks=attacks}
  }
  for(const bo of [2500,1700,3300])for(const a4 of [1,0,1]){
    const off=dragons(0,a4,bo),on=dragons(1,a4,bo);
    const original=bo*2.33712*(a4?1+Math.min(.75,bo*.0003):1);
    for(const [i,m] of [1,1.5,2].entries()){
      const tick=a=>a.singles.find(r=>r.title.includes('黑蚀之龙')).values[i];
      const total=(a,k)=>a.totals.find(r=>r.title.includes(k)).values[i];
      near(tick(off),original*m);
      near(tick(on)-tick(off),1.5*bo*m,'06 tick C1');
      near(total(on,'tick check'),tick(on));
      near(total(off,'tick check'),tick(off));
      const start=a=>a.singles.filter(r=>r.title.includes('黑度法'));
      assert.equal(start(on).length,3);
      start(on).forEach((r,k)=>near(r.values[i]-start(off)[k].values[i],1.5*bo*m));
      near(total(on,'黑度法')-total(off,'黑度法'),4.5*bo*m);
      near(total(on,'白化法'),total(off,'白化法'));
      near(on.singles.find(r=>r.title.includes('白焰之龙')).values[i],
        off.singles.find(r=>r.title.includes('白焰之龙')).values[i]);
    }
  }
  console.log('06 base before C1, bridge single/total, Q openers and white dragon OK');
}

{
  for(const c1 of [0,1,0]){
    const cap=c1?300:100, threshold=cap/2;
    for(const points of [0,49,50,149,150,300,threshold-1,threshold]){
      for(const enabled of [1,0,1]){
        const cfg={'命座1':c1,'争胜':points,'魔导·秘仪':enabled};
        const x=build(129,cfg);
        const bonus=enabled&&points>=threshold?40:0;
        near(x.v.normal||0,bonus); near(x.v.charged||0,bonus);
        assert.equal(x.v.state.rivalry,Math.min(points,cap));
        const burst=x.hits(2)[0], skill=x.hits(1).find(r=>r.name.includes('镂骨彻心'));
        near(burst.factor,1+.004*Math.min(points,cap));
        assert.equal(burst.count,6);
        assert.equal(skill.count,4);
        const c4=build(129,{...cfg,'命座4':1});
        near(c4.hits(2)[0].factor,c1?2.2:1.4,'07 C4 cap');
        near(c4.hits(1).find(r=>r.name.includes('镂骨彻心')).factor,skill.factor);
        near(c4.v.normal||0,bonus);
        const outside=build(129,{...cfg,'命座4':1,'奇谋状态':0});
        near(outside.hits(2)[0].factor,burst.factor,'07 outside stratagem');
        const saved=U.serialize();
        U.restore(saved);
        near(outside.recalc().hits(2)[0].factor,burst.factor);
        near(build(129,{...cfg,'命座4':1,'奇谋状态':1}).hits(2)[0].factor,c1?2.2:1.4);
      }
    }
  }
  console.log('07 normal/charged thresholds, actual rivalry vs C4 burst, state toggles OK');
}

// Keep the real option callbacks. A small widget adapter captures translated
// labels and selection state without depending on screen coordinates.
function controls(x,section,locale='zh'){
  const buttons=[],texts=[],menus=[];
  const identity=v=>v;
  const button=(label,cb,selected)=>buttons.push({label,selected,tap:()=>{cb.$1();return x.recalc()}});
  const A={a:identity,b:identity,cj:()=>locale,d:identity,C:identity,a2:text=>texts.push(text),
    D:(_,label,cb,selected)=>button(label,cb,selected),a5:button,amY:class{},asi:class{},aNS:class{},
    G:identity,u:identity,r:identity,bp:identity,e:identity,q:identity,j:identity,dk:identity,
    aj:(label,value)=>({label,value}),h1:(_a,_b,_c,items,cb,value)=>menus.push({items,value,cb}),w:()=>({ax:{}})};
  U.options([],A,{}, {},{...x.$,mm:()=>({...x.m,q:()=>{}})},{},section);
  const get=rx=>{
    const found=buttons.filter(b=>rx.test(b.label));
    assert.equal(found.length,1,rx+' in '+buttons.map(b=>b.label).join(' / '));
    return found[0];
  };
  return {get,buttons,menus,texts};
}
const radiation={'触发辉映·星超导':1};
const swirlLight={'触发辉映·星扩散':1};
{
  const stance='护持之志 / 荡除之志';
  const cfg={[stance]:2,'命座1':1,'施放爆发':1};
  const order='命座2·清扫御令';
  const sweep=x=>x.hits(1).find(r=>r.name.includes('荡除之志'));
  const factor=x=>sweep(x).factor||1;
  const make=(opt,lit=1)=>build(147,{...cfg,...opt},{},{bo:2500},lit?radiation:{});
  const special=make({[order]:1});
  near(factor(special),1.5,'08 C2 special');
  near(factor(make({[order]:1,'施放爆发':0})),1.5);
  near(factor(make({[order]:1},0)),1.5);
  near(factor(make({'命座1':0})),1.70272);
  near(factor(make({'施放爆发':0})),1);
  near(factor(make({[stance]:0})),1);
  for(const lit of [1,0,1]){
    const x=make({},lit);
    near(factor(x),lit?2.545984:1);
    const base=make({'施放爆发':0},lit);
    near(x.damage(sweep(x))[0]/base.damage(sweep(base))[0],lit?2.545984:1);
    const q=x.hits(2).find(r=>r.parts);
    const count=star=>q.parts.filter(p=>!!p.row.reaction===star).reduce((v,p)=>v+p.row.count*p.mult,0);
    assert.equal(count(false),5);
    assert.equal(count(true),lit?2:0);
    for(const c1 of [0,1]){
      const guard=make({[stance]:1,'命座1':c1},lit);
      near(guard.$.bo-2500,lit?(c1?500:250):0);
      near(guard.v.atk,20); // Separable A4.
      near(factor(guard),1);
      const party=build(150,{},ally(147,{'爆发':1,'1命':c1,'队友攻击力':2500,'队友爆发等级':10}),{},lit?radiation:{});
      near(party.v.flatAtk||0,lit?(c1?500:250):0);
    }
  }
  let x=make({});
  const click=(section,rx)=>{x=controls(x,section).get(rx).tap()};
  click('reaction',/星超导/); near(factor(x),1);
  assert.equal(JSON.parse(U.serialize())[idOf(147)]['施放爆发'],1);
  click('reaction',/星超导/); near(factor(x),2.545984);
  click('character',/^护持之志$/);
  near(x.$.bo,2500);
  assert.equal(JSON.parse(U.serialize())[idOf(147)]['施放爆发'],0);
  click('character',/^净世卫仪/); near(x.$.bo,3000);
  click('character',/^护持之志$/); near(x.$.bo,2500);
  click('character',/^荡除之志$/); near(factor(x),1);
  click('character',/^净世卫仪/); near(factor(x),2.545984);
  click('constellation',/清扫御令/); near(factor(x),1.5);
  const saved=U.serialize();
  U.restore(saved); x=x.recalc();
  click('constellation',/清扫御令/); near(factor(x),1);
  click('character',/^净世卫仪/); near(factor(x),2.545984);
  x=build(150,{},ally(147,{'护持之志':1,'爆发':1,'1命':1,'队友攻击力':2500}),{},radiation);
  const guardKey=/达妮卡\(护持之志\)/;
  click('party',guardKey);near(x.v.flatAtk||0,0);
  click('party',guardKey);near(x.v.flatAtk||0,0);
  click('party',/达妮卡\(爆发\)/);near(x.v.flatAtk,500);
  click('party',/达妮卡\(触发辉映·星超导\)/);near(x.v.flatAtk||0,0);
  click('party',/达妮卡\(触发辉映·星超导\)/);near(x.v.flatAtk,500);
  console.log('08 C2 1.5, Sweep 2.545984/1, Guard 500/0, stance exit, recast, 5+2 hits OK');
}

{
  const opts={'命座6':1,'整肃':6,'冰风人数':2,'命座4':1};
  let x=build(143,opts,{},{bo:2500,bK:50,bs:100},swirlLight);
  for(const lit of [true,false,true]){
    const rows=x.hits(1);
    const body=rows.find(r=>r.name==='C6'), sword=rows.find(r=>r.name.includes('C6')&&r.name.includes('灵剑'));
    assert.equal(rows.filter(r=>r.name.includes('C6')).length,2);
    assert.deepEqual(body.terms,[['allatk',150]]);
    assert.equal(body.el,'anemo'); assert.equal(body.type,'skill');
    assert.equal(body.reaction,undefined); near(body.factor||1,1);
    assert.deepEqual(sword.terms,[['allatk',200]]);
    assert.equal(sword.el,'anemo'); assert.equal(sword.reaction,lit?'starSwirl':undefined);
    assert.equal(sword.indirect,undefined); near(sword.factor,1.6);
    near(x.v.atk,lit?36:0); near(x.v.em,lit?150:0);
    for(const [lang,rx,inactive] of [['zh',/冬之凯风/,/未生效/],['en',/Truth Prevails/,/Inactive/],['ja',/冬の凱旋/,/無効/]]){
      const label=controls(x,'character',lang).get(rx).label;
      assert.equal(inactive.test(label),!lit);
      assert.equal(label.includes('+36%'),lit);
    }
    const out=display(x,1);
    if(lit){
      const raw=5000*1.14*(1+6*150/2150)*1.6*1.2;
      out.totals.find(r=>r.title.includes('C6')).values.forEach((a,k)=>near(a,raw*[1,1.5,2][k]));
    }else near(out.singles.find(r=>r.title.includes('灵剑')&&r.title.includes('C6')).values[0],8000);
    near(out.singles.find(r=>r.title.startsWith('C6:')).values[0],3750);
    x=controls(x,'reaction').get(/星扩散/).tap();
  }
  assert.ok(!build(143,{'命座6':0},{},{},swirlLight).hits(1).some(r=>r.name.includes('C6')));
  near(build(143,{'命座6':1},{},{},swirlLight).hits(1).find(r=>r.name.includes('C6 ·')).factor,1);
  console.log('09 direct spirit blade, ordinary body, Discipline, CN/EN/JP hints OK');
}

{
  const opts={'命座2':1,'命座6':1,'月兆·初辉 / 满辉':1};
  const make=h=>build(119,{...opts,'苍色祷歌':h},{},{ap:1000,bK:50,bs:100});
  let x=make(0);
  for(const hymn of [0,1,0,1]){
    assert.equal(x.v.state.hymn,hymn);
    const e=x.hits(1),tick=e.find(r=>r.name==='C6');
    const long=e.find(r=>r.name==='长按二段伤害');
    near(x.damage(tick)[0],14327.32,'10 intermittent');
    assert.deepEqual(tick.terms,[['allEM',185]]);
    assert.equal(tick.receivesHymn,true);
    assert.equal(tick.consumesHymn,false);
    const baseline=U.serialize();
    for(const resistance of [1,.9,1,.5,1]){
      const values=C.reaction(tick,x.v,{...x.$,vv:resistance});
      values.forEach((n,i)=>near(n,14327.32*resistance*[1,1.5,2][i]));
      assert.equal(x.v.state.hymn,hymn);
      assert.equal(U.serialize(),baseline);
    }
    near(x.damage(long)[0],9357.12+(hymn?8000.32:0));
    const rows=x.hits(0), combo=rows.find(r=>r.parts&&r.type==='normal');
    const candidate=rows.find(r=>r.name==='C6');
    near(x.damage(candidate)[0],hymn?13130.32:0);
    assert.equal(candidate.consumesHymn,!!hymn);
    assert.equal(combo.parts.length,3);
    for(const p of combo.parts){
      assert.equal(p.mult,1);
      assert.equal(p.row.count,1);
      assert.equal(p.row.reaction,hymn?'lunarBloom':undefined);
      assert.equal(p.row.terms[0][0],hymn?'allEM':'allatk');
    }
    const visible=display(x,0);
    const hdr=visible.totals.find(r=>r.title.includes('per loop'));
    hdr.values.forEach((n,i)=>near(n,(hymn?39390.96:4950.1775)*[1,1.5,2][i]));
    const label=visible.totals.find(r=>r.title.startsWith('C6:'));
    assert.equal(label.title.includes('未生效'),!hymn);
    assert.equal(visible.singles.filter(r=>r.type==='charged').length,1);
    assert.equal(visible.singles.filter(r=>r.type==='plunge').length,3);
    U.restore(baseline); x=x.recalc();
    near(x.damage(x.hits(1).find(r=>r.name==='C6'))[0],14327.32);
    // A manual "spent" state models an intervening hit exhausting the store.
    x=controls(x,'character').get(/苍色祷歌/).tap();
  }
  const low=build(119,{...opts,'命座2':0},{},{ap:1000});
  near(low.damage(low.hits(1).find(r=>r.name==='C6'))[0],10327.32);
  assert.ok(!build(119,{'苍色祷歌':1}).hits(0).some(r=>r.reaction));
  console.log('10 C6 tick 14327.32 before/during/after Hymn, multiple targets, exclusive NA totals OK');
}

// Run the actual native reaction-panel branch, intercepting the three values
// sent to hk before Flutter formatting. Non-CRIT rows are plain text widgets.
const mainSource=fs.readFileSync('main.dart.js','utf8');
function nativeReactions($){
  const start='r=A.a([A.a2(A.b("Elemental Reactions Panel")',end='GIUpdate.reactions(';
  assert.equal(mainSource.split(start).length,2);
  assert.equal(mainSource.split(end).length,2);
  const code=mainSource.slice(mainSource.indexOf(start),mainSource.indexOf(end));
  const entries=[],texts=[];
  const pass=x=>x, blank=()=>null;
  const A={a:pass,b:pass,a2:v=>texts.push(v),j:blank,e:blank,r:blank,R:pass,c4:blank,cL:blank,be:blank};
  const B={j:{Y:blank},b:{i:pass,l:pass}};
  const s={hk:(_,title,a,b,c,...values)=>entries.push({title,values})};
  vm.runInNewContext(code,{GIUpdate:U,A,B,s,$,b3:null,h4:null,g9:'Bountiful Cores Bloom',h0:'Hyperbloom',f8:'DMG'});
  return name=>{
    const rows=entries.filter(r=>r.title.startsWith(name+':'));
    const index=texts.findIndex(t=>typeof t==='string'&&t.startsWith(name+':'));
    assert.equal(rows.length+Number(index!==-1),1,name);
    return rows[0]?.values||[texts[index+2]];
  };
}
{
  const targets=[['Bloom','绽放',100],['Hyperbloom','超绽放',200],['Burgeon','烈绽放',300]];
  for(const self of [true,false])for(const moon of [1,0,2,1])for(const fU of [true,false,true]){
    const panel={b2Y:100,b3F:200,b30:300,b31:400,fU};
    const x=self?build(119,{'月兆·初辉 / 满辉':moon},{},panel):build(150,{},ally(119,{'月兆':moon}),panel);
    const native=nativeReactions(x.$);
    const bridge=display(x,2).totals;
    const factor=moon===1?(fU?1.35:1.15):(fU?1.2:1);
    for(const [en,cn,base] of targets){
      const row=native(en);
      near(row[0],base);
      near(row[1]??row[0],base*factor,en+' avg');
      assert.equal(row.length,factor===1?1:3);
      if(factor>1)near(row[2],base*2);
      if(moon===1){
        const other=bridge.find(r=>r.title===cn);
        assert.ok(other,cn);
        other.values.forEach((v,i)=>near(v,row[i]));
      }
    }
    const burn=native('Burning');
    assert.equal(burn.length,fU?3:1);
    near(burn[1]??burn[0],fU?480:400);
    if(fU)near(burn[2],800);
    const sources=Number(moon===2)+Number(fU);
    near(x.v.lunarBloomCR||0,10*sources);
    near(x.v.lunarBloomCD||0,20*sources);
    const lunar=x.damage(direct('lunarBloom','dendro'));
    near(lunar[1]/lunar[0],[1,1.02,1.08][sources]);
  }
  assert.equal(mainSource.split('const extra=GIUpdate.prepare(h2,B)').length,2);
  assert.equal(fs.readFileSync('update/bridge.js','utf8').split('active=stats;').length,2);
  console.log('11 native and bridge Bloom 1/1.15/1.20/1.35, Burning 1/1.20, Lunar isolation OK');
}

{
  const key='月兆·初辉 / 满辉';
  // 150 has no Moonsign. These are independent team-level inputs, not an
  // inference from the artificial Nefer + Lauma "Nascent" script case.
  for(const [id,field,gain] of [[119,'lunarBloomElevation',25],[130,'crystallizeElevation',25],[122,'lunarBloomElevation',15]]){
    for(const moon of [1,2,1]){
      const expected=moon===2?gain:0;
      const own={'命座6':1,[key]:moon,'命座1·历览编录':2,'露米 / 露米满辉':moon===1?2:0};
      const self=build(id,own);
      near(self.v[field]||0,expected,'12 self '+id);
      if(id===130)assert.equal(self.v.state.catalog,2);
      else assert.equal(self.hits(1).filter(r=>r.name==='C6').length,1);
      const saved=U.serialize();
      U.restore(saved); near(self.recalc().v[field]||0,expected);
      near(build(id,{...own,'命座6':0}).v[field]||0,0);
      const teammate=build(150,{},ally(id,{'6命':1,'月兆':moon,'天赋1':moon===1?2:0,'1命':1,'队友防御力':2000}));
      near(teammate.v[field]||0,id===122?0:expected,'12 ally '+id);
      if(id===130)near(teammate.v.crystallizeFlat,2250);
    }
  }
  for(const id of [122,130]){
    let x=build(id,{'命座6':1});
    const field=id===122?'lunarBloomElevation':'crystallizeElevation';
    for(const m of [2,1,2]){
      const ui=controls(x,'character');
      assert.ok(ui.texts.some(t=>t.includes('队伍月兆等级')));
      const menu=ui.menus.find(d=>d.items.some(o=>o.label==='满辉'));
      menu.cb.$1(m);x=x.recalc();
      near(x.v[field]||0,m===2?(id===122?15:25):0);
    }
  }
  const pair=build(122,{'命座6':1,[key]:2},ally(119,{'月兆':2,'6命':1}));
  near(pair.v.lunarBloomElevation,40);
  assert.equal(pair.v.state.bloomCrit,undefined);
  near(pair.v.lunarBloomCR,10);
  near(pair.v.lunarBloomCD,20);
  const pair2=build(119,{'命座6':1,[key]:2},ally(130,{'月兆':2,'6命':1}));
  near(pair2.v.lunarBloomElevation,25);
  near(pair2.v.crystallizeElevation,25);
  console.log('12 Nascent/Ascendant, Lumi independence and two-source teams OK');
}

{
  const gift='虚己之赐 / 圣祝之引', promote='命座6·全队升变', partyPromote='6命·全队升变';
  const make=(mode,c2,c6,up=0,bo=2500)=>build(131,{[gift]:mode,'命座2':c2,'命座6':c6,[promote]:up},{},{bo});
  const teammate=(mode,c2,c6,up=0,bo=2500)=>build(150,{},ally(131,{'战技':mode,'2命':c2,'6命':c6,
    [partyPromote]:up,'队友攻击力':bo,'队友战技等级':10}));
  for(const mode of [0,1,2,1,0])for(const c6 of [1,0])for(const c2 of [1,0])for(const up of [0,1]){
    const effective=mode&&up&&c6?2:mode;
    const gain=effective?375+(c2?300:0)+(effective===2?300:0):0;
    const shred=c2&&effective===2?25:0, ignore=c6&&effective===2?40:0;
    const other=teammate(mode,c2,c6,up);
    near(other.v.flatAtk||0,gain,'13 party grant');
    near(other.v.cryoShred||0,shred);near(other.v.pyroShred||0,0);
    near(other.v.ignoreDef||0,ignore);near(U.ignoreDef(),ignore);
    const self=make(mode,c2,c6,up);
    assert.equal(self.v.state.gift,effective);
    near(self.$.bo-2500,gain);
    near(self.v.pyroShred||0,shred);near(self.v.cryoShred||0,0);
    near(U.ignoreDef(),ignore);
    const info=self.hits(1).find(r=>r.utility==='buff'&&r.name.includes('攻击力'));
    near(C.base(info.terms,self.$),gain);
    const hint=controls(self,'character').buttons.find(b=>/攻击力 \+/.test(b.label));
    assert.ok(hint.label.includes('攻击力 +'+gain+' '),hint.label);
    assert.ok(display(self,1).labels.some(s=>s.includes('攻击力:'+gain)));
  }
  near(make(2,1,1,0,5000).$.bo,6200);
  near(teammate(2,1,1,0,5000).v.flatAtk,1200);
  for(const lang of ['zh','ja','en']){
    const x=make(1,0,0);
    assert.ok(controls(x,'character',lang).buttons.some(b=>b.label.includes('+375')));
    assert.ok(!display(x,1,lang).labels.some(s=>s.includes('431')));
  }
  let x=make(1,1,1);
  x=controls(x,'constellation').get(/全队升变/).tap();
  near(x.$.bo,3475); assert.equal(controls(x,'character').get(/^圣祝之引$/).selected,true);
  const saved=U.serialize();
  U.restore(saved);x=x.recalc();near(x.v.ignoreDef,40);
  x=controls(x,'constellation').get(/全队升变/).tap();
  near(x.$.bo,3175);near(U.ignoreDef(),0);
  x=teammate(1,1,1);
  x=controls(x,'party').get(/尼可.*全队升变/).tap();
  near(x.v.flatAtk,975);near(x.v.cryoShred,25);near(U.ignoreDef(),40);
  assert.equal(controls(x,'party').get(/尼可\(战技·圣祝之引/).selected,true);
  x=controls(x,'party').get(/尼可.*全队升变/).tap();
  near(x.v.flatAtk,675);near(x.v.cryoShred||0,0);near(U.ignoreDef(),0);
  console.log('13 Nicole self/ally grants, C2/C6, party promotion, cap and displayed grants OK');
}

{
  const nicole=mode=>ally(131,{'战技':mode,'队友攻击力':3200,'队友战技等级':10});
  const columbina=ally(125,{'2命':1,'月曜类型':1,'队友生命上限 / 100':480});
  const voya=ally(140,{'1命':1,'队友生命上限 / 100':500});
  const iansan=ally(110,{'爆发':1,'队友攻击力':2500,'队友爆发等级':10,'夜魂值（42起高档）':54});
  const both=ally(131,{'战技':2,'2命':1,'队友攻击力':3200});
  const c2=ally(131,{'战技':1,'2命':1,'队友攻击力':3200});
  const ine=(allies,enabled=1)=>build(116,{'参数重构':enabled,'命座1':1},allies,{bo:1600});
  // Unverified pairs (Voya C1 and Iansan Q) are compatibility controls only.
  for(const [sources,atk,em] of [[nicole(1),2080,96],[columbina,2080,124.8],
    [nicole(2),2380,114],[c2,2380,114],[both,2680,132],[{},1600,96],
    [voya,2000,120],[iansan,2275,136.5],[{...both,...columbina},3160,160.8],
    [{...nicole(1),...voya,...iansan},3155,160.5],[nicole(0),1600,96]]){
    const x=ine(sources);
    near(x.$.bo,atk);
    near(x.$.ap,em,'14 Ineffa');
    near(x.v.lunarCharged,Math.min(50,atk*.025));
    assert.ok(controls(x,'character').get(/全相重构协议/).label.includes('+'+em));
    const saved=U.serialize();
    U.restore(saved);
    near(x.recalc().$.ap,em);
    near(ine(sources,0).$.ap,0);
    near(ine(sources).$.ap,em);
  }
  const grants=ine({...both,...columbina,...voya,...iansan}).v.state.atkGrants;
  for(const [name,attribute,amount] of [['nicoleSkill','atk',480],['nicoleSharing','fixed',300],
    ['nicoleC2','fixed',300],['columbinaC2','hp',480],['voyaC1','hp',400],['iansanBurst','atk',675]]){
    assert.equal(grants[name].attribute,attribute);near(grants[name].amount,amount);
  }
  // Other ATK readers are not globally debuffed.
  near(build(120,{},nicole(1),{bo:1000}).$.ap,118.4);
  near(ine(ally(131,{'战技':1,'队友攻击力':5000})).$.ap,96);
  // Read the local Q table and exercise the actual native Bennett branch.
  const q=JSON.parse(mainSource.match(/"b5k",\(\)=>A\.aJ\((\[[0-9.,]+\])/)[1]);
  const ratio=q[q.findIndex((n,i)=>i%2===0&&n===10)+1];
  const from='if($.p8){a2=$.zM',to='if($.po){a3=$.A_';
  for(const marker of [from,to])assert.equal(mainSource.split(marker).length,2);
  const snippet=mainSource.slice(mainSource.indexOf(from),mainSource.indexOf(to));
  for(const enabled of [true,false,true])for(const c1 of [false,true]){
    const opts={'虚己之赐 / 圣祝之引':1,'命座4':1,'魔导·秘仪':1};
    const x=build(131,opts);
    const extra=U.prepare(x.m,{bj:{h:()=>({h:(_,k)=>k==='element'?'pyro':80})}});
    const $={...stats,l:x.m.y,p8:enabled,p7:c1,zM:100000/(ratio+(c1?20:0)),vp:10,b5k:()=>({h:()=>ratio})};
    const context={$,extra};
    vm.runInNewContext(snippet,context);
    near(context.a2,enabled?1000:0);
    $.bo+=context.a2;
    U.bonuses($,extra);
    const total=enabled?3875:2875;
    near($.bo,total); near(extra.state.giftPaid.scaled,375);
    near(extra.hitFlat,total*.7);near(extra.projectionFlat,total*3);
    near(extra.state.atkGrants?.bennettBurst?.amount||0,enabled?1000:0);
    const row=C.attacks(JSON.parse(fs.readFileSync('assets/assets/character/10000131.json','utf8')),1,extra,'CN')
      .find(r=>r.name==='虚己之赐·攻击力');
    near(C.base(row.terms,$),375);
  }
  console.log('14 source-specific conversion, two fixed grants, full ATK readers, native Bennett OK');
}

{
  // Both native switches control the same persisted flag. The Quicken switch is separate.
  assert.ok(mainSource.includes('"nahidaconstellation2On2",$.fU'));
  assert.ok(mainSource.includes('r=c1.h(c0,"nahidaconstellation2On2")\n$.fU=r==null?$.fU:r'));
  for(const [code,handler] of [[73,'atw'],[119,'aN0'],[122,'aN0']]){
    const panel={bK:50,bs:100,pB:true};
    const start='A.'+handler+'.prototype={\n$1(a){';
    assert.equal(mainSource.split(start).length,2);
    const body=mainSource.split(start)[1].split('},')[0];
    const setC2=value=>vm.runInNewContext('(function(a){'+body+'}).call(view,enable)',
      {$:panel,view:{a:{d:{q(){}}}},enable:value});
    for(const [moon,c2,avg,crit] of [[0,0,1.50,2],[0,1,1.72,2.2],[1,1,1.72,2.2],
      [2,0,1.72,2.2],[2,1,1.98,2.4],[0,0,1.50,2]]){
      setC2(!!c2);
      const x=build(code,{'月兆·初辉 / 满辉':moon},ally(119,{'月兆':moon}),panel);
      const row=direct('lunarBloom','dendro'), [raw,expected,critical]=x.damage(row);
      near(expected/raw,avg,'11b '+code+' moon '+moon+' C2 '+c2);
      near(critical/raw,crit);
      for(const r of [...parts,direct('starSuper','cryo'),direct('starSwirl','anemo')]){
        const [a,b,c]=x.damage(r);
        near(b/a,1.5);near(c/a,2);
      }
      if(moon===2&&c2){
        const save=U.serialize();
        U.restore(save);
        panel.bK=95;
        const [a,b,c]=x.recalc().damage(row);
        near(b/a,2.4);near(c/a,2.4);
        panel.bK=50;
      }
    }
  }
  console.log('11b Nahida self/ally, Nascent, Ascendant, 1.50/1.72/1.72/1.98 and CR cap OK');
}

{
  const cfg=(last,opt={})=>({'party:moonsign':{'启用':1,'月兆':2,'最后触发':last,...opt}});
  const fire=cfg(1,{'队友攻击力':4000,'队友生命上限 / 100':300});
  let x=build(122,{},fire,{ap:1000});
  near(x.v.lunar,36,'15 Pyro');
  const menu=controls(x,'party').menus.find(m=>m.items.some(i=>i.label==='火')&&m.items.length===8);
  assert.ok(menu);
  menu.cb.$1(2);
  x=x.recalc();
  near(x.v.lunar,18,'15 later Hydro replaces 36');
  const saved=U.serialize();
  U.restore(saved);
  x=x.recalc();
  near(x.v.lunar,18);
  for(const [lang,key] of [['zh',/非月兆/],['en',/non-Moonsign/i],['ja',/月兆を持たない/]])
    assert.ok(controls(x,'party',lang).get(key).label.includes('18%'));
  x=controls(x,'party').get(/非月兆/).tap();
  near(x.v.lunar||0,0);
  x=controls(x,'party').get(/非月兆/).tap();
  near(x.v.lunar,18);
  for(const [last,key,cap] of [[1,'队友攻击力',4000],[2,'队友生命上限 / 100',600],
    [3,'队友攻击力',4000],[4,'队友攻击力',4000],[5,'队友防御力',3600],
    [6,'队友元素精通',1600],[7,'队友元素精通',1600]]){
    for(const [value,want] of [[cap/2,18],[cap,36],[cap+100,36],[0,0]]){
      const y=build(150,{},cfg(last,{[key]:value}),{ap:1000});
      near(y.v.lunar||0,want);
      for(const row of [direct('lunarBloom','dendro'),...parts.slice(0,2)]){
        const raw=y.damage(row)[0], no=C.reaction(row,{...y.v,lunar:0},y.$)[0];
        near(raw/no,(3+want/100)/3,'15 EM additive');
      }
      near(y.damage(parts[2])[0],C.reaction(parts[2],{...y.v,lunar:0},y.$)[0]);
    }
    for(const off of [{'月兆':0},{'月兆':1},{'启用':0}])
      near(build(150,{},cfg(last,off)).v.lunar||0,0);
  }
  const panel={bo:4000};
  const self=build(106,{},cfg(8),panel);
  near(self.v.lunar,36);panel.bo=2000;near(self.recalc().v.lunar,18);
  near(build(106,{},{...cfg(8),...ally(131,{'战技':1,'队友攻击力':3200})},panel).v.lunar,22.32);
  near(build(95,{},cfg(8),{as:30000}).v.lunar,18);
  near(build(103,{},cfg(8),{cu:1800}).v.lunar,18);
  near(build(109,{},cfg(8),{ap:800}).v.lunar,18);
  for(const id of [116,119,120,122,125,126,130])near(build(id,{},cfg(8)).v.lunar||0,0);
  near(build(122,{},{...fire,...ally(121,{'6命':1})}).v.lunar,51);
  U.restore(null);
  near(self.recalc().v.lunar||0,0);
  console.log('15 last caster 36 -> 18, seven elements, live self stats, cap and expiry OK');
}

function switchTo(x,code,element){
  x.m.y=idOf(code);
  return U.prepare(x.m,{bj:{h:()=>({h:(_,k)=>k==='element'?element:80})}});
}
{
  const x=build(122,{},{'party:moonsign':{'启用':1,'月兆':2,'最后触发':2,'队友生命上限 / 100':300}});
  const saved=U.serialize();
  near(x.v.lunar,18);
  near(switchTo(x,120,'electro').lunar||0,0);
  near(switchTo(x,122,'dendro').lunar||0,0);
  switchTo(x,120,'electro'); U.restore(saved);
  near(switchTo(x,122,'dendro').lunar,18);
}

{
  const dream={'梦浮':1}, next='廓然梦生·下次周期命中', exclude='不可转化精通';
  const hit={...dream,[next]:1};
  const panel={ap:1000,bo:2500,bK:50,bs:100};
  let x=build(109,hit,ally(109,{'战技':1}),panel,swirlLight);
  near(x.$.ap,1100,'16 Dreamdrifter self');
  near(x.v.swirl,495);near(x.v.starSwirl,49.5);
  const saved=U.serialize();
  for(let i=0;i<3;i++){
    U.restore(saved);x=x.recalc();near(x.$.ap,1100);
    const [cast,tick,star]=x.hits(1);
    near(C.base(cast.terms,x.$),2598.48);
    near(C.base(tick.terms,x.$),2021.04+11000);
    assert.equal(tick.type,'skill');assert.equal(tick.reaction,undefined);
    assert.equal(star.reaction,'starSwirl');assert.ok(!star.indirect);
    assert.equal(star.el,'anemo');near(C.base(star.terms,x.$),11000);
    near(x.damage(star)[0],11000*(1+6*1100/3100+.495));
    assert.ok(!x.hits(2).some(r=>r.reaction||r.terms?.some(([k,v])=>k==='allEM'&&v===1000)));
  }
  for(const [lang,per,chip] of [['zh',/每100点精通/,/廓然梦生/],['en',/per 100 EM/,/Vast Be the Dream/],['ja',/元素熟知100ごと/,/廓然夢生/]]){
    const ui=controls(x,'character',lang);
    assert.match(ui.get(per).label,/45%.*4.5%/);
    assert.ok(ui.buttons.some(b=>chip.test(b.label)&&b.label.includes('2.5')));
    const disp=display(x,1,lang);
    assert.equal(disp.singles.length,2);
    assert.equal(disp.totals.length,1);
    [1,1.5,2].forEach((f,i)=>{
      near(disp.singles[1].values[i],13021.04*f);
      near(disp.totals[0].values[i],x.damage(x.hits(1)[2])[i]);
    });
  }
  x=controls(x,'character').get(/每100点精通/).tap();
  near(x.$.ap,1000);assert.equal(x.hits(1).length,2);
  x=controls(x,'character').get(/每100点精通/).tap();
  near(x.$.ap,1100);assert.equal(x.hits(1).length,2);
  const noLight=build(109,hit,{},panel);
  assert.equal(noLight.hits(1).length,2);
  near(C.base(noLight.hits(1)[1].terms,noLight.$),13021.04);
  for(const [opt,expected] of [[{[next]:1},1000],[dream,1100],[{...dream,[exclude]:200},1080],
    [{...dream,[exclude]:2000},1000]]){
    const a=build(109,opt,{},panel,swirlLight);
    near(a.$.ap,expected);assert.equal(a.hits(1).length,2);
    near(C.base(a.hits(1)[1].terms,a.$),2021.04);
  }
  const fixed=build(109,dream,{},{ap:1000/1.1});
  near(fixed.$.ap,1000);near(fixed.v.swirl,450);near(fixed.v.starSwirl,45);
  const mate=opt=>build(143,{},ally(109,{'战技':1,'队友元素精通':1000,...opt}),{ap:500});
  const y=mate({});
  near(y.v.em,100);near(y.$.ap,600);near(y.v.swirl,450);near(y.v.starSwirl,45);
  near(mate({[exclude]:200}).v.em,80);near(mate({'战技':0}).v.em,0);
  near(mate({'1命':1}).v.swirlFlat,11000);
  near(build(109,hit,ally(108,{'4命':1}),panel).$.ap,1166);
  const z=mate({});near(switchTo(z,109,'anemo').em,0);
  near(switchTo(z,143,'anemo').em,0);
  console.log('16 1000 -> 1100/+100, tick +11000, direct star row, fixed 450/45 and no feedback OK');
}

{
  const star='栗烈寒星存在', blades='凝冰之刃', cd='冰凝冷却中';
  const stage={level:90,levels:[10,10,10],element:'cryo',cons:0};
  C.configure(JSON.parse(fs.readFileSync('assets/assets/character/10000005-2.json','utf8')),
    stage,k=>radiation[k]||0,()=>{});
  assert.ok(!stage.infused,'17 Radiance alone cannot infuse');
  const panel={bo:2000,bK:50,bs:100};
  for(const [id,second] of [['10000005-2',260.02],['10000007-2',282.8]]){
    const make=(cfg,rx)=>build(id,cfg,{},panel,rx);
    for(const [rx,kind] of [[{},undefined],[radiation,'starSuper'],[swirlLight,'starSwirl']]){
      for(const present of [0,1]){
        const infuse=present&&kind==='starSuper';
        for(const [n,cool] of [[0,0],[2,0],[3,1],[3,0]]){
          const special=n===3&&!cool;
          const x=make({[star]:present,[blades]:n,[cd]:cool,'寒辉':4},rx);
          near(x.v.state.cold,special?6:4);
          const rows=x.hits(0), charged=rows.filter(r=>r.type==='charged');
          assert.equal(charged.length,3);
          const [p,q,total]=charged;
          assert.deepEqual(total.parts.map(p=>p.row),[p,q]);
          for(const r of rows.filter(r=>!r.parts)){
            const isIce=special&&r.type==='charged';
            assert.equal(r.el,isIce||infuse?'cryo':'physical');
            assert.equal(r.reaction,isIce?kind:undefined);
            assert.ok(!r.indirect);
            const extra=isIce?140:infuse?80:0;
            assert.deepEqual(r.terms.slice(1),extra?[['allatk',extra]]:[]);
          }
          for(const r of charged)assert.equal(r.name.includes('冰凝'),special);
          near(C.base(p.terms,x.$)/20,(special?250.5:110.5+(infuse?80:0)));
          near(C.base(q.terms,x.$)/20,(special?second:second-140+(infuse?80:0)));
          if(special){
            const save=U.serialize();
            U.restore(save);near(x.recalc().v.state.cold,6);
            for(const locale of ['zh','en','ja']){
              const shown=display(x,0,locale), label=locale==='zh'?'冰凝':locale==='en'?'Frostbound':'氷凝';
              const sum=shown.totals.find(r=>r.title.includes(label)&&!r.title.includes('['));
              assert.ok(sum,label);
              const values=r=>kind?x.damage(r):[1,1.5,2].map(f=>C.base(r.terms,x.$)*f);
              sum.values.forEach((v,i)=>near(v,values(p)[i]+values(q)[i]));
              assert.ok(controls(x,'character',locale).buttons.some(b=>b.label.includes('15')&&b.label.includes('140%')));
            }
          }
        }
      }
    }
    const full=make({[blades]:3,'寒辉':7,[star]:1},radiation);
    near(full.v.state.cold,8);
    near(full.recalc().v.state.cold,8);
    const cooldown=controls(full,'character').get(/冷却/).tap();
    near(cooldown.v.state.cold,7);
    assert.ok(cooldown.hits(0).every(r=>!r.name.includes('冰凝')));
    near(controls(cooldown,'character').get(/冷却/).tap().v.state.cold,8);
    switchTo(full,106,'pyro');
    const back=switchTo(full,id,'cryo');
    assert.ok(!back.state.iceCharge&&!back.state.infused);
  }
  console.log('17 Travelers: 250.5 + 260.02/282.8, no double infusion, 2 Chill per pair and three totals OK');
}

{
  const cfg={'奇谋状态':1,'本人触发冰反应':1,'2命':1,'破邪之刃追加攻击':1};
  const party=opt=>build(143,{},ally(129,opt));
  const both=party(cfg);
  near(both.v.atk,15,'18 Lohen trigger');near(both.v.em,200);
  for(const stance of [0,1])for(const cryo of [0,1])for(const c2 of [0,1])for(const follow of [0,1]){
    const opts={'奇谋状态':stance,'本人触发冰反应':cryo,'2命':c2,'破邪之刃追加攻击':follow};
    const x=party(opts);
    near(x.v.atk,stance&&cryo?15:0);
    near(x.v.em,c2&&follow?200:0);
    const self=build(129,{'奇谋状态':stance,'队友触发冰反应':cryo,'命座2':c2},ally(129,cfg));
    near(self.v.atk,stance&&cryo?15:0);
    near(self.v.em,0);
    assert.ok(!controls(self,'party').buttons.some(b=>b.label.startsWith('洛恩(')));
  }
  const combo=build(143,{},{...ally(129,cfg),...ally(108,{'4命':1})});
  near(combo.v.em,260);
  let x=party(cfg);
  const save=U.serialize(); U.restore(save);
  x=x.recalc();near(x.v.em,200);near(x.v.atk,15);
  for(const [lang,key] of [['zh',/洛恩/],['en',/Lohen/],['ja',/破邪/]]){
    assert.ok(controls(x,'party',lang).buttons.some(b=>key.test(b.label)&&b.label.includes('8')));
  }
  x=controls(x,'party').get(/洛恩.*本人触发冰反应/).tap();
  near(x.v.atk,0);near(x.v.em,200);
  x=controls(x,'party').get(/洛恩.*破邪之刃追加攻击/).tap();
  near(x.v.em,0);
  x=party(cfg);
  near(switchTo(x,129,'cryo').em,0);
  near(switchTo(x,143,'anemo').em,0);
  console.log('18 Lohen 16 combinations, trigger recipient +15%, independent C2 +200 and self exclusion OK');
}

{
  const grant=moon=>ally(120,{'6命':1,'月兆':moon});
  for(const moon of [2,1,2,0]){
    const up=moon===2?10:0, opt=grant(moon);
    const x=build(116,{},opt,{bK:50,bs:100});
    near(x.v.lunarChargedElevation||0,up,'19 team');
    const y=build(120,{'命座6':1,'月兆·满辉':+(moon===2)},opt);
    near(y.v.lunarChargedElevation,35+up,'19 self');
    near(build(120,{},opt).v.lunarChargedElevation||0,0);
    const off=build(116,{},{},{bK:50,bs:100});
    for(const r of [parts[0],direct('lunarCharged','electro'),parts[1],direct('lunarBloom','dendro'),...parts.slice(2)]){
      const before=off.damage(r);
      x.damage(r).forEach((n,i)=>near(n/before[i],r.reaction==='lunarCharged'?1+up/100:1));
    }
  }
  const stacked=build(116,{},{...grant(2),...ally(125,{'3命':1})});
  near(stacked.v.lunarElevation,1.5);
  near(stacked.damage(parts[0])[0]/build(116).damage(parts[0])[0],1.115);
  let x=build(116,{},grant(2));
  for(const [loc,rx] of [['zh',/菲林斯.*6命/],['en',/Flins.*C6/],['ja',/フリンズ.*6凸/]])
    assert.match(controls(x,'party',loc).get(rx).label,/10%/);
  const save=U.serialize();U.restore(save);
  x=x.recalc();near(x.v.lunarChargedElevation,10);
  x=controls(x,'party').get(/菲林斯.*6命/).tap();
  near(x.v.lunarChargedElevation||0,0);
  U.restore(save);x=x.recalc();
  near(switchTo(x,120,'electro').lunarChargedElevation||0,0);
  near(switchTo(x,116,'electro').lunarChargedElevation||0,0);
  console.log('19 Flins C6 ally 0/10, self 35/45, additive elevation, CRIT columns and toggles OK');
}

{
  // Check the existing local owner branch without changing roster support.
  const ch=JSON.parse(fs.readFileSync('assets/assets/character/10000148.json','utf8'));
  for(const off of [0,1]){
    const s={level:90,levels:[10,10,10],cons:6,polarActive:true}, gains={};
    C.configure(ch,s,(k,max,init=0)=>({'后台':off,'猎者之准·前台':2})[k]??init,
      (k,n)=>gains[k]=(gains[k]||0)+n);
    near(gains.atk||0,off?0:42.4);near(gains.em||0,off?0:100);
    near(gains.starSuper||0,off?0:40);
  }
}

{
  const cfg=(stacks,off=0)=>({'战技':stacks,'队友战技等级':10,'后台':off});
  const hunter=(stacks,off=0,lit=true)=>build(133,{},ally(148,cfg(stacks,off)),{},lit?radiation:{});
  for(const stacks of [1,2,0])for(const off of [0,1])for(const lit of [true,false]){
    const x=hunter(stacks,off,lit);
    near(x.v.atk,off?0:21.2*stacks);
    near(x.v.em,!off&&stacks===2?100:0);
    near(x.v.starSuper||0,lit&&!off?20*stacks:0,'20 Stellarconduct');
    near(x.v.starSwirl||0,0);
    assert.equal(x.v.state.hunterStacks,stacks);
    const save=U.serialize();U.restore(save);
    near(x.recalc().v.starSuper||0,x.v.starSuper||0);
  }
  assert.equal(P.elements[148],'electro');
  let x=hunter(2);
  for(const [lang,rx] of [['zh',/阿罗夏.*6命/],['en',/Alyosha.*C6/],['ja',/アリョーシャ.*6凸/]])
    assert.match(controls(x,'party',lang).get(rx).label,/40%/);
  x=controls(x,'party').get(/阿罗夏.*后台/).tap();
  near(x.v.atk,0);near(x.v.starSuper||0,0);
  assert.equal(JSON.parse(U.serialize())['party:10000148']['战技'],2);
  x=controls(x,'party').get(/阿罗夏.*后台/).tap();
  near(x.v.starSuper,40);near(x.v.atk,42.4);near(x.v.em,100);
  x=controls(x,'party').get(/阿罗夏.*辉映/).tap();
  near(x.v.starSuper||0,0);near(x.v.atk,42.4);
  const old=build(133,{},ally(148,{'战技':2}),{},radiation);
  near(old.v.starSuper,40);
  const stack=build(133,{},{...ally(148,cfg(2)),...ally(147,{'6命':1,'队友攻击力':2500})},{},radiation);
  near(stack.v.starSuper,65);
  near(switchTo(stack,148,'electro').atk,0);
  near(switchTo(stack,133,'cryo').atk,0);
  console.log('20 Alyosha 21.2/42.4 ATK, 0/100 EM, 20/40 Stellarconduct while on-field, Electro palette OK');
}

{
  const src=(rx,bell=1,rite=1,hex=1)=>ally(132,{'天赋':bell,'魔导·秘仪':rite,
    '受益者为魔导角色':hex,'振铃期间的反应':rx,'队友攻击力':2500});
  for(const rx of [2,3,0,1])for(const bell of [1,0])for(const rite of [1,0])for(const hex of [1,0]){
    const x=build(hex?128:143,{},src(rx,bell,rite,hex));
    const valid=rx>=2&&bell&&rite&&hex;
    near(x.v.atk,valid?30:0,'21 recipient');
    for(const k of ['normal','charged','plunge','skill','burst'])near(x.v[k]||0,bell?12.5:0);
    const saved=U.serialize();U.restore(saved);near(x.recalc().v.atk,x.v.atk);
  }
  near(build(143,{},ally(132,{'天赋':1,'魔导·秘仪':1,'振铃期间的反应':2})).v.atk,0);
  near(build(128,{},ally(132,{'天赋':1,'6命':1})).v.flatAtk,350);
  near(build(128,{},{...src(3),...ally(129,{'奇谋状态':1,'本人触发冰反应':1})}).v.atk,45);
  let x=build(128,{},src(2));
  for(const [lang,rx] of [['zh',/布伦妮.*魔导·秘仪/],['en',/Prune.*Hexerei.*5s/],['ja',/プルーネ.*魔導・秘儀/]])
    assert.match(controls(x,'party',lang).get(rx).label,/30%/);
  x=controls(x,'party').get(/布伦妮.*受益者/).tap();
  near(x.v.atk,0);near(x.v.normal,12.5);
  x=controls(x,'party').get(/布伦妮.*受益者/).tap();
  near(x.v.atk,30);
  near(switchTo(x,132,'anemo').atk,0);
  near(switchTo(x,128,'anemo').atk,0);
  const ch=JSON.parse(fs.readFileSync('assets/assets/character/10000132.json','utf8'));
  for(const active of [0,1]){
    const s={level:90,levels:[10,10,10],cons:0}, gains={};
    C.configure(ch,s,(k,max,init=0)=>({'魔导·秘仪':1,'振铃鼓舞下魔导队友触发反应':active})[k]??init,
      (k,n)=>gains[k]=(gains[k]||0)+n);
    near(gains.atk||0,60*active,'21 owner only');
  }
  console.log('21 Prune 32 combinations, eligible Swirl/Stellar Swirl +30%, owner +60%, previous bell and C6 OK');
}

{
  const lamp=(e,q,moon,c6)=>ally(127,{'战技':e,'爆发':q,'满辉':moon,'6命':c6,
    '队友元素精通':1000,'水岩人数（至多3）':3,'队友爆发等级':10});
  for(const e of [1,0])for(const q of [0,1])for(const moon of [1,0])for(const c6 of [0,1]){
    const x=build(126,{},lamp(e,q,moon,c6));
    const lit=e||q;
    near(x.v.geoCR||0,lit?(c6?10:5):0,'22 lamp CR');
    near(x.v.geoCD||0,lit?(c6?30:10):0);
    near(x.v.em,lit&&moon?(c6?80:50):0);
    near(U.flat('geo','skill',x.$),q?844.8:0);
    near(U.flat('geo','other',x.$),0);
    near(x.v.directCrystallizeFlat||0,q?5666.56:0);
    near(x.v.crystallizeFlat||0,0);
    const saved=U.serialize();U.restore(saved);
    near(x.recalc().v.geoCR||0,x.v.geoCR||0);
  }
  const song=(vortex,shred,more={})=>({'流荡风旋':vortex,'风旋·风抗':shred,
    '领唱或重唱':1,'队友生命上限 / 100':500,...more});
  const allySong=(window,res,extra)=>ally(140,song(window,res,extra));
  const nicole=ally(131,{'爆发':1,'1命':1,'魔导·秘仪':1,'队友攻击力':2000});
  const valeri=ally(137,{'攻斥':1,'队友攻击力':2500});
  const d=GIValues.party[10000137];
  const valFlat=2500*(d.a7[9]+.3);
  for(const [id,el,source,raw] of [[95,'hydro',allySong(0,1),1400],
    [103,'geo',lamp(0,1,0,0),844.8],[116,'electro',valeri,valFlat]]){
    const x=build(id,{},{...source,...nicole});
    for(const type of ['normal','charged','plunge','skill','burst'])near(U.flat(el,type,x.$),raw);
    near(U.flat(el,'other',x.$),0,'22 no tag '+el);
    near(x.v.projectionFlat,6000);
    const slot=C.hideNA(x.m.y)?1:0;
    const rendered=display(x,slot).singles.filter(h=>h.title.includes('奥迹造影'));
    assert.equal(rendered.length,2);
    for(const h of rendered){
      assert.equal(h.type,'other');assert.equal(h.el,el);
      assert.deepEqual(h.terms.at(-1),['fix',6000]);
      near(U.flat(h.el,h.type,x.$),0);
    }
  }
  // A different flat Cryo source with no such restriction must survive.
  const mix=build(133,{},{...allySong(0,1),...ally(112,{'2命':1,'队友攻击力':2500})});
  near(U.flat('cryo','skill',mix.$),7400);near(U.flat('cryo','other',mix.$),6000);
  for(const owner of [true,false])for(const [window,res] of [[1,1],[0,1],[0,0],[1,0]]){
    const x=owner?build(140,{...song(window,res),'命座2':1}):
      build(95,{},allySong(window,res,{'2命':1}));
    near(x.v.anemoShred||0,res?35:0,'22 anemo RES at 5.5s');
    near(U.flat('hydro','skill',x.$),window?0:1400);
    near(U.flat('cryo','normal',x.$),window?0:1400);
    near(U.flat('hydro','other',x.$),0);
    near(x.v.starSwirlFlat||0,window?2600:0);
    near(x.v.starSwirlCD||0,window?60:0);near(x.v.hydroCD||0,window?0:50);
    const saved=U.serialize();U.restore(saved);
    near(x.recalc().v.anemoShred||0,res?35:0);
  }
  const legacy={'流荡风旋':1,'领唱或重唱':1,'队友生命上限 / 100':500};
  let x=build(95,{},ally(140,legacy));
  near(x.v.anemoShred,35);near(x.v.starSwirlFlat,2600);
  for(const [loc,rx] of [['zh',/风旋.*5秒/],['en',/Vortex.*5s/],['ja',/旋風.*5秒/]])
    assert.ok(controls(x,'party',loc).get(rx).selected);
  x=controls(x,'party').get(/风旋.*5秒/).tap();
  near(x.v.anemoShred,35);near(U.flat('hydro','skill',x.$),1400);
  x=controls(x,'party').get(/风旋.*6秒/).tap();
  near(x.v.anemoShred||0,0);
  x=build(140,legacy);near(x.v.anemoShred,35);
  x=controls(x,'character').get(/风旋.*5秒/).tap();
  near(x.v.anemoShred,35);near(U.flat('hydro','skill',x.$),1400);
  x=build(126,{},{...lamp(1,1,1,1),...allySong(1,1),...valeri});
  const after=switchTo(x,116,'electro');
  near(after.geoCR||0,0);near(after.anemoShred||0,0);near(after.electroFlat||0,0);
  console.log('22 E/Q and oath, tagged-only grants, intact projections, 5s/6s windows, 5.5s and old saves OK');
}

{
  const team=(kind=3,manual=0)=>ally(114,{'诸武相授':1,'全队元素':kind,'已手动加级':manual});
  const x=build(95,{},team());
  near(x.v.state.levels[1],11,'23 ally Skill');
  const compare=build(95);compare.m.as=11;
  assert.deepEqual(x.hits(1),compare.recalc().hits(1));
  const nativeModel=mainSource.match(/const extra=GIUpdate\.prepare\(h2,B\)\n([^\n]+)\np=A\.aD\(h2\.y\)/);
  assert.ok(nativeModel);
  for(const id of [37,95,102,112,106])for(const kind of [3,2,1,0,4])for(const manual of [0,1]){
    const a=build(id,{},team(kind,manual));
    for(const lv of [1,10,11,13,14,15]){
      a.m.as=lv;
      const target=Math.min(15,lv+Number(id!==106&&kind===3&&!manual));
      const b=a.recalc();
      const ctx={h2:b.m,extra:b.v};
      vm.runInNewContext(nativeModel[1],ctx);
      near(ctx.h2.as,target);near(ctx.h2.at,10);near(ctx.h2.Q,10);
      near(b.v.state.levels[1],target);near(b.m.as,lv);
      const saved=U.serialize();U.restore(saved);
      near(a.recalc().v.state.levels[1],target);
      near(a.m.as,lv);
    }
  }
  for(const manual of [0,1]){
    const a=build(114,{'水冰队·战技等级 +1':1,'已手动加级':manual},team());
    near(a.v.state.levels[1],manual?10:11);
    near(a.recalc().v.state.levels[1],manual?10:11);
    a.m.as=15;near(a.recalc().v.state.levels[1],15);
  }
  let y=build(112,{},team());
  for(const [lang,rx] of [['zh',/丝柯克.*诸武相授/],['en',/Skirk.*Mentorship/],['ja',/スカーク.*武芸伝授/]])
    assert.match(controls(y,'party',lang).get(rx).label,/\+1/);
  y=controls(y,'party').get(/丝柯克.*已手动/).tap();
  near(y.v.state.levels[1],10);
  y=controls(y,'party').get(/丝柯克.*已手动/).tap();
  near(y.v.state.levels[1],11);
  near(switchTo(y,114,'cryo').state.levels[1],10);
  near(switchTo(y,112,'cryo').state.levels[1],10);

  const point='蛇之狡谋·超过50', stance='七相一闪', cast='极恶技·尽后12.5秒';
  const sk=(c2,mode,post,river=0)=>build(114,{'命座2':c2,[stance]:mode,[cast]:post,
    [point]:30,'死河渡断':river,'命座6':1},{},
    {bo:c2&&mode&&post?2700:2000,ag:1000,bK:50,bs:100});
  for(const c2 of [0,1])for(const mode of [0,1])for(const post of [0,1]){
    const a=sk(c2,mode,post);
    near(a.v.state.extra,c2?22:12);
    near(a.v.atk,c2&&mode&&post?70:0);
  }
  for(const river of [0,3]){
    const base=sk(1,0,0,river), before=display(base,2);
    const on=sk(1,1,1,river), after=display(on,2);
    near(C.base(on.hits(1)[0].terms,on.$)/C.base(base.hits(1)[0].terms,base.$),1.35);
    for(const key of ['singles','totals']){
      assert.ok(before[key].length);assert.equal(before[key].length,after[key].length);
      before[key].forEach((r,j)=>r.values.forEach((n,i)=>near(after[key][j].values[i],n,'23 Ruin '+key)));
    }
  }
  let a=sk(1,1,1);
  const saved=U.serialize();U.restore(saved);a=a.recalc();near(a.v.atk,70);
  a=controls(a,'character').get(/^七相一闪/).tap();
  near(a.v.atk,0);near(a.v.state.extra,22);
  a=controls(a,'character').get(/^七相一闪/).tap();
  near(a.v.atk,0);
  a=controls(a,'character').get(/极恶技·尽后12.5秒/).tap();near(a.v.atk,70);
  near(build(114,{'命座2':1,[point]:19}).v.atk,0);
  console.log('23 pure dual team and native/extended Skill levels, manual +1 and cap, 12/22, flash-only ATK, exit and Ruin OK');
}

{
  const bed=(count,c1=0,off=1,hp=650,enabled=1)=>ally(95,{'天赋':enabled,'后台':off,
    '静养计数':count,'1命':c1,'队友生命上限 / 100':hp});
  for(const rank of [0,1])for(const count of [1,0,3])for(const off of [1,0])
    for(const hp of [650,300,250,310,900,500]){
      const x=build(129,{},bed(count,rank,off,hp));
      const value=count&&off?Math.max(0,Math.min(hp,650)-300)*(rank?10:8):0;
      near(U.flat('cryo','skill',x.$),value,'24 eligible hit');
      for(const type of ['normal','charged','plunge','burst','other'])near(U.flat('cryo',type,x.$),0);
      const saved=U.serialize();U.restore(saved);x.recalc();
      near(U.flat('cryo','skill',x.$),value);
    }
  const owner=build(95,{},bed(10,1));
  near(U.flat('hydro','skill',owner.$),0);
  near(build(106,{},bed(1,0,1,650,0)).v.skillFlat||0,0);
  // Each fixed sequence consumes only one charge per eligible hit, never
  // per CRIT column or redraw. Standalone alternatives start a new preview.
  const panel={bK:50,bs:100};
  const view=(id,count,c1=0)=>{
    const x=build(id,{},bed(count,c1),panel);
    const before=U.serialize();
    const first=display(x,1,'zh',true);
    assert.deepEqual(display(x,1,'zh',true),first);
    assert.equal(U.serialize(),before);
    return first;
  };
  for(const c1 of [0,1])for(const count of [0,1,2,3,4,8]){
    const unit=c1?3500:2800;
    for(const [id,kind,rx,max] of [[129,'singles',/镂骨彻心/,4],[133,'totals',/棱晶弹全部/,2],
      [123,'totals',/黑度之否全部/,3],[143,'totals',/翔风剑三阶灵剑全部/,5]]){
      const before=view(id,0,c1)[kind].find(r=>rx.test(r.title));
      const after=view(id,count,c1)[kind].find(r=>rx.test(r.title));
      assert.ok(before&&after,String(id));
      [1,1.5,2].forEach((f,i)=>near(after.values[i]-before.values[i],Math.min(max,count)*unit*f,'24 '+id));
    }
  }
  let x=build(140,{},{...bed(1),...ally(131,{'4命':1,'队友攻击力':2500})});
  near(U.flat('hydro','skill',x.$),4550);near(U.flat('hydro','burst',x.$),1750);
  for(const [lang,rx] of [['zh',/希格雯.*静养/],['en',/Sigewinne.*Off-field Skill/],['ja',/シグウィン.*待機中の元素スキル/]])
    assert.ok(controls(x,'party',lang).buttons.some(b=>rx.test(b.label)&&b.label.includes('2800')));
  x=controls(x,'party').get(/希格雯.*受益者在后台/).tap();
  near(U.flat('hydro','skill',x.$),1750);
  x=controls(x,'party').get(/希格雯.*受益者在后台/).tap();
  near(U.flat('hydro','skill',x.$),4550);
  near(switchTo(x,95,'hydro').skillFlat||0,0);
  near(switchTo(x,140,'hydro').skillFlat||0,0);
  console.log('24 Sigewinne 2800/3500, owner and off-field gates, charges per hit in 2/3/4/5-hit previews, redraw and save OK');
}

{
  const A={a:x=>x,at:()=>null,A:class{},aE:class{},d6:class{}};
  U.sets(fs.readFileSync('assets/assets/artifactlist.json','utf8'),A,{cm:{b:{},c:[]},a6Q:{b:{},c:[]},wT:[]},{});
  const lights=(night,silk)=>({'party:15041':{'启用':night},'party:15042':{'模式':silk}});
  function equipped(set,opt,party,split=false){
    const x=build(122,{},party);
    x.m.cx=String(set);x.m.cy=split?'15039':x.m.cx;
    U.restore(JSON.stringify({[set]:opt,...party}));
    return x.recalc();
  }
  const wearer={'后台 / 后台满辉':2};
  const both=equipped(15043,wearer,lights(1,2));
  near(both.v.lunar,80,'25 both allies');
  near(both.v.em,200);near(both.v.cr,0);
  for(const night of [0,1])for(const silk of [0,1,2]){
    const party=lights(night,silk);
    const want=10*(night+Number(!!silk));
    const base=build(122,{},party);
    near(base.v.lunar||0,want);near(base.v.em,60*silk);near(base.v.cr,0);
    near(equipped(15043,wearer,party).v.lunar,60+want);
    for(const set of [15041,15042])for(const own of [0,1,2])for(const other of [0,1]){
      const opt={'月辉明光·初辉 / 满辉':own,'另一种月辉明光':other};
      const x=equipped(set,opt,party);
      const kinds=new Set();
      if(night)kinds.add(15041);if(silk)kinds.add(15042);
      if(own)kinds.add(set);if(other)kinds.add(set===15041?15042:15041);
      near(x.v.lunar||0,10*kinds.size,'25 distinct categories');
      near(x.v.cr,set===15041?own*15:0);
      near(x.v.em,set===15041?80+60*silk:60*(own||silk));
      const saved=U.serialize();
      U.restore(saved);near(x.recalc().v.lunar||0,10*kinds.size);
      near(equipped(set,opt,party,true).v.lunar||0,want);
    }
  }
  let x=equipped(15043,wearer,{});
  for(const [lang,rx] of [['zh',/穹境4/],['en',/Night.*4pc/],['ja',/穹境4/]])
    assert.match(controls(x,'party',lang).get(rx).label,/10%/);
  x=controls(x,'party').get(/穹境4/).tap();near(x.v.lunar,70);
  x=controls(x,'party').get(/纺月4.*满辉/).tap();near(x.v.lunar,80);
  const saved=U.serialize();
  x=controls(x,'party').get(/穹境4/).tap();near(x.v.lunar,70);
  x=controls(x,'party').get(/纺月4.*满辉/).tap();near(x.v.lunar,60);
  U.restore(saved);x=x.recalc();near(x.v.lunar,80);
  near(switchTo(x,126,'geo').lunar||0,0);
  near(switchTo(x,122,'dendro').lunar||0,0);
  const repeat=equipped(15041,{'月辉明光·初辉 / 满辉':2,'另一种月辉明光':1},lights(1,2));
  near(repeat.v.lunar,20);
  const changed=controls(repeat,'artifact').get(/另一种月辉明光/).tap();
  near(changed.v.lunar,20);
  const extra=equipped(15043,wearer,{...lights(1,2),...ally(121,{'6命':1})});
  near(extra.v.lunar,95);
  console.log('25 0/10/20 by type, 15043 + both = 80%, duplicates, independent EM/CR, controls and reload OK');
}

{
  for(const c6 of [1,0])for(const c1 of [0,1])for(const [c2,veils] of [[0,0],[0,2],[0,3],[1,5]]){
    const cfg={'命座1':c1,'命座2':c2,'命座6':c6,'伪秘之帷':veils};
    const x=build(122,cfg,{},{ap:1000,bK:50,bs:100});
    const rows=x.hits(1),second=rows.find(r=>r.name==='幻戏自身二段伤害');
    const last=rows.filter(r=>r.name==='C6'),total=rows.find(r=>r.name==='幻戏全部伤害');
    assert.equal(last.length,c6);
    assert.equal(total.parts.length,5+c6);
    assert.equal(total.parts.filter(p=>p.row===last[0]).length,c6);
    if(c6){
      for(const [row,em] of [[second,85+60*c1],[last[0],120+60*c1]]){
        assert.equal(row.reaction,'lunarBloom');
        near(C.base(row.terms,{ap:100}),em,'26 '+row.name);
        near(row.factor,1+.08*veils);
        const base=x.$.ap*em/100*1.14*(1+6*x.$.ap/(x.$.ap+2000))*(1+.08*veils);
        x.damage(row).forEach((n,i)=>near(n,base*[1,1.5,2][i]));
      }
    }else assert.ok(!second.reaction);
    const view=display(x,1);
    const hits=[...view.singles,...view.totals].filter(r=>/^幻戏(自身|虚影)|^C6:/.test(r.title));
    assert.equal(hits.length,5+c6);
    const result=view.totals.find(r=>r.title==='幻戏全部伤害:');
    result.values.forEach((n,i)=>near(n,hits.reduce((sum,r)=>sum+r.values[i],0),'26 total'));
    const saved=U.serialize();U.restore(saved);
    assert.deepEqual(x.recalc().hits(1),rows);
  }
  console.log('26 Nefer C1/C6 independent, 85/145 and 120/180 EM, veils, three columns and one finisher OK');
}

{
  const layers='命座6·爆发消耗层数',spent='末次引爆·消耗信标';
  for(const n of [3,2,1,0,4])for(const river of [0,3]){
    const x=build(114,{'命座6':1,[layers]:n,'死河渡断':river},{},{bo:2000,bK:50,bs:100});
    const count=Math.min(3,n),view=display(x,2),extra=view.singles.find(h=>h.title.includes('协同'));
    assert.equal(extra?.count||0,count,'27 Burst cooperation');
    const main=view.totals.find(h=>h.title.includes('主爆发合计'));
    const all=view.totals.find(h=>h.title.includes('含C6协同合计'));
    assert.equal(!!all,!!count);
    if(count)assert.ok(extra.title.includes(750*count+'%'));
    for(const [i,factor] of [1,1.5,2].entries()){
      const base=2000*(2.20968*5+3.6828)*(river?1.6:1)*factor;
      near(main.values[i],base);
      if(count){
        near(extra.values[i],15000*count*factor);
        near(all.values[i],base+extra.values[i]);
      }
    }
    const normal=display(x,1).singles.filter(h=>h.title.startsWith('C6'));
    assert.deepEqual(normal.map(h=>h.type),['normal','charged']);
    for(const hit of normal){
      assert.equal(hit.count,3);near(hit.values[0],2000*1.8*3);
    }
    const saved=U.serialize();U.restore(saved);assert.deepEqual(display(x.recalc(),2),view);
  }
  assert.equal(build(114,{'命座6':1}).v.state.severStacks,1);
  assert.ok(!build(114,{[layers]:3}).hits(2).some(h=>h.sever));
  for(const c1 of [0,1])for(const n of [4,5,0,1,2,3,8])for(const c6 of [0,1]){
    const x=build(136,{'命座1':c1,'命座6':c6,'稳态·信标':2,[spent]:n},{},{ap:940,bK:50,bs:100});
    const count=Math.min(n,c1?5:4),rows=x.hits(1);
    near(x.$.ap,1000);
    const blast=rows.find(h=>h.name.includes('末次引爆'));
    assert.equal(!!blast,!!count);
    const single=rows.find(h=>h.name==='信标溢出·每枚');
    near(single.terms[0][1],144);
    const values=()=>display(x,1).totals;
    const before=values();
    x.v.starSuperFlat=1234;
    const after=values();
    if(count){
      assert.equal(blast.count,1);
      near(blast.terms[0][1],165.6*count);
      assert.equal(blast.reaction,'starSuper');
      near(blast.factor||1,c6?1.15:1);
    }
    const get=(list,token,i)=>list.find(h=>h.title.includes(token)).values[i];
    [1,1.5,2].forEach((f,i)=>{
      for(const list of [before,after])near(get(list,'溢出2枚',i),2*get(list,'溢出·每枚',i));
      const delta=token=>get(after,token,i)-get(before,token,i);
      const flat=1234*(c6?1.2:1)*f;
      near(delta('溢出2枚'),flat*2);
      if(count)near(delta('末次引爆'),flat,'27 one flat per blast');
    });
    const save=U.serialize();U.restore(save);
    assert.deepEqual(x.recalc().hits(1),rows);
  }
  near(build(136,{'稳态·信标':4}).v.state.beaconsSpent,4);
  let a=build(114,{'命座6':1,[layers]:2});
  for(const [loc,rx] of [['zh',/爆发消耗/],['en',/Burst stacks/],['ja',/消費層数/]])
    assert.match(controls(a,'constellation',loc).get(rx).label,/1500%/);
  a=controls(a,'constellation').get(/^3$/).tap();near(a.v.state.severStacks,3);
  a=controls(a,'constellation').get(/普攻\/重击/).tap();near(a.v.state.severStacks,0);
  let b=build(136,{'命座1':1,'稳态·信标':2,[spent]:5});
  for(const [loc,rx] of [['zh',/末次引爆/],['en',/Final blast/],['ja',/最終爆破/]])
    assert.match(controls(b,'character',loc).get(rx).label,/165\.6%EM ×5/);
  b=controls(b,'constellation').get(/^命座1/).tap();near(b.v.state.beaconsSpent,4);
  b=controls(b,'character').get(/末次引爆/).tap();near(b.v.state.beaconsSpent,0);near(b.v.em,60);
  switchTo(b,114,'cryo');near(switchTo(b,136,'electro').state.beaconsSpent,2);
  console.log('27 Skirk 750/1500/2250, main and inclusive totals, 180 x3. Mitya one 662.4/828 hit vs two 144 hits, flat grants and saves OK');
}

{
  // Check the actual healing bar value, including the native outgoing/incoming fields.
  function healing(x,locale='zh'){
    const bars=[];
    const A={cj:()=>locale,a:v=>v,b:v=>v,j:()=>{},a2:()=>{},e:()=>{},f:class{j(){}},
      m7:(_,text,color,value)=>{assert.equal(color,'heal');bars.push({text,value})}};
    U.rows([],2,{wi:()=>{}},{},A,{c:'main',cq:'heal'},{},x.$);
    return bars;
  }
  const window='命座1·本次月绽放治疗',snack='点心·本人拾取';
  for(const [df,eN] of [[0,0],[20,0],[0,15],[20,15]]){
    const panel={ap:1000,df,eN,bK:100,bs:300};
    const scale=1+(df+eN)/100;
    for(const c1 of [0,1])for(const trigger of [1,0]){
      const x=build(119,{'命座1':c1,[window]:trigger,'命座2':1,'命座6':1}, {},panel);
      const bars=healing(x);
      assert.equal(bars.length,c1*trigger,'28 C1 window');
      assert.equal([0,1,2].flatMap(slot=>x.hits(slot)).filter(h=>h.utility==='heal').length,c1*trigger);
      if(c1&&trigger){
        near(bars[0].value,5000*scale);
        assert.match(bars[0].text,/前台治疗.*500%EM/);
      }
      const save=U.serialize();U.restore(save);assert.deepEqual(healing(x.recalc()),bars);
    }
    for(const self of [0,1]){
      const x=build(109,{[snack]:self,'命座4':1},{},panel,{},4);
      const bars=healing(x);
      assert.equal(bars.length,1);
      near(bars[0].value,(2350.08+692.10645)*scale*(1+self));
      assert.match(bars[0].text,self?/本人治疗 \+100%/:/其他角色治疗/);
      const saved=U.serialize();U.restore(saved);
      assert.deepEqual(healing(x.recalc()),bars);
    }
  }
  let a=build(119,{'命座1':1},{},{ap:1000});
  near(healing(a)[0].value,5000);
  for(const loc of ['zh','en','ja']){
    const opts=controls(a,'constellation',loc);
    assert.match(opts.get(/1\.9/).label,/20/);
    assert.ok(opts.get(/500%/).selected);
    assert.match(healing(a,loc)[0].text,/5000/);
  }
  a=controls(a,'constellation').get(/1\.9/).tap();assert.equal(healing(a).length,0);
  a=controls(a,'constellation').get(/1\.9/).tap();near(healing(a)[0].value,5000);
  switchTo(a,109,'anemo');assert.ok(!switchTo(a,119,'dendro').state.bloomHeal);
  let m=build(109,{},{},{ap:1000}),base=healing(m)[0].value;
  near(base,3042.18645);
  const original=m.hits(2).filter(r=>!r.utility);
  for(const loc of ['zh','en','ja'])assert.ok(controls(m,'character',loc).get(/100%/).label);
  m=controls(m,'character').get(/^本人$/).tap();near(healing(m)[0].value,2*base);
  assert.deepEqual(m.hits(2).filter(r=>!r.utility),original);
  m=controls(m,'character').get(/^其他角色$/).tap();near(healing(m)[0].value,base);
  console.log('28 Lauma E/Q 20s and 1.9s gate, 5000 plus both bonuses. Mizuki snack other/self, one bar, no extra C4 heal OK');
}

{
  const field='极星辉域内',layers='极星辉域层数',dual={...radiation,...swirlLight};
  const lumine='10000007-2',aether='10000005-2';
  const both=build(lumine,{}, {},{},dual);
  assert.equal(both.hits(2).filter(r=>r.reaction==='starSwirl').length,0,'29 one effective Radiance');
  // Old saves have a single combined switch. Ineligible characters keep only the enemy effect.
  for(const id of [37,107,112,114,116,120,129,111]){
    const clean=build(id);
    for(const inside of [0,1])for(const n of [0,1,12]){
      const x=build(id,{}, {},{},{...dual,[field]:inside,[layers]:n});
      assert.ok(!x.v.state.polarActive&&!x.v.state.radianceSwirl);
      near(x.v.physicalShred||0,inside*40);
      for(const k of ['cryo','electro'])near(x.v[k]||0,clean.v[k]||0);
    }
  }
  const partyField={'party:polestar':{'启用':1,[layers]:12}};
  for(const id of [37,106,109,133,143]){
    const x=build(id,{},partyField);
    near(x.v.physicalShred,40);assert.ok(!x.v.state.polarActive);
    const clean=build(id);
    for(const k of ['cryo','electro'])near(x.v[k]||0,clean.v[k]||0);
  }
  for(const id of [133,136,147,149,150,aether,lumine]){
    const clean=build(id);
    for(const inside of [0,1])for(const lit of [0,1])for(let n=0;n<=12;n++){
      const x=build(id,{},partyField,{},{'触发辉映·星超导':lit,[field]:inside,[layers]:n});
      assert.equal(x.v.state.polarActive,!!lit);
      near(x.v.physicalShred||0,inside*40,'29 field');
      const gain=lit?(n?28+n:20):0;
      for(const k of ['cryo','electro'])near((x.v[k]||0)-(clean.v[k]||0),gain,'29 '+id+' '+k);
      const directHit=direct('starSuper','cryo');
      near(x.damage(directHit)[0]/clean.damage(directHit)[0],lit&&n?1.4+.05*n:1);
    }
  }
  for(const id of [aether,lumine,133,149,150]){
    const options={'寒辉':8,'凝冰之刃':3,'命座1':1,'命座4':1,'命座6':1};
    const make=rx=>build(id,options,{},{bo:2500,ap:300,bK:50,bs:100},rx);
    const expected=make(radiation), x=make(dual);
    for(const lang of ['CN','EN','JP'])for(const slot of [0,1,2]){
      const hits=x.hits(slot,lang);
      assert.deepEqual(hits,expected.hits(slot,lang));
      assert.ok(!hits.some(r=>r.reaction==='starSwirl'||r.parts?.some(p=>p.row.reaction==='starSwirl')));
    }
    assert.ok(C.contributions(x.v,1446.8535).some(r=>r.indirect===.75&&r.el==='anemo'));
    if(typeof id==='string'){
      const rows=x.hits(2);
      assert.equal(rows.length,2);assert.equal(rows[0].reaction,'starSuper');
      assert.equal(rows[1].parts.length,1);assert.equal(rows[1].parts[0].mult,5);
      const shown=display(x,2).totals;
      assert.equal(shown.length,2);
      shown[0].values.forEach((v,i)=>near(shown[1].values[i],5*v));
    }
    const save=U.serialize();U.restore(save);assert.deepEqual(x.recalc().hits(2),expected.hits(2));
  }
  let x=build(lumine,{}, {},{},dual);
  const tap=rx=>{x=controls(x,'reaction').get(rx).tap()};
  for(const loc of ['zh','en','ja'])assert.ok(controls(x,'reaction',loc).buttons.some(b=>/优先|priority|優先/.test(b.label)));
  tap(/^触发辉映·星超导/);assert.equal(x.hits(2)[0].reaction,'starSwirl');near(x.v.physicalShred,40);
  tap(/^敌人在/);near(x.v.physicalShred||0,0);assert.ok(x.v.state.radianceSwirl);
  tap(/^触发辉映·星超导/);assert.equal(x.hits(2)[0].reaction,'starSuper');near(x.v.physicalShred||0,0);
  const saved=U.serialize();U.restore(saved);x=x.recalc();
  assert.equal(x.v.state.enemyInField,false);assert.equal(x.v.state.radianceSwirl,false);
  tap(/^触发辉映·星扩散/);tap(/^触发辉映·星超导/);assert.ok(!x.hits(2)[0].reaction);
  tap(/^敌人在/);near(x.v.physicalShred,40);assert.ok(!x.v.state.polarActive);
  near(switchTo(x,133,'cryo').physicalShred||0,0);
  U.restore(saved);assert.equal(switchTo(x,lumine,'cryo').state.polarActive,true);
  const noField=build(136,{'命座2':1},{},{},{...radiation,[field]:0});
  near(noField.v.cryoShred||0,0);
  near(build(136,{'命座2':1},{},{},{[field]:1}).v.cryoShred,20);
  // Simulate a legacy amplifier in the model and unequal native percentages.
  // The fold's parent is unamplified and its child applies exactly one Melt.
  for(const [locale,pattern] of [['zh',/仅当前角色为伤害源或两者系数相同时可等价拆分/],
    ['en',/both Melt multipliers match/],['ja',/両者の溶解倍率/]]){
    const v=build(lumine,{},{},{a7:135,bG:120,bK:50,bs:100},dual);
    const expected=C.contributions(v.v,1446.8535).map(r=>v.damage(r));
    v.v.state.amplify=2;
    const notes=[],parents=[],children=[];
    const A={cj:()=>locale,a:v=>v,b:v=>v,a2:text=>notes.push(text),e:()=>{},aO:()=>{},z:class{}};
    const B={c:1,n:2,cb:{h:()=>({b:{h:()=>0}})}};
    U.reactions([],{hk:(tag,name,a,b,c,...values)=>(tag===1?parents:children).push(values)}, {},A,B,v.$,{});
    assert.deepEqual(parents,expected);
    assert.equal(children.length,2);
    children.forEach((values,j)=>values.forEach((n,i)=>near(n,parents[j+1][i]*1.5*1.2)));
    assert.equal(notes.filter(t=>pattern.test(t)).length,2);
    for(const [i,r] of parts.slice(2).entries())near(v.damage(r)[0],expected[i][0]*(i?1.8:1));
    near(C.amplify('hydro',{state:{amplify:1}},v.$),2.7);
    near(C.amplify('cryo',v.v,v.$),1.8);
  }
  console.log('29 Field vs personal Radiance, 0-12 stacks, dual priority and totals, separate Swirl contributions, single Melt and reload OK');
}

{
  // Exercise the compiled eight-way RES block itself, with distinct inputs
  // to detect swapped element keys as well as a shifted threshold.
  const start='GIUpdate.bonuses($,extra)\n',end='$.bjV=$.bjW=$.bjX=0';
  assert.equal(mainSource.split(start).length,2);
  const from=mainSource.indexOf(start)+start.length,to=mainSource.indexOf(end,from);
  assert.ok(to>from&&to-from<2000);
  const calc=new vm.Script(mainSource.slice(from,to));
  const outputs={c8:'dU',bt:'zW',bh:'Tb',cs:'vv',bD:'FR',ct:'ai4',cg:'FQ',ch:'ai5'};
  const keys=Object.keys(outputs),B=Object.fromEntries(keys.map(k=>[k,k]));
  const points=[[-20,1.10],[0,1],[74.9,.251],[74.9999,.250001],[75,.25],
    [75.5,1/4.02],[76,1/4.04],[100,.2],[799.9,1/32.996],[800,0],[1000,0]];
  for(let shift=0;shift<points.length;shift++){
    const $={},input={};
    keys.forEach((key,j)=>input[key]=points[(j+shift)%points.length]);
    calc.runInNewContext({B,$,h2:{aj:key=>input[key][0]}});
    assert.deepEqual(Object.keys($).sort(),Object.values(outputs).sort());
    for(const [key,out] of Object.entries(outputs)){
      const [pct,expected]=input[key];
      near($[out],expected,'30 '+out+' at '+pct+'%');
      if(pct>=800)assert.equal($[out],0,'immunity');
    }
  }
  // The native RES -10 preview uses a separate helper on both sides of its ratio.
  const helper=mainSource.match(/bI\(a\)\{if\(a<0\)return 1-a\/2\/100\n[^}]+\}/g);
  assert.equal(helper?.length,1);
  const preview=vm.runInNewContext('({'+helper[0]+'}).bI');
  for(const [pct,expected] of points)near(preview(pct),expected,'30 preview '+pct);
  near(preview(65.5)/preview(75.5)-1,.3869,'30 RES -10');
  near(preview(75.5)/preview(85.5)-1,4.42/4.02-1,'30 RES -10 to high branch');
  console.log('30 Native Physical and seven elements, negative, 0, 74.9/75/75.5/76%, high RES, immunity and RES -10 preview OK');
}
