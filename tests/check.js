// Run with Node 18+; assets and all calculations are local.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
process.chdir(path.join(__dirname, '..'));
for(const name of ['values','equipment','party','lang','combat','bridge']){
  const file='update/'+name+'.js';
  vm.runInThisContext(fs.readFileSync(file,'utf8'),{filename:file});
}

const read=file=>JSON.parse(fs.readFileSync('assets/assets/'+file+'.json','utf8'));
const approx=(x,y,eps=1e-6)=>assert.ok(Math.abs(x-y)<=eps,x+' ≠ '+y);
const finite=(n,source)=>assert.ok(Number.isFinite(n),source+' = '+n);
const chars={}, items={}, sets={};
for(const [kind,data,out,count] of [
  ['character',GIValues.energy,chars,34],
  ['weapon',GIValues.weapons,items,73],
  ['artifact',GIValues.sets,sets,14]
]){
  const list=read(kind+'list').data;
  const index=Object.fromEntries(list.map(r=>[r.id,r]));
  assert.equal(Object.keys(index).length,list.length,'duplicate '+kind);
  assert.equal(Object.keys(data).length,count);
  for(const id in data){
    const row=index[id], entry=out[id]=read(kind+'/'+id);
    assert.equal(entry.id,id);
    if(kind!=='artifact')assert.equal(row.supported,true,id);
    for(const k of ['CNname','JAname','ENname','imageurl']){
      assert.ok(row[k],id+' '+k);
      assert.equal(row[k],entry[k],id+' '+k);
    }
    const pictures=[entry.imageurl];
    if(kind==='character'){
      pictures.push(entry.imagelargeurl,...entry.talentdata.map(t=>t.imageurl));
      assert.equal(GIUpdate.defaultWeapon(id).length,5);
      assert.deepEqual(entry.leveldata.map(r=>r.level),
        '1 10 20 20+ 30 40 40+ 50 50+ 60 60+ 70 70+ 80 80+ 90 95 100'.split(' '));
      for(const t of entry.talentdata.slice(0,3)){
        assert.equal(t.levelmultiplier.length,15,id);
        for(const [j,r] of t.levelmultiplier.entries()){
          assert.equal(j+1,r.level);
          assert.ok(r.params.length&&r.params.every(Number.isFinite),id);
          for(const lang of ['CN','EN','JP']){
            const lines=r['Description'+lang];
            assert.ok(lines.length,id);
            for(const line of lines)for(const match of line.matchAll(/\{param(\d+):/g))
              finite(r.params[match[1]-1],id+' '+line);
          }
        }
      }
    }else if(kind==='weapon'){
      assert.deepEqual(entry.leveldata.map(r=>r.level),
        '1 5 10 15 20 25 30 35 40 45 50 55 60 65 70 75 80 85 90'.split(' '));
      assert.ok([1,5].includes(data[id].length));
      for(const lang of ['chs','en','jp'])assert.ok(entry.refinement[lang].upgrade[0],id);
    }else{
      assert.deepEqual(entry.skill,data[id]);
      assert.equal(Object.keys(entry.suit).length,5);
      pictures.push(...Object.values(entry.suit).map(p=>p.imageurl));
    }
    for(const key of pictures)assert.ok(fs.statSync('assets/'+key).size>0,key);
    for(const r of entry.leveldata||[])for(const key in r)if(key!=='level')finite(r[key],id+' '+key);
  }
}
for(const [id,ch] of Object.entries(chars))
  assert.equal(read('weapon/'+GIUpdate.defaultWeapon(id)).type,ch.weapon,id);
assert.equal(read('characterlist').data.filter(r=>r.supported).length,70);
assert.ok(chars[10000095]&&!chars[10000097]&&!chars[10000098]&&!chars[10000117]&&!chars[10000118]);
assert.ok(items[15426]&&items[15513]&&!items[15427]&&!items[11515]);
assert.ok(sets[15037]&&!sets[15036]);
const baseline=chars[10000106].leveldata.at(-3);
approx(baseline.base_hp,12552.058567);
approx(baseline.base_attack,358.76757);
approx(baseline.base_defense,791.6110011);
approx(baseline.critical_hurt,.884);
approx(items[12514].leveldata.at(-1).base_attack,740.5801544);
approx(items[12514].leveldata.at(-1).critical,.110256);

function choose(mode){
  return (label,max,init=0,min=0)=>{
    assert.notEqual(label,'命座等级加成','Unexpected constellation level toggle');
    if(!label.startsWith('@'))assert.equal(GIText[label]?.length,2,'Missing translation for '+label);
    assert.ok(init>=min&&init<=max&&max>=min,label);
    if(typeof mode==='object')return mode[label]??init;
    return ({off:min,max,one:1})[mode]??init;
  };
}
function addInto(v){
  return (keys,n)=>{
    finite(n,keys);
    for(const k of keys.split(' '))v[k]=(v[k]||0)+n;
  };
}
function character(id,mode,cons=0,talent=10,level=90){
  const ch=chars[id];
  const state={id:String(id),level,levels:[talent,talent,talent],cons,
    atk:2011,hp:41766,em:711,def:2011,er:171};
  const v={state};
  GICombat.configure(ch,state,choose(mode),addInto(v));
  return v;
}
function weapon(id,rank=1,mode='max'){
  const v={};
  GIEquipment.weapon(String(id),rank,{id:'10000005-2',energy:40},choose(mode),addInto(v));
  return v;
}
function artifact(id,mode='max',four=true){
  const v={};
  GIEquipment.artifact(String(id),four,choose(mode),addInto(v),{element:'geo'});
  return v;
}
function party(id,mode,element='pyro'){
  const v={};
  GIParty.apply(id,{element},choose(mode),addInto(v));
  return v;
}

const mock={bo:2011,as:41766,cu:2011,ap:711,bK:57,bs:197,FR:.9,FQ:.9,ai4:.9,ai5:.9,vv:.9};
const partySources=GIParty.groups.flatMap(([,codes])=>codes.map(code=>{
  assert.ok(GIParty.specs[code]?.controls.length,'missing party controls '+code);
  return 'party:'+GIParty.toId(code);
}));
assert.equal(new Set(partySources).size,partySources.length,'duplicate party sources');
assert.equal(partySources.length,59);
assert.deepEqual(Object.keys(GIParty.specs).sort(),GIParty.groups.flatMap(([,codes])=>codes.map(String)).sort());
let checks=0;
for(const mode of ['off','default','max','one']){
  for(const id in chars)for(let talent=1;talent<=15;talent++)for(let c=0;c<=6;c++){
    const v=character(id,mode,c,talent,talent===1?1:90);
    for(let slot=0;slot<=2;slot++){
      const lang=['CN','EN','JP'][talent%3];
      const rows=GICombat.attacks(chars[id],slot,v,lang);
      const tag=[id,talent,c,slot,mode].join(' ');
      if(!rows.length)assert.ok(id==='10000106'&&slot===2&&v.state.spirit===0||slot===0&&GICombat.hideNA(id),tag);
      for(const r of rows){
        if(r.parts){
          assert.ok(r.parts.length>0&&r.name&&!/undefined|\{param/.test(r.name),tag);
          for(const p of r.parts){
            assert.ok(p.row&&p.row.terms.length,tag+' part '+r.name);
            finite(p.mult,tag+' mult '+r.name);
            for(const [key,n] of [...p.row.terms,...(p.row.extra||[])]){
              assert.ok(['allatk','allHP','allEM','alldef','fix'].includes(key),tag+' '+key);
              finite(n,tag+' '+r.name);
            }
          }
          checks++;
          continue;
        }
        assert.ok(r.terms.length&&r.name&&!/undefined|\{param/.test(r.name),tag);
        for(const [key,n] of [...r.terms,...(r.extra||[])]){
          assert.ok(['allatk','allHP','allEM','alldef','fix'].includes(key),tag+' '+key);
          finite(n,tag+' '+r.name);
        }
        for(const k of ['bonus','factor','cap','floor','cr','cd','count','ignore'])
          if(k in r)finite(r[k],tag+' '+k);
        finite(GICombat.base(r.terms,mock),tag);
        if(r.reaction)for(const value of GICombat.reaction(r,v,mock))finite(value,tag+' '+r.name);
        checks++;
      }
    }
  }
  for(const id in items)for(let rank=1;rank<=5;rank++)weapon(id,rank,mode);
  for(const id in sets)for(const four of [false,true])artifact(id,mode,four);
  for(const element of ['geo','cryo','electro','pyro','hydro','anemo','dendro']){
    const sources=[];
    GIParty.configure({y:'10000037',ay:'15502',cx:'a',cy:'b'},{element},(source,apply)=>{
      sources.push(source);
      apply(choose(mode),addInto({}));
    });
    assert.deepEqual(sources,partySources);
  }
}

assert.deepEqual(weapon(12514),{atk:49,cd:35});
assert.deepEqual(weapon(12514,5),{atk:98,cd:70});
assert.deepEqual(weapon(12514,1,{'焚光':1}),{atk:28,cd:20});
assert.deepEqual(weapon(15513),{hp:40,burstCR:28});
assert.deepEqual(weapon(15426),{em:80});
assert.deepEqual(artifact(15038),{damage:15,cr:40});
assert.deepEqual(artifact(15038,'max',false),{damage:15});
assert.deepEqual(artifact(15039),{plunge:100});
assert.deepEqual(artifact(15041),{em:80,cr:30,lunar:20});
assert.deepEqual(artifact(15037,{'触发对应元素反应':1}),{geo:12});
assert.deepEqual(artifact(15037,{'夜魂加持状态':1}),{});
assert.deepEqual(artifact(15037,{'触发对应元素反应':1,'夜魂加持状态':1,'相关元素':5}),{geo:40});
assert.deepEqual(artifact(15037,{'触发对应元素反应':1,'夜魂加持状态':1,'相关元素':1}),{geo:40,pyro:40});
assert.equal(party(110,{'爆发':1,'队友攻击力':6000}).flatAtk,GIValues.party[10000110].q4[9]);
assert.equal(party(110,{'爆发':1,'夜魂值（42起高档）':0}).flatAtk,0);
assert.deepEqual(party(95,{'2命':1}),{hydroShred:35});
assert.deepEqual(party(95,{'天赋':1,'1命':1}),{});
{
  const rest={'天赋':1,'后台':1,'队友生命上限 / 100':650,'静养计数':1};
  assert.deepEqual(party(95,rest),{skillFlat:2800});
  assert.deepEqual(party(95,{...rest,'1命':1}),{skillFlat:3500});
  assert.deepEqual(party(95,{...rest,'后台':0}),{});
  assert.deepEqual(party(95,{...rest,'静养计数':0}),{});
  const m={y:'10000133',z:90,ax:0,Q:10,as:10,at:10,ay:'',cx:'',cy:'',fx:{p:()=>{}},aj:()=>10};
  const b={bj:{h:()=>({h:(_,k)=>k==='element'?'cryo':60})}};
  for(const id of ['10000133','10000095']){
    m.y=id;
    GIUpdate.restore(JSON.stringify({'party:10000095':rest}));
    GIUpdate.prepare(m,b);
    for(const type of ['skill','normal','charged','plunge','burst','other'])
      assert.equal(GIUpdate.flat('cryo',type,{bo:2000}),id!=='10000095'&&type==='skill'?2800:0);
  }
  GIUpdate.restore(null);
}
assert.equal(party(103,{'2命':1}).atk,45);
assert.equal(party(11516,{'启用':1,'队友防御力':4000}).elemental,25.6);
assert.equal(party(11518,{'模式':2}).atk,28);
assert.equal(party(12517,{'模式':2}).starSuper,40);
assert.equal(party(13515,{'启用':1}).lunarCharged,40);
assert.equal(party(14524,{'模式':2,'层数':3,'队友生命上限 / 100':700}).atk,42);
assert.deepEqual(party(15516,{'启用':1}),{geo:20,crystallize:20});
assert.equal(party(113,{'天赋':1,'全队夜魂值':150}).starSwirl,36);
assert.equal(party(113,{'天赋':1,'全队夜魂值':100,'2命':1}).swirl,300);
assert.equal(party(113,{'天赋':1,'全队夜魂值':100,'2命':1}).lunarCharged,40);
assert.equal(party(113,{'天赋':1,'全队夜魂值':100,'2命':1}).starSwirl,48);
const song={'领唱或重唱':1,'1命':1,'2命':1,'6命':1};
const duet=party(140,{...song,'队友生命上限 / 100':500});
approx(duet.hydroFlat,1400);approx(duet.cryoFlat,1400);
assert.equal(duet.flatAtk,400);
assert.equal(duet.cryoCD,50);
assert.equal(duet.starSwirlElevation,25);
assert.equal(party(140,{...song,'队友生命上限 / 100':300}).hydroFlat,0);
assert.equal(party(140,{...song,'队友生命上限 / 100':900}).hydroFlat,3500);
const vortex=party(140,{...song,'流荡风旋':1,'队友生命上限 / 100':700});
assert.equal(vortex.starSwirlFlat,6500);
assert.equal(vortex.starSwirlCD,60);
assert.ok(!vortex.hydroFlat&&!vortex.hydroCD);
assert.equal(party(130,{'1命':1,'6命':1,'层数':2,'队友防御力':2000}).crystallizeFlat,2250);
const attacks=(id,slot,mode,c=0)=>GICombat.attacks(chars[id],slot,character(id,mode,c),'CN');
assert.equal(attacks(10000140,1,{'命座4·生命低于40%':1},4).find(r=>r.utility==='heal').factor,1.5);
const ratio=row=>GICombat.base(row.terms,{bo:1,as:1,ap:1,cu:1});
approx(ratio(attacks(10000106,2,'default')[0]),13.7664);
approx(ratio(attacks(10000106,2,{'战意（100起可施放）':100})[0]),10.8864);
assert.equal(attacks(10000106,2,'off').length,0);
assert.equal(character(10000106,{'命座2·夜魂形态':2},2).baseAtk,200);
approx(ratio(attacks(10000102,1,'default')[0]),.7812);
approx(ratio(attacks(10000102,1,'off')[0]),.15624);
assert.equal(attacks(10000102,1,'default')[0].type,'normal');
const flins=character(10000120,'default');
const hit=GICombat.attacks(chars[10000120],2,flins,'CN')[1];
assert.equal(hit.reaction,'lunarCharged');
const normal=.29232*2011*3*1.14*(1+6*711/2711)*.9;
const dmg=GICombat.reaction(hit,flins,mock);
approx(dmg[0],normal);
approx(dmg[1],normal*(1+.57*1.97));
approx(dmg[2],normal*2.97);
assert.equal(attacks(10000126,2,'default')[1].reaction,'crystallize');
assert.equal(attacks(10000126,2,'default')[1].terms[0][0],'alldef');
// Check additions *after* multipliers with nonzero EM and elemental resistance.
function delta(id,c,option,other,token){
  const damage=enabled=>{
    const v=character(id,{...other,[option]:enabled},c);
    const row=GICombat.attacks(chars[id],1,v,'CN').find(r=>r.name.includes(token));
    return GICombat.reaction(row,v,mock)[0];
  };
  return damage(1)-damage(0);
}
approx(delta(10000126,0,'太阴降',{},'灵驹飞踏第二段'),.6*mock.cu*.9);
approx(delta(10000126,2,'太阴降',{'命座2':2},'灵驹飞踏第二段'),5.5*mock.cu*.9);
for(const [tok,hpMult] of [['月感电',.125],['月绽放',.025]]){
  const v0=character(10000125,{'命座1':1,'命座2':1,'命座4':0},4);
  const v1=character(10000125,{'命座1':1,'命座2':1,'命座4':1},4);
  const r0=GICombat.attacks(chars[10000125],1,v0,'CN').find(r=>r.name.includes(tok));
  const r1=GICombat.attacks(chars[10000125],1,v1,'CN').find(r=>r.name.includes(tok));
  const d0=GICombat.reaction(r0,v0,mock)[0], d1=GICombat.reaction(r1,v1,mock)[0];
  approx(d1-d0*(1.1/1.085),hpMult*mock.as*1.1*.9);
}
approx(delta(10000130,1,'命座1·历览编录',{},'加力重锤'),.75*mock.cu*.9);
approx(delta(10000130,1,'命座1·历览编录',{},'百万吨重锤'),1.5*mock.cu*.9);
const hammer=attacks(10000130,1,'max',6).find(r=>r.hammer);
assert.equal(hammer.cd,150);
assert.equal(GIParty.catalogBonus(2000,6,10,true),22500);
assert.equal(GIParty.catalogBonus(2000,6,18,true),22500);
approx(GIUpdate.reactionBase(95)*2,1561.468);
approx(GIUpdate.reactionBase(100)*2,1674.8092);
const water={state:{element:'hydro'}};
const contrib=GICombat.contributions(water,GIUpdate.reactionBase(90)*2);
assert.deepEqual(contrib.map(r=>r.reaction),['lunarCharged','crystallize']);
for(const [i,scale] of [3,1.6].entries())
  approx(GICombat.reaction(contrib[i],water,mock)[0],1446.8535*scale*(1+6*711/2711)*.9);
assert.equal(GICombat.amplify('hydro',{state:{amplify:1}},{bG:125}),2.5);
assert.equal(GICombat.amplify('cryo',{state:{amplify:2}},{a7:125}),1.875);

// Verify native Flutter UI rendering across weapon, artifact, character, and party panels.
{
  const flatten=node=>{
    if(!node||typeof node!=='object')return [];
    const list=[node];
    for(const k of ['child','children','label'])if(node[k]){
      if(Array.isArray(node[k]))for(const c of node[k])list.push(...flatten(c));
      else list.push(...flatten(node[k]));
    }
    return list;
  };
  const chipText=c=>flatten(c.label).find(n=>n.kind==='label').x;
  const A={
    a:x=>x,at:()=>null,cj:()=>'zh-CN',b:k=>({
      '2 set':'2件套','4 set':'4件套','Melt':'融化','Vaporize':'蒸发','Character Buffs':'角色增益','Weapon Buffs':'武器增益',
      'Pyro Damage':'火元素伤害','Hydro Damage':'水元素伤害','Electro Damage':'雷元素伤害','Cryo Damage':'冰元素伤害',
      'Geo Damage':'岩元素伤害','Anemo Damage':'风元素伤害','Dendro Damage':'草元素伤害',
      'Normal Attack Damage':'普通攻击伤害','per loop':'每循环'
    })[k]||k,
    a2:(x,style)=>({kind:'text',x,style}),d:x=>({kind:'label',x}),
    j:(...args)=>({kind:'style',size:args[11]}),
    C:(child,tip)=>({kind:'tip',child,tip}),
    D:(bg,label,cb,selected,selColor)=>({kind:'chip',bg,label,cb,selected,selColor}),
    a5:(label,cb,selected,selColor)=>({kind:'choice',label,cb,selected,selColor}),
    G:(align,children,runAlign)=>({kind:'wrap',align,children,runAlign}),
    u:(children,cross,main)=>({kind:'col',children,cross,main}),
    r:(children,cross,main)=>({kind:'row',children,cross,main}),
    bp:(child,fit)=>({kind:'fit',child,fit}),
    e:(child,h,w)=>({kind:'box',child,h,w}),
    q:(align,child,clip,c1,c2,c3,c4,c5,c6,c7,c8,c9,c10,w)=>({kind:'container',align,child,w}),
    aO:(children,pad,expanded,tPad,title)=>({kind:'expand',children,expanded,title}),
    cD:()=>1000,
    m7:(color,text,barColor,val)=>({kind:'barRow',color,text,barColor,val}),
    z:class{constructor(a,b,c,d){this.a=a;this.b=b;this.c=c;this.d=d}},
    f:class{j(n,k){this.n=n;this.k=k}},
    dk:(active,div,inactive,label,max,min,cb,val)=>({kind:'slider',active,div,inactive,label,max,min,cb,val}),
    h1:(a,b,c,items,cb,val)=>({kind:'dropdown',items,cb,val}),
    aj:(child,value)=>({kind:'dropItem',child,value}),
    w:()=>({ax:{f:null}}),amY:class{},asi:class{},aNS:class{}
  };
  const B={
    bj:{h:(_,id)=>({h:(_,k)=>k==='element'?({
      '10000133':'cryo','10000149':'cryo','10000106':'pyro','10000136':'electro','10000143':'anemo','10000037':'cryo','10000125':'hydro','10000107':'cryo','10000147':'electro','10000095':'hydro','10000102':'hydro','10000099':'dendro'
    }[id]||'cryo'):60})},
    cb:{h:()=>({b:{h:(_,shade)=>'c'+shade}})},c:'black',l:'start',m:'start',T:'colStart',e:'center',h:'rowStart',y:'rowCenter',d:'max',eq:'min',D:'scaleDown',q:'alignCenter',k:'clipNone',
    a1:'purple',x:'blue',mL:'lightBlue',bb:'cryoLight',z:'cryoSel',bs:'pyroLight',n:'pyroSel',
    bC:'electroLight',G:'electroSel',fr:'geoLight',ae:'geoSel',af:'amber',im:'orangeLight',lc:'orangeSel',
    fk:'anemoLight',at:'anemoSel',jG:'dendroLight',dd:'dendroSel',S:'green',
    h5:'greyLight',ai:'greySel',fn:'blueGreyLight',dG:'blueGreySel',c6:'blueMid',
    cq:'healGreen',bN:'shieldAmber'
  };
  const $={mm:()=>model,bG:100,a7:100,df:0,baI:1,baF:1,baH:1,baG:1};
  const model={y:'10000133',z:90,ax:6,Q:10,as:10,at:10,ay:'12516',CW:1,cx:'15039',cy:'15039',fx:{p:()=>{}},aj:()=>10,q:()=>{}};
  const t={p:null,h:null,S:null,sd:null};

  // Load real weapon/artifact/character records into GIUpdate for UI tests.
  GIUpdate.weapon(fs.readFileSync('assets/assets/weapon/12516.json','utf8'));
  GIUpdate.weapon(fs.readFileSync('assets/assets/weapon/15513.json','utf8'));
  const mockSetsB={cm:{b:{},c:[],$ti:null},a6Q:{b:{},c:[],$ti:null},wT:[{b:'blizzard'},{b:'reverie'}]};
  GIUpdate.sets(fs.readFileSync('assets/assets/artifactlist.json','utf8'),{a:x=>x,at:()=>null,A:class{},aE:class{},d6:class{constructor(c,a,b){this.c=c;this.a=a;this.b=b}}},mockSetsB,t);
  assert.deepEqual(mockSetsB.wT.map(x=>x.b),[
    'blizzard','reverie','15037','15038','15039','15040','15041','15042',
    '15043','15044','15045','15046','15047','15048','15049','15050'
  ],'added artifact sets appended in release order after reverie');
  for(const cid of ['10000133','10000149','10000106','10000136','10000143','10000125','10000107','10000147','10000095','10000102','10000099','10000114']){
    GIUpdate.character(fs.readFileSync('assets/assets/character/'+cid+'.json','utf8'),
      {a:x=>x,at:()=>null,A:class{},aE:class{}},{bj:{b:{},c:[],$ti:null},aC:[],cb:{h:()=>null}},t);
  }

  // 1) Weapon 12516 (超越之匙): matches native Amos-style display & concise hover tooltips
  GIUpdate.restore(null);
  GIUpdate.prepare(model,B);
  const wOut=[];
  GIUpdate.options(wOut,A,B,t,$,{},'weapon');
  assert.equal(wOut.length,1);
  assert.equal(wOut[0].w,Infinity);
  assert.equal(wOut[0].child.cross,B.T);
  const wNodes=flatten(wOut[0]);
  assert.ok(!wNodes.some(n=>n.kind==='text'&&n.x==='超越之匙'));
  const wChips=wNodes.filter(n=>n.kind==='chip');
  assert.equal(wChips.length,2);
  assert.equal(wChips[0].selected,true);
  assert.equal(wChips[0].selColor,B.a1);
  assert.ok(chipText(wChips[0]).includes('白女皇的升变1')&&chipText(wChips[0]).includes('攻击力 +28%'));
  // Concise tooltips only (never raw full description paragraphs)
  assert.equal(wChips[0].label.tip,chipText(wChips[0]));
  assert.ok(wChips[1].label.tip.length<80);
  assert.ok(!wNodes.some(n=>n.kind==='fit'),'weapon chip labels must not shrink font');
  assert.equal(wChips[1].bg,B.bb);
  assert.equal(wChips[1].selColor,B.c6);
  assert.ok(chipText(wChips[1]).includes('白女皇的升变2')&&chipText(wChips[1]).includes('每层'));
  const wChoices=wNodes.filter(n=>n.kind==='choice');
  assert.deepEqual(wChoices.map(c=>c.label.x),['1','2','3']);
  // Clicking [2] selects 2 stacks (+32%), clicking [2] again toggles back to 0.
  wChoices[1].cb.$1();
  GIUpdate.prepare(model,B);
  const wOut2=[];GIUpdate.options(wOut2,A,B,t,$,{},'weapon');
  const wNodes2=flatten(wOut2[0]);
  assert.ok(chipText(wNodes2.find(n=>n.kind==='chip'&&n.selColor===B.c6)).includes('+32%'));
  assert.equal(wNodes2.filter(n=>n.kind==='choice')[1].selected,true);
  wNodes2.filter(n=>n.kind==='choice')[1].cb.$1();
  GIUpdate.prepare(model,B);
  const wOut0=[];GIUpdate.options(wOut0,A,B,t,$,{},'weapon');
  assert.equal(flatten(wOut0[0]).find(n=>n.kind==='chip'&&n.selColor===B.c6).selected,false);

  // 2) Artifacts 15039, 15040, 15041: 2件套 / 4件套 chips pushed directly into out with concise tooltips
  for(const [setId,expectChoice] of [['15039',['1','2','3','4','5']],['15040',[]],['15041',['初辉','满辉']]]){
    model.cx=model.cy=setId;
    GIUpdate.prepare(model,B);
    const aOut=[];GIUpdate.options(aOut,A,B,t,$,{},'artifact');
    const aNodes=aOut.flatMap(flatten);
    assert.ok(aNodes.some(n=>n.kind==='chip'&&chipText(n).startsWith('2件套: ')),setId+' 2pc');
    assert.ok(aNodes.some(n=>n.kind==='chip'&&chipText(n).includes('4件套: ')),setId+' 4pc');
    for(const ch of aNodes.filter(n=>n.kind==='chip'))assert.equal(ch.label.tip,chipText(ch));
    if(expectChoice.length)assert.deepEqual(aNodes.filter(n=>n.kind==='choice').map(c=>c.label.x),expectChoice,setId);
    assert.ok(!aOut.some(n=>n.kind==='box'&&n.w===Infinity),setId+' no Infinity wrapper in Wrap');
  }

  // 3) Top reaction bar (触发辉映·星超导 / 触发辉映·星扩散) by element (cryo/electro/anemo/diy),
  //    极星辉域层数 slider inside 'reaction' (ABOVE 天赋), and 天赋 vs 命之座 split.
  for(const [cid,expected] of [
    ['10000133',['触发辉映·星超导','触发辉映·星扩散']],
    ['10000037',['触发辉映·星超导','触发辉映·星扩散']],
    ['10000107',['触发辉映·星超导','触发辉映·星扩散']],
    ['10000136',['触发辉映·星超导']],
    ['10000143',['触发辉映·星扩散']],
    ['10000106',[]]
  ]){
    model.y=cid;
    GIUpdate.restore(null);
    GIUpdate.prepare(model,B);
    const rOut=[];GIUpdate.options(rOut,A,B,t,$,{},'reaction');
    assert.deepEqual(rOut.filter(n=>n.kind==='chip').map(chipText),expected,cid+' reactions');
  }

  // Character 10000133: 极星辉域层数 slider lives in 'reaction' (ABOVE 天赋), NOT 'character'.
  model.y='10000133';
  GIUpdate.restore(JSON.stringify({reaction:{'触发辉映·星超导':1}}));
  GIUpdate.prepare(model,B);
  const r133=[];GIUpdate.options(r133,A,B,t,$,{},'reaction');
  assert.ok(r133.flatMap(flatten).some(n=>n.kind==='slider'&&n.max===12),'polestar slider in reaction above Talents');
  const c133=[];GIUpdate.options(c133,A,B,t,$,{},'character');
  assert.equal(c133[0].child.cross,B.e,'character talents column centered');
  const c133Nodes=flatten(c133[0]);
  assert.ok(!c133Nodes.some(n=>n.kind==='slider'&&n.max===12),'polestar slider not duplicated in character');
  assert.ok(!c133Nodes.some(n=>n.kind==='chip'&&chipText(n).includes('反应')));
  assert.ok(!c133Nodes.some(n=>n.kind==='chip'&&chipText(n).includes('命座')),'no constellation chips in talents');
  assert.ok(!c133Nodes.some(n=>n.kind==='chip'&&chipText(n).includes('命座等级加成')),'no constellation level toggle in Sandrone talents');
  assert.ok(c133Nodes.filter(n=>n.kind==='wrap').every(w=>w.align===B.be&&w.runAlign===B.aK),'talent wraps centered');
  assert.ok(c133Nodes.some(n=>n.kind==='container'&&n.align===B.q&&n.w===Infinity),'centered Eula-style slider');
  const con133=[];GIUpdate.options(con133,A,B,t,$,{},'constellation');
  const con133Nodes=con133.flatMap(flatten);
  assert.ok(con133Nodes.some(n=>n.kind==='chip'&&chipText(n).includes('命座1')),'Sandrone C1 chip in constellation');
  assert.ok(con133Nodes.some(n=>n.kind==='chip'&&chipText(n).includes('冷凝射线')),'Sandrone C2 beam choice in constellation');
  assert.ok(con133Nodes.some(n=>n.kind==='chip'&&chipText(n).includes('命座4')),'Sandrone C4 chip in constellation');
  assert.ok(con133Nodes.some(n=>n.kind==='chip'&&chipText(n).includes('命座6')),'Sandrone C6 chip in constellation');
  assert.deepEqual(con133Nodes.filter(n=>n.kind==='choice').map(c=>c.label.x),['0层','1层','2层','3层']);
  assert.ok(!con133Nodes.some(n=>n.kind==='chip'&&chipText(n).includes('命座等级加成')),'no constellation level toggle in Sandrone constellation');
  assert.ok(con133Nodes.filter(n=>n.kind==='chip').every(c=>c.bg===null&&c.selColor===B.x),'Sandrone native Cryo chip style');

  // Ganyu can put the enemy in the field. Neither personal Radiance is available.
  model.y='10000037';
  GIUpdate.restore(JSON.stringify({reaction:{'触发辉映·星超导':1,'触发辉映·星扩散':1}}));
  const ganyu=GIUpdate.prepare(model,B);
  assert.equal(ganyu.physicalShred,40);
  assert.equal(ganyu.state.polarActive,false);assert.equal(ganyu.state.radianceSwirl,false);
  assert.equal(ganyu.cryo||0,0);assert.equal(ganyu.electro||0,0);
  const r037=[];GIUpdate.options(r037,A,B,t,$,{},'reaction');
  const triggers=r037.filter(n=>n.kind==='chip');
  assert.equal(triggers.length,2);
  assert.ok(triggers.every(n=>!n.selected&&n.cb===null),'ineligible triggers disabled');
  const field=r037.flatMap(flatten).find(n=>n.kind==='chip'&&chipText(n).includes('极星辉域'));
  assert.ok(field.selected&&chipText(field).includes('物理抗性 -40%'));
  assert.ok(r037.flatMap(flatten).some(n=>n.kind==='slider'&&n.max===12),'Ganyu polestar slider in reaction above Talents');
  const c037=[];GIUpdate.options(c037,A,B,t,$,{},'character');
  assert.ok(!c037.flatMap(flatten).some(n=>n.kind==='slider'&&n.max===12),'Ganyu polestar slider not duplicated in character');
  field.cb.$1();
  assert.equal(GIUpdate.prepare(model,B).physicalShred||0,0);
  model.y='10000133';
  GIUpdate.restore(JSON.stringify({reaction:{'极星辉域内':1,'极星辉域层数':0}}));
  const fieldOnly=GIUpdate.prepare(model,B);
  assert.equal(fieldOnly.physicalShred,40);assert.equal(fieldOnly.state.polarActive,false);
  GIUpdate.restore(JSON.stringify({reaction:{'极星辉域内':1,'触发辉映·星超导':1,'极星辉域层数':0}}));
  const personal=GIUpdate.prepare(model,B);
  assert.equal(personal.state.polarActive,true);assert.equal(personal.physicalShred,40);
  approx(personal.cryo-fieldOnly.cryo,20);approx(personal.electro-fieldOnly.electro,20);

  model.y='10000149';
  GIUpdate.prepare(model,B);
  const c149=[];GIUpdate.options(c149,A,B,t,$,{},'character');
  assert.equal(c149[0].child.cross,B.e,'Anastasya talents centered');
  assert.ok(!flatten(c149[0]).some(n=>n.kind==='choice'&&n.label.x==='慈爱'),'C2 choice moved to constellation');
  assert.ok(!flatten(c149[0]).some(n=>n.kind==='chip'&&chipText(n).includes('命座等级加成')),'no constellation level toggle in Anastasya talents');
  const con149=[];GIUpdate.options(con149,A,B,t,$,{},'constellation');
  assert.ok(!con149.flatMap(flatten).some(n=>n.kind==='chip'&&chipText(n).includes('命座等级加成')),'no constellation level toggle in Anastasya constellation');
  assert.deepEqual(con149.flatMap(flatten).filter(n=>n.kind==='choice').map(c=>c.label.x),['慈爱','荣耀','慈爱·凯旋','荣耀·裁灭三段']);

  model.y='10000106';
  GIUpdate.prepare(model,B);
  const c106=[];GIUpdate.options(c106,A,B,t,$,{},'character');
  assert.ok(flatten(c106[0]).some(n=>n.kind==='slider'&&n.max===200));

  // 4) Foldable Melt / Vaporize in Damage Panel & Reactions, native title format, A.m7 bars, composite totals
  const mockView={
    wi:(color,title,params,bonus,el,type,mult)=>({kind:'dmgRow',color,title,el,mult}),
    hk:(color,title,c1,c2,c3,nc,exp,cr)=>({kind:'rxRow',color,title,nc,exp,cr})
  };
  for(const [cid,slot,expectKind,expectLabels] of [
    ['10000133',0,'cryo',['融化:(150%)']],
    ['10000125',2,'hydro',['蒸发:(200%)']],
    ['10000106',2,'pyro',['蒸发:(150%)','融化:(200%)']]
  ]){
    model.y=cid;$.l=cid;
    GIUpdate.restore(null);
    GIUpdate.prepare(model,B);
    const dOut=[];GIUpdate.rows(dOut,slot,mockView,{},A,B,t,$);
    const expand=dOut.find(n=>n.kind==='expand');
    assert.ok(expand,cid+' has expandable amplify row');
    const labels=expand.children.filter(c=>c.kind==='dmgRow').map(c=>c.title);
    assert.deepEqual(labels,expectLabels,cid+' amplify labels');
  }
  // Native title formatting: colon before (, no ATK for pure ATK, ×N inside parens, pure Cryo total gets Melt.
  {
    model.y='10000143';$.l='10000143';
    GIUpdate.restore(null);
    GIUpdate.prepare(model,B);
    const d0=[];GIUpdate.rows(d0,0,mockView,{},A,B,t,$);
    const fold143=d0.find(n=>n.kind==='expand');
    assert.ok(fold143&&fold143.title.title==='普通攻击伤害/每循环:'&&!fold143.expanded,'Vesna NA folded');
    const foldedTitles=fold143.children.filter(c=>c.kind==='dmgRow').map(c=>c.title);
    assert.ok(foldedTitles.some(s=>/^一段伤害:\(\d+(?:\.\d{1,2})?%\)$/.test(s)),'pure ATK native format '+foldedTitles);
    // Multi-hit format on Anastasya Slot 1 (二段冰元素伤害 or 五段)
    model.y='10000149';$.l='10000149';
    GIUpdate.prepare(model,B);
    const d1Off=[];GIUpdate.rows(d1Off,1,mockView,{},A,B,t,$);
    const t1Off=d1Off.map(n=>n.kind==='expand'?n.title.title:n.title).filter(Boolean);
    assert.ok(t1Off.some(s=>/×2\)$/.test(s)),'multi-hit native format '+t1Off);
    // Pure Cryo composite total (Skirk 10000114 Slot 2 极恶技·灭全部伤害:) gets foldable Melt
    model.y='10000114';$.l='10000114';
    GIUpdate.prepare(model,B);
    const d114=[];GIUpdate.rows(d114,2,mockView,{},A,B,t,$);
    assert.ok(d114.some(n=>n.kind==='expand'&&n.title.title==='极恶技·灭全部伤害:'&&n.children[0].title==='融化:(150%)'),'pure cryo total gets Melt');
    // Mixed Cryo+Stellar total must NOT get Melt
    model.y='10000149';$.l='10000149';
    GIUpdate.restore(JSON.stringify({reaction:{'触发辉映·星超导':1}}));
    GIUpdate.prepare(model,B);
    const d1=[];GIUpdate.rows(d1,1,mockView,{},A,B,t,$);
    assert.ok(d1.some(n=>n.kind==='rxRow'&&n.title==='二段全部伤害:'),'mixed 2-hit total not wrapped in Melt');
    // Healing / shield bars via A.m7
    model.y='10000147';$.l='10000147';
    GIUpdate.restore(null);
    GIUpdate.prepare(model,B);
    const ds=[];GIUpdate.rows(ds,1,mockView,{},A,B,t,$);
    assert.ok(ds.some(n=>n.kind==='barRow'&&n.barColor===B.bN),'shield bar via A.m7');
    model.y='10000095';$.l='10000095';
    GIUpdate.prepare(model,B);
    const dh=[];GIUpdate.rows(dh,1,mockView,{},A,B,t,$);
    assert.ok(dh.some(n=>n.kind==='barRow'&&n.barColor===B.cq),'heal bar via A.m7');
  }
  // Stellar Swirl Cryo reactions wrapped in foldable Melt
  model.y='10000133';$.l='10000133';
  GIUpdate.prepare(model,B);
  const rxOut=[];GIUpdate.reactions(rxOut,mockView,{},A,B,$,t);
  const rxExpands=rxOut.filter(n=>n.kind==='expand');
  assert.equal(rxExpands.length,2);
  for(const ex of rxExpands){
    assert.ok(ex.title.title.includes('星辉风旋'));
    assert.equal(ex.children[0].title,'融化:(150%)');
  }

  // 5) Party (常用增益): NO regional headers, centered, split by talent/cons,
  //    normal font size (no fit), inline dropdowns, vivid weapon colors, no ~ ranges.
  model.y='10000133';model.ay='';model.cx='';model.cy='';
  GIUpdate.restore(null);
  GIUpdate.prepare(model,B);
  const pOut=[];GIUpdate.options(pOut,A,B,t,$,{},'party');
  const pNodes=pOut.flatMap(flatten);
  const headers=pNodes.filter(n=>n.kind==='text'&&n.style?.kind==='style'&&!n.x.endsWith(':')).map(n=>n.x);
  assert.deepEqual(headers,['角色增益','武器增益']);
  for(const banned of ['纳塔与枫丹','旅行者与其他队友','月曜与魔导','星烁'])
    assert.ok(!headers.includes(banned),'unexpected regional header '+banned);
  assert.ok(pOut.filter(n=>n.kind==='wrap').every(w=>w.align===B.be&&w.runAlign===B.aK),'party wraps centered');
  const pChips=pNodes.filter(n=>n.kind==='chip');
  assert.ok(pChips.length>100,'split into individual talent/cons/weapon chips');
  assert.ok(!pNodes.some(n=>n.kind==='fit'&&n.child?.kind==='label'),'no font shrinking on party chips');
  assert.ok(!pChips.some(c=>c.bg===B.mL),'no pale lightBlue party weapon chips');
  assert.ok(!pChips.some(c=>chipText(c).includes('极星辉域')),'Sandrone already has Polestar in reaction');
  for(const ch of pChips){
    const txt=chipText(ch);
    assert.ok(txt.includes(': '),txt+' must have descriptive effect');
    assert.ok(!txt.includes('~'),txt+' must show concrete value, not range');
    assert.equal(ch.label.tip,txt);
  }
  assert.ok(pNodes.filter(n=>n.kind==='dropdown').length>=20,'inline native dropdowns');
  // 5-star characters must get their true element colors, never gray fallback.
  for(const [name,expectBg] of [['希格雯',B.bb],['希诺宁',B.fr],['玛薇卡',B.bs],['爱可菲',B.bb],['艾梅莉埃',B.jG]]){
    const ch=pChips.find(c=>chipText(c).includes(name));
    assert.ok(ch,name);
    assert.equal(ch.bg,expectBg,name+' color');
  }
  const emilie=pChips.find(c=>chipText(c).includes('艾梅莉埃'));
  assert.ok(chipText(emilie).includes('艾梅莉埃(2命): 草抗性 -30%'),chipText(emilie));
  assert.deepEqual(pChips.filter(c=>chipText(c).includes('希格雯')).map(chipText),[
    '希格雯(后台战技·静养): 后台战技每击消耗1层','希格雯(受益者在后台): 前台不生效',
    '希格雯(1命): 超30000生命每千点加100，上限3500','希格雯(2命): 水抗性 -35%'
  ]);
  assert.ok(!pChips.some(c=>chipText(c).includes('减抗')),'no party chip should use 减抗');
  assert.equal(GICombat.summary({hydroShred:35},'CN'),'水抗性 -35%');
  assert.equal(GICombat.summary({dendroShred:30},'CN'),'草抗性 -30%');
  assert.equal(GICombat.summary({physicalShred:40},'CN'),'物理抗性 -40%');
  assert.equal(GICombat.summary({defShred:20},'CN'),'防御力 -20%');
  // Cryo character (Ganyu) does NOT duplicate 极星辉域 in 常用增益
  model.y='10000037';
  GIUpdate.prepare(model,B);
  const p037=[];GIUpdate.options(p037,A,B,t,$,{},'party');
  assert.ok(!p037.flatMap(flatten).some(n=>n.kind==='chip'&&chipText(n).startsWith('极星辉域: ')),'Ganyu already has Polestar in reaction');
  // Pyro character (Mavuika) DOES get 极星辉域 + layer dropdown in 常用增益
  model.y='10000106';
  GIUpdate.prepare(model,B);
  const p106=[];GIUpdate.options(p106,A,B,t,$,{},'party');
  assert.ok(p106.flatMap(flatten).some(n=>n.kind==='chip'&&chipText(n).startsWith('极星辉域: ')),'Mavuika has Polestar in Usual Buffs');
  // Toggling a scaling buff shows its slider right below.
  const citlali1=p106.flatMap(flatten).find(n=>n.kind==='chip'&&chipText(n).startsWith('茜特菈莉(1命):'));
  citlali1.cb.$1();
  const p106On=[];GIUpdate.prepare(model,B);GIUpdate.options(p106On,A,B,t,$,{},'party');
  assert.ok(p106On.flatMap(flatten).some(n=>n.kind==='slider'&&n.max===2000),'Citlali C1 shows EM slider');
  GIUpdate.restore(null);
  // 6) Sigewinne (10000095) & Silvershower Heartstrings (15513) UI & combat checks
  {
    const saved={y:model.y,l:$.l,ax:model.ax,ay:model.ay,CW:model.CW,cx:model.cx,cy:model.cy,as:$.as,bo:$.bo,cu:$.cu,ap:$.ap,eh:$.eh,eW:$.eW,vq:$.vq,ahR:$.ahR,FG:$.FG,fR:$.fR,cd:$.cd,b8E:$.b8E,b8F:$.b8F,bj3:$.bj3,p9:$.p9,kn:$.kn,b2Z:$.b2Z,rL:$.rL,T2:$.T2,T1:$.T1,b3_:$.b3_};
    model.y='10000095';$.l='10000095';model.ax=0;model.ay='15513';model.CW=1;model.cx='';model.cy='';
    $.as=45000;$.bo=1500;$.cu=800;$.ap=0;$.eh=100;
    $.eW=$.vq=$.ahR=$.FG=$.fR=$.cd=$.b8E=$.b8F=$.bj3=$.p9=$.kn=$.b2Z=$.rL=$.T2=$.T1=$.b3_=0;
    GIUpdate.restore(null);
    let st=GIUpdate.prepare(model,B);
    // Normal Attack panel keeps ONLY 小小关心气泡伤害 (+ foldable 蒸发)
    const naRows=GICombat.attacks(chars[10000095],0,st,'CN');
    assert.equal(naRows.length,1,'Sigewinne slot 0 only Mini-Stration Bubble');
    assert.equal(naRows[0].name,'小小关心气泡伤害');
    assert.equal(naRows[0].el,'hydro');
    assert.equal(naRows[0].type,'charged');
    const naOut=[];GIUpdate.rows(naOut,0,mockView,{},A,B,t,$);
    const naExpands=naOut.filter(n=>n.kind==='expand');
    assert.equal(naExpands.length,1,'Sigewinne NA has 1 foldable amplify row');
    assert.equal(naExpands[0].children[0].title,'蒸发:(200%)');
    assert.ok(!naOut.some(n=>n.kind==='rxRow'&&n.title==='普通攻击全部伤害:'),'no NA combo total');
    // Talents: Raiden-style 细致入微的诊疗 chip + 全队生命之契 slider (0..10000, div 10)
    const chOut=[];GIUpdate.options(chOut,A,B,t,$,{},'character');
    const chNodes=chOut.flatMap(flatten);
    const bolChip=chNodes.find(n=>n.kind==='chip'&&chipText(n).startsWith('细致入微的诊疗:'));
    assert.ok(bolChip&&bolChip.selected&&chipText(bolChip)==='细致入微的诊疗: 治疗加成 +0%',chipText(bolChip||''));
    const bolSlider=chNodes.find(n=>n.kind==='slider'&&n.max===10000&&n.min===0&&n.div===10);
    assert.ok(bolSlider,'Sigewinne party BoL slider 0..10000 div 10');
    bolSlider.cb.$1(5000);
    st=GIUpdate.prepare(model,B);
    assert.equal(st.heal,15,'5000 BoL -> +15% Healing Bonus');
    const chOut2=[];GIUpdate.options(chOut2,A,B,t,$,{},'character');
    assert.ok(chOut2.flatMap(flatten).some(n=>n.kind==='chip'&&chipText(n)==='细致入微的诊疗: 治疗加成 +15%'));
    // Weapon 15513 (白雨心弦): Kagura-style 2 chips + [1][2][3] ChoiceChips
    const wOut0=[];GIUpdate.options(wOut0,A,B,t,$,{},'weapon');
    const wN0=wOut0.flatMap(flatten);
    const wc0=wN0.filter(n=>n.kind==='chip');
    assert.equal(wc0.length,2);
    assert.equal(chipText(wc0[0]),'生命值 + 0%');assert.equal(wc0[0].selected,false);
    assert.equal(chipText(wc0[1]),'元素爆发暴击率 + 28%');assert.equal(wc0[1].selected,false);
    const wCh0=wN0.filter(n=>n.kind==='choice');
    assert.deepEqual(wCh0.map(c=>c.label.x),['1','2','3']);
    wCh0[1].cb.$1();
    GIUpdate.prepare(model,B);
    const wOut2=[];GIUpdate.options(wOut2,A,B,t,$,{},'weapon');
    const wc2=wOut2.flatMap(flatten).filter(n=>n.kind==='chip');
    assert.equal(chipText(wc2[0]),'生命值 + 24%');assert.equal(wc2[0].selected,true);
    assert.equal(wc2[1].selected,false);
    wOut2.flatMap(flatten).filter(n=>n.kind==='choice')[2].cb.$1();
    GIUpdate.prepare(model,B);
    const wOut3=[];GIUpdate.options(wOut3,A,B,t,$,{},'weapon');
    const wc3=wOut3.flatMap(flatten).filter(n=>n.kind==='chip');
    assert.equal(chipText(wc3[0]),'生命值 + 40%');assert.equal(wc3[0].selected,true);
    assert.equal(chipText(wc3[1]),'元素爆发暴击率 + 28%');assert.equal(wc3[1].selected,true);
    // Constellations at C0: C1/C2/C6 always visible with native Hydro style (bg:null, selColor:B.x)
    const cOut=[];GIUpdate.options(cOut,A,B,t,$,{},'constellation');
    const cChips=cOut.flatMap(flatten).filter(n=>n.kind==='chip');
    assert.equal(cChips.length,3,'Sigewinne C1/C2/C6 chips');
    for(const cc of cChips){assert.equal(cc.bg,null);assert.equal(cc.selColor,B.x);assert.equal(cc.selected,false);}
    assert.equal(chipText(cChips[0]),'命之座1: 应有适当的休憩加强，伤害上限提升至3500');
    assert.equal(chipText(cChips[1]),'命之座2: 敌人水元素抗性 -35% & 30%生命值水球护盾');
    assert.equal(chipText(cChips[2]),'命之座6: 元素爆发 暴击率 +18% & 暴击伤害 +99%');
    // Toggle C1/C2/C6 ON and verify effects
    for(const cc of cChips)cc.cb.$1();
    st=GIUpdate.prepare(model,B);
    assert.equal(st.hydroShred,35,'Sigewinne C2 Hydro RES shred');
    const eRows=GICombat.attacks(chars[10000095],1,st,'CN');
    assert.equal(eRows.find(r=>r.utility==='buff').cap,3500,'Sigewinne C1 buff cap 3500');
    const eOut=[];GIUpdate.rows(eOut,1,mockView,{},A,B,t,$);
    assert.ok(eOut.some(n=>n.kind==='barRow'&&n.barColor===B.bN&&n.text.startsWith('水球护盾:')),'Sigewinne C2 shield bar');
    GIUpdate.bonuses($,st);
    approx(st.burstCR,46);approx(st.burstCD,99);
    // Restore mocks
    Object.assign(model,{y:saved.y,ax:saved.ax,ay:saved.ay,CW:saved.CW,cx:saved.cx,cy:saved.cy});
    Object.assign($,{l:saved.l,as:saved.as,bo:saved.bo,cu:saved.cu,ap:saved.ap,eh:saved.eh,eW:saved.eW,vq:saved.vq,ahR:saved.ahR,FG:saved.FG,fR:saved.fR,cd:saved.cd,b8E:saved.b8E,b8F:saved.b8F,bj3:saved.bj3,p9:saved.p9,kn:saved.kn,b2Z:saved.b2Z,rL:saved.rL,T2:saved.T2,T1:saved.T1,b3_:saved.b3_});
    GIUpdate.restore(null);
  }
  // 7) Mualani (10000102) UI & combat checks
  {
    const saved={y:model.y,l:$.l,ax:model.ax,ay:model.ay,CW:model.CW,cx:model.cx,cy:model.cy};
    model.y='10000102';$.l='10000102';model.ax=0;model.ay='';model.cx='';model.cy='';
    GIUpdate.restore(null);
    // Slot 0 returns empty
    let st=GIUpdate.prepare(model,B);
    assert.deepEqual(GICombat.attacks(chars[10000102],0,st,'CN'),[]);
    // Slot 1 with 0, 1, 2 extra targets
    const s1_0=GICombat.attacks(chars[10000102],1,st,'CN');
    assert.equal(s1_0.length,1);assert.equal(s1_0[0].factor,1);
    GIUpdate.restore(JSON.stringify({'10000102':{'额外目标':1}}));
    st=GIUpdate.prepare(model,B);
    const s1_1=GICombat.attacks(chars[10000102],1,st,'CN');
    assert.equal(s1_1.length,2);
    assert.equal(s1_1[0].factor,.86);assert.equal(s1_1[1].factor,.86);
    assert.equal(s1_1[1].name,'鲨鲨飞弹伤害');
    assert.deepEqual(s1_1[1].terms,s1_1[0].terms);
    const eOut1=[];GIUpdate.rows(eOut1,1,mockView,{},A,B,t,$);
    assert.equal(eOut1.filter(n=>n.kind==='expand'&&n.children[0].title==='蒸发:(200%)').length,2);
    GIUpdate.restore(JSON.stringify({'10000102':{'额外目标':2}}));
    st=GIUpdate.prepare(model,B);
    const s1_2=GICombat.attacks(chars[10000102],1,st,'CN');
    assert.equal(s1_2.length,3);
    assert.equal(s1_2[0].factor,.72);assert.equal(s1_2[1].factor,.72);
    assert.equal(s1_2[2].name,'鲨鲨飞弹全部伤害');assert.equal(s1_2[2].parts[0].mult,2);
    const eOut2=[];GIUpdate.rows(eOut2,1,mockView,{},A,B,t,$);
    assert.ok(eOut2.some(n=>n.kind==='expand'&&n.title.title==='鲨鲨飞弹全部伤害:'&&n.children[0].title==='蒸发:(200%)'));
    // Talent 纳塔最好的向导 (Neuvillette style)
    GIUpdate.restore(null);
    st=GIUpdate.prepare(model,B);
    const tOut=[];GIUpdate.options(tOut,A,B,t,$,{},'character');
    const tNodes=tOut.flatMap(flatten);
    const guideChip=tNodes.find(n=>n.kind==='chip'&&chipText(n).startsWith('纳塔最好的向导:'));
    assert.ok(guideChip&&guideChip.bg===null&&guideChip.selColor===B.x&&!guideChip.selected);
    assert.equal(chipText(guideChip),'纳塔最好的向导: 爆瀑飞弹伤害+0%生命值上限');
    const guideChoices=tNodes.filter(n=>n.kind==='choice'&&['0','1','2','3'].includes(n.label.x)).slice(-4);
    assert.deepEqual(guideChoices.map(c=>c.label.x),['0','1','2','3']);
    guideChoices[2].cb.$1();
    st=GIUpdate.prepare(model,B);
    const tOut2=[];GIUpdate.options(tOut2,A,B,t,$,{},'character');
    assert.ok(tOut2.flatMap(flatten).some(n=>n.kind==='chip'&&chipText(n)==='纳塔最好的向导: 爆瀑飞弹伤害+30%生命值上限'));
    assert.ok(GICombat.attacks(chars[10000102],2,st,'CN')[0].terms.some(([k,v])=>k==='allHP'&&v===30));
    // Constellations at C0 and C6: always visible and toggleable
    for(const cons of [0,6]){
      model.ax=cons;
      GIUpdate.restore(null);
      st=GIUpdate.prepare(model,B);
      const mcOut=[];GIUpdate.options(mcOut,A,B,t,$,{},'constellation');
      const mcChips=mcOut.flatMap(flatten).filter(n=>n.kind==='chip');
      assert.equal(mcChips.length,2,'Mualani C1/C4 at C'+cons);
      assert.equal(chipText(mcChips[0]),'命座1: 鲨鲨撕咬&鲨鲨飞弹伤害 +66%生命值上限');
      assert.equal(chipText(mcChips[1]),'命座4: 爆瀑飞弹伤害 +75%');
      for(const cc of mcChips){assert.equal(cc.bg,null);assert.equal(cc.selColor,B.x);assert.equal(cc.selected,false);}
      mcChips[0].cb.$1();mcChips[1].cb.$1();
      GIUpdate.restore(JSON.stringify({'10000102':{'额外目标':1,'命座1':1,'命座4':1}}));
      st=GIUpdate.prepare(model,B);
      assert.equal(st.burst,75);
      const ms1=GICombat.attacks(chars[10000102],1,st,'CN');
      assert.equal(ms1[0].factor,.86);assert.equal(ms1[1].factor,.86);
      assert.ok(ms1[0].terms.some(([k,v])=>k==='allHP'&&Math.abs(v-(chars[10000102].talentdata[1].levelmultiplier[9].params[2]*100+66))<1e-6));
      assert.deepEqual(ms1[1].terms,ms1[0].terms);
    }
    Object.assign(model,{y:saved.y,ax:saved.ax,ay:saved.ay,CW:saved.CW,cx:saved.cx,cy:saved.cy});
    $.l=saved.l;
    GIUpdate.restore(null);
  }
  // 8) Scroll of the Hero of Cinder City (15037) artifact 4pc & party UI checks
  {
    const saved={y:model.y,l:$.l,ax:model.ax,ay:model.ay,cx:model.cx,cy:model.cy};
    // Artifact 4pc on Hydro (Mualani)
    model.y='10000102';$.l='10000102';model.cx='15037';model.cy='15037';model.ay='';
    GIUpdate.restore(null);
    let st=GIUpdate.prepare(model,B);
    let aOut=[];GIUpdate.options(aOut,A,B,t,$,{},'artifact');
    let aNodes=aOut.flatMap(flatten);
    let aChips=aNodes.filter(n=>n.kind==='chip');
    let aDrop=aNodes.find(n=>n.kind==='dropdown');
    assert.equal(aChips.length,2);
    assert.equal(chipText(aChips[0]),'4件套: 水元素伤害 +12%');
    assert.equal(chipText(aChips[1]),'4件套: 水元素伤害 +28%');
    assert.equal(aDrop.items.length,7,'无 + 6 non-Hydro elements');
    assert.ok(!aDrop.items.some(it=>it.child.x==='水'),'Hydro excluded from related element dropdown');
    // Select Fire (1)
    aDrop.cb.$1(1);
    st=GIUpdate.prepare(model,B);
    aOut=[];GIUpdate.options(aOut,A,B,t,$,{},'artifact');
    aChips=aOut.flatMap(flatten).filter(n=>n.kind==='chip');
    assert.equal(chipText(aChips[0]),'4件套: 水元素伤害 +12% 火元素伤害 +12%');
    assert.equal(chipText(aChips[1]),'4件套: 水元素伤害 +28% 火元素伤害 +28%');
    // B1 ON -> +12%
    aChips[0].cb.$1();
    st=GIUpdate.prepare(model,B);
    assert.equal(st.hydro,12);assert.equal(st.pyro,12);
    // B2 ON -> +40%
    aOut=[];GIUpdate.options(aOut,A,B,t,$,{},'artifact');
    aOut.flatMap(flatten).filter(n=>n.kind==='chip')[1].cb.$1();
    st=GIUpdate.prepare(model,B);
    assert.equal(st.hydro,40);assert.equal(st.pyro,40);
    // B1 OFF -> B2 auto-unchecks (+0%)
    aOut=[];GIUpdate.options(aOut,A,B,t,$,{},'artifact');
    aOut.flatMap(flatten).filter(n=>n.kind==='chip')[0].cb.$1();
    st=GIUpdate.prepare(model,B);
    assert.equal(st.hydro,0);assert.equal(st.pyro,0);
    aOut=[];GIUpdate.options(aOut,A,B,t,$,{},'artifact');
    assert.ok(aOut.flatMap(flatten).filter(n=>n.kind==='chip').every(c=>!c.selected));
    // B2 ON from OFF -> B1 auto-checks (+40%)
    aOut.flatMap(flatten).filter(n=>n.kind==='chip')[1].cb.$1();
    st=GIUpdate.prepare(model,B);
    assert.equal(st.hydro,40);assert.equal(st.pyro,40);
    // Switching to Pyro (10000106) clamps dropdown to 0 (无)
    model.y='10000106';$.l='10000106';
    st=GIUpdate.prepare(model,B);
    aOut=[];GIUpdate.options(aOut,A,B,t,$,{},'artifact');
    aDrop=aOut.flatMap(flatten).find(n=>n.kind==='dropdown');
    assert.equal(aDrop.val,0,'Pyro switch clamps Fire dropdown to 0');
    assert.ok(!aDrop.items.some(it=>it.child.x==='火'));
    // Party (常用增益) 15037
    model.y='10000102';$.l='10000102';model.cx='';model.cy='';
    GIUpdate.restore(null);
    st=GIUpdate.prepare(model,B);
    let pOut=[];GIUpdate.options(pOut,A,B,t,$,{},'party');
    let pChips=pOut.flatMap(flatten).filter(n=>n.kind==='chip'&&chipText(n).startsWith('烬城4:'));
    assert.deepEqual(pChips.map(chipText),['烬城4: 增伤 +12%','烬城4: 增伤 +28%']);
    pChips[0].cb.$1();
    st=GIUpdate.prepare(model,B);assert.equal(st.hydro,12);
    pOut=[];GIUpdate.options(pOut,A,B,t,$,{},'party');
    pChips=pOut.flatMap(flatten).filter(n=>n.kind==='chip'&&chipText(n).startsWith('烬城4:'));
    pChips[1].cb.$1();
    st=GIUpdate.prepare(model,B);assert.equal(st.hydro,40);
    pOut=[];GIUpdate.options(pOut,A,B,t,$,{},'party');
    pChips=pOut.flatMap(flatten).filter(n=>n.kind==='chip'&&chipText(n).startsWith('烬城4:'));
    pChips[0].cb.$1();
    st=GIUpdate.prepare(model,B);assert.equal(st.hydro,0);
    pOut=[];GIUpdate.options(pOut,A,B,t,$,{},'party');
    assert.ok(pOut.flatMap(flatten).filter(n=>n.kind==='chip'&&chipText(n).startsWith('烬城4:')).every(c=>!c.selected));
    Object.assign(model,{y:saved.y,ax:saved.ax,ay:saved.ay,cx:saved.cx,cy:saved.cy});
    $.l=saved.l;
    GIUpdate.restore(null);
  }
  // 9) Emilie (10000099) UI & combat checks
  {
    const saved={y:model.y,l:$.l,ax:model.ax,ay:model.ay,cx:model.cx,cy:model.cy,bo:$.bo,as:$.as,cu:$.cu,ap:$.ap,eh:$.eh,cd:$.cd,b8E:$.b8E,b8F:$.b8F,bj3:$.bj3,eW:$.eW,vq:$.vq,ahR:$.ahR,FG:$.FG,fR:$.fR,p9:$.p9,kn:$.kn,b2Z:$.b2Z,rL:$.rL,T2:$.T2,T1:$.T1,b3_:$.b3_};
    model.y='10000099';$.l='10000099';model.ax=0;model.ay='';model.cx='';model.cy='';
    $.bo=2000;$.as=20000;$.cu=800;$.ap=0;$.eh=100;$.cd=0;
    $.b8E=$.b8F=$.bj3=$.eW=$.vq=$.ahR=$.FG=$.fR=$.p9=$.kn=$.b2Z=$.rL=$.T2=$.T1=$.b3_=0;
    GIUpdate.restore(null);
    let st=GIUpdate.prepare(model,B);
    // Slot 0: ONLY collapsed 普通攻击伤害/每循环: (7 folded children) + top-level 重击伤害
    const naOut=[];GIUpdate.rows(naOut,0,mockView,{},A,B,t,$);
    const naExp=naOut.filter(n=>n.kind==='expand');
    const naTopDmg=naOut.filter(n=>n.kind==='dmgRow');
    assert.equal(naExp.length,1,'Emilie NA has 1 collapsed ExpansionTile');
    assert.equal(naExp[0].expanded,false);
    assert.equal(naExp[0].title.title,'普通攻击伤害/每循环:');
    const foldedRows=naExp[0].children.filter(c=>c.kind==='dmgRow');
    assert.equal(foldedRows.length,7,'4 normal hits + 3 plunge hits folded');
    assert.ok(foldedRows.every(r=>r.el==='physical'),'physical when C6 off');
    assert.equal(naTopDmg.length,1,'only charged attack outside');
    assert.ok(naTopDmg[0].title.startsWith('重击伤害:(')&&naTopDmg[0].el==='physical');
    // Slot 1: 「清露香氛」攻击伤害:(600%), C1 toggles bonus 0 -> 20
    let eRows=GICombat.attacks(chars[10000099],1,st,'CN');
    let cologne=eRows.find(r=>r.name==='「清露香氛」攻击伤害');
    assert.ok(cologne&&cologne.bonus===0&&cologne.terms[0][0]==='allatk'&&cologne.terms[0][1]===600);
    const eOut=[];GIUpdate.rows(eOut,1,mockView,{},A,B,t,$);
    assert.ok(eOut.some(n=>n.kind==='dmgRow'&&n.title==='「清露香氛」攻击伤害:(600%)'));
    // Talent 精馏 dynamic x% from $.bo (2000 -> 30%, 3000 -> 36% cap)
    let tOut=[];GIUpdate.options(tOut,A,B,t,$,{},'character');
    let tChip=tOut.flatMap(flatten).find(n=>n.kind==='chip');
    assert.ok(tChip&&tChip.bg===null&&tChip.selColor===B.S&&!tChip.selected);
    assert.equal(chipText(tChip),'精馏: 对燃烧状态下的敌人的伤害提高 30%');
    tChip.cb.$1();
    st=GIUpdate.prepare(model,B);
    GIUpdate.bonuses($,st);
    assert.equal($.cd,30,'精馏 adds 30% DMG at 2000 ATK');
    $.bo=3000;$.cd=0;
    tOut=[];GIUpdate.options(tOut,A,B,t,$,{},'character');
    assert.equal(chipText(tOut.flatMap(flatten).find(n=>n.kind==='chip')),'精馏: 对燃烧状态下的敌人的伤害提高 36%');
    st=GIUpdate.prepare(model,B);
    GIUpdate.bonuses($,st);
    assert.equal($.cd,36,'精馏 caps at 36% DMG at 3000 ATK');
    // Constellations at C0 and C6: always visible with Dendro style (bg:null, selColor:B.S)
    for(const cons of [0,6]){
      model.ax=cons;
      GIUpdate.restore(null);
      st=GIUpdate.prepare(model,B);
      const ecOut=[];GIUpdate.options(ecOut,A,B,t,$,{},'constellation');
      const ecChips=ecOut.flatMap(flatten).filter(n=>n.kind==='chip');
      assert.deepEqual(ecChips.map(chipText),[
        '命座1: 撷萃调香&「清露香氛」伤害 +20%',
        '命座2: 草抗性 -30%',
        '命座6: 草元素附魔 & 额外提升攻击力 300%伤害'
      ],'Emilie C1/C2/C6 at C'+cons);
      for(const cc of ecChips){assert.equal(cc.bg,null);assert.equal(cc.selColor,B.S);assert.equal(cc.selected,false);}
    }
    // Toggle C1/C2/C6 ON and check effects
    GIUpdate.restore(JSON.stringify({'10000099':{'命座1':1,'命座2':1,'命座6':1}}));
    st=GIUpdate.prepare(model,B);
    assert.equal(st.skill,20);
    assert.equal(st.dendroShred,30);
    eRows=GICombat.attacks(chars[10000099],1,st,'CN');
    assert.equal(eRows.find(r=>r.name==='「清露香氛」攻击伤害').bonus,20);
    const naOutC6=[];GIUpdate.rows(naOutC6,0,mockView,{},A,B,t,$);
    const foldedC6=naOutC6.find(n=>n.kind==='expand').children.filter(c=>c.kind==='dmgRow');
    assert.ok(foldedC6.slice(0,4).every(r=>r.el==='dendro'&&r.title.includes('300%')),'NA 1-4 infused dendro +300%');
    assert.ok(foldedC6.slice(4).every(r=>r.el==='dendro'&&r.title.includes('300%')),'plunge also infused dendro +300%');
    assert.equal(GICombat.attacks(chars[10000099],0,st,'CN').find(r=>r.parts).parts.length,4,'loop sum includes only 4 normal hits');
    const caC6=naOutC6.find(n=>n.kind==='dmgRow');
    assert.ok(caC6.el==='dendro'&&caC6.title.includes('300%'),'CA infused dendro +300%');
    Object.assign(model,{y:saved.y,ax:saved.ax,ay:saved.ay,cx:saved.cx,cy:saved.cy});
    Object.assign($,{l:saved.l,bo:saved.bo,as:saved.as,cu:saved.cu,ap:saved.ap,eh:saved.eh,cd:saved.cd,b8E:saved.b8E,b8F:saved.b8F,bj3:saved.bj3,eW:saved.eW,vq:saved.vq,ahR:saved.ahR,FG:saved.FG,fR:saved.fR,p9:saved.p9,kn:saved.kn,b2Z:saved.b2Z,rL:saved.rL,T2:saved.T2,T1:saved.T1,b3_:saved.b3_});
    GIUpdate.restore(null);
  }
  // 10) Standardized native layouts for ALL 31 characters from Kinich (10000101) through Anastasya (10000149)
  {
    const saved={y:model.y,l:$.l,ax:model.ax,ay:model.ay,cx:model.cx,cy:model.cy,bo:$.bo,as:$.as,cu:$.cu,ap:$.ap};
    const nativeSelMap={pyro:B.n,hydro:B.x,cryo:B.x,electro:B.G,geo:B.ae,anemo:B.at,dendro:B.S};
    const elByCode={grass:'dendro',fire:'pyro',ice:'cryo',water:'hydro',electric:'electro',wind:'anemo',rock:'geo'};
    const stdIds=[
      '10000101','10000103','10000104','10000106','10000107','10000005-1','10000007-1',
      '10000109','10000111','10000112','10000114','10000116','10000119','10000120',
      '10000122','10000123','10000125','10000126','10000128','10000130','10000131',
      '10000129','10000133','10000150','10000005-2','10000007-2','10000140','10000143',
      '10000136','10000147','10000149'
    ];
    assert.equal(stdIds.length,31);
    const fullB={...B,bj:{h:(_,id)=>{
      const raw=chars[id];
      return {h:(_,k)=>k==='element'?elByCode[raw?.element]||'cryo':60};
    }}};
    for(const cid of stdIds){
      GIUpdate.character(fs.readFileSync('assets/assets/character/'+cid+'.json','utf8'),
        {a:x=>x,at:()=>null,A:class{},aE:class{}},{bj:{b:{},c:[],$ti:null},aC:[],cb:{h:()=>null}},t);
    }
    $.bo=2000;$.as=45000;$.cu=2000;$.ap=1000;
    for(const cid of stdIds){
      const expectEl=elByCode[chars[cid].element];
      const expectSel=nativeSelMap[expectEl];
      const consAt={};
      for(const cons of [0,6]){
        model.y=cid;$.l=cid;model.ax=cons;model.ay='';model.cx='';model.cy='';
        GIUpdate.restore(null);
        GIUpdate.prepare(model,fullB);
        const tOut=[];GIUpdate.options(tOut,A,fullB,t,$,{},'character');
        const cOut=[];GIUpdate.options(cOut,A,fullB,t,$,{},'constellation');
        const tNodes=tOut.flatMap(flatten);
        const cNodes=cOut.flatMap(flatten);
        assert.ok(tNodes.length>0,cid+' talents non-empty');
        assert.ok(cNodes.length>0,cid+' constellations non-empty');
        const tChips=tNodes.filter(n=>n.kind==='chip');
        const cChips=cNodes.filter(n=>n.kind==='chip');
        assert.ok(cChips.length>0,cid+' has constellation chips at C'+cons);
        assert.ok(!tNodes.some(n=>n.kind==='fit'&&n.child?.kind==='label'),cid+' no shrunk chip font in talents');
        assert.ok(!cNodes.some(n=>n.kind==='fit'&&n.child?.kind==='label'),cid+' no shrunk chip font in constellations');
        for(const ch of [...tChips,...cChips]){
          const txt=chipText(ch);
          assert.equal(ch.bg,null,cid+' bg:null '+txt);
          assert.equal(ch.selColor,expectSel,cid+' element selColor '+txt);
          assert.equal(ch.label.tip,txt,cid+' concise tooltip '+txt);
          assert.ok(!txt.includes('命座等级加成'),cid+' no 命座等级加成');
          assert.ok(!txt.includes('减抗'),cid+' no 减抗 in '+txt);
          assert.ok(!txt.startsWith('常驻:'),cid+' no generic 常驻: in '+txt);
          assert.ok(!/[“”"]/.test(txt),cid+' no curly/ASCII quotes in '+txt);
        }
        for(const ch of cChips){
          const txt=chipText(ch);
          assert.ok(txt.startsWith('命座'),cid+' constellation chip starts with 命座: '+txt);
        }
        consAt[cons]=cChips.map(chipText);
      }
      assert.deepEqual(consAt[0],consAt[6],cid+' constellations identical at C0 and C6');
    }
    // Spot-check key interactive behaviors
    // Lohen C6 +175% CD on Special Skill & Burst
    model.y='10000129';$.l='10000129';model.ax=0;
    GIUpdate.restore(JSON.stringify({'10000129':{'命座6':1}}));
    let lSt=GIUpdate.prepare(model,fullB);
    assert.equal(GICombat.attacks(chars['10000129'],2,lSt,'CN')[0].cd,175);
    // Independent constellation toggles at C0, including cap and threshold changes.
    for(const c1 of [0,1]){
      for(const c4 of [0,1])for(const points of [49,50,149,150]){
        GIUpdate.restore(JSON.stringify({'10000129':{'命座1':c1,'命座4':c4,'争胜':points,'魔导·秘仪':1}}));
        const v=GIUpdate.prepare(model,fullB),cap=c1?300:100;
        approx(v.normal||0,points>=cap/2?40:0);
        approx(v.charged||0,points>=cap/2?40:0);
        approx(GICombat.attacks(chars[model.y],2,v,'CN')[0].factor,1+.004*(c4?cap:Math.min(points,cap)));
      }
    }
    model.y=$.l='10000122';
    for(const c1 of [0,1])for(const c6 of [0,1]){
      GIUpdate.restore(JSON.stringify({'10000122':{'命座1':c1,'命座6':c6}}));
      const rows=GICombat.attacks(chars[model.y],1,GIUpdate.prepare(model,fullB),'CN');
      assert.equal(rows.filter(r=>r.name==='C6').length,c6);
      if(c6){
        const em=r=>GICombat.base(r.terms,{ap:100});
        approx(em(rows.find(r=>r.name==='幻戏自身二段伤害')),c1?145:85);
        approx(em(rows.find(r=>r.name==='C6')),c1?180:120);
      }
    }
    // Kinich C1/C2/C4/C6 at C0
    model.y='10000101';$.l='10000101';model.ax=0;
    GIUpdate.restore(JSON.stringify({'10000101':{'命座1':1,'命座2·草抗':1,'命座2·首次贯鳞炮':1,'命座4':1,'命座6':1,'猎人心得':2}}));
    let kSt=GIUpdate.prepare(model,fullB);
    assert.equal(kSt.dendroShred,30);assert.equal(kSt.burst,70);
    const kC6=GICombat.attacks(chars['10000101'],1,kSt,'CN').find(r=>r.name==='C6');
    assert.ok(kC6&&kC6.cd===100&&kC6.bonus===100&&kC6.terms[0][1]===1340);
    // Chasca & Varka conversion dropdown
    for(const cid of ['10000104','10000128']){
      model.y=cid;$.l=cid;GIUpdate.restore(null);GIUpdate.prepare(model,fullB);
      const out=[];GIUpdate.options(out,A,fullB,t,$,{},'character');
      const dr=out.flatMap(flatten).find(n=>n.kind==='dropdown');
      assert.ok(dr&&dr.items.length===5,cid+' 5-element conversion dropdown');
    }
    // Columbina C2 mode ChoiceChip auto-enables C2
    model.y='10000125';$.l='10000125';model.ax=0;GIUpdate.restore(null);GIUpdate.prepare(model,fullB);
    let colOut=[];GIUpdate.options(colOut,A,fullB,t,$,{},'constellation');
    colOut.flatMap(flatten).find(n=>n.kind==='choice'&&n.label.x==='月感电').cb.$1();
    let colSt=GIUpdate.prepare(model,fullB);
    assert.equal(colSt.state.gleam,1);assert.equal(colSt.state.moonBuff,1);assert.equal(colSt.hp,40);
    // Odette C2 mode ChoiceChip auto-enables C2 & shred
    model.y='10000150';$.l='10000150';model.ax=0;GIUpdate.restore(null);GIUpdate.prepare(model,fullB);
    let odOut=[];GIUpdate.options(odOut,A,fullB,t,$,{},'constellation');
    odOut.flatMap(flatten).find(n=>n.kind==='choice'&&n.label.x==='星扩散').cb.$1();
    let odSt=GIUpdate.prepare(model,fullB);
    assert.equal(odSt.cryoShred,20);assert.equal(odSt.anemoShred,20);
    // Restore
    Object.assign(model,{y:saved.y,ax:saved.ax,ay:saved.ay,cx:saved.cx,cy:saved.cy});
    Object.assign($,{l:saved.l,bo:saved.bo,as:saved.as,cu:saved.cu,ap:saved.ap});
    GIUpdate.restore(null);
  }
  // 11) Role-based Normal Attack Damage Panel classification for Kinich (101) through Anastasya (149) + Mualani (102)
  {
    const saved={y:model.y,l:$.l,ax:model.ax,ay:model.ay,cx:model.cx,cy:model.cy,bo:$.bo,as:$.as,cu:$.cu,ap:$.ap};
    const elByCode={grass:'dendro',fire:'pyro',ice:'cryo',water:'hydro',electric:'electro',wind:'anemo',rock:'geo'};
    const fullB={...B,bj:{h:(_,id)=>{
      const raw=chars[id];
      return {h:(_,k)=>k==='element'?elByCode[raw?.element]||'cryo':60};
    }}};
    $.bo=2000;$.as=45000;$.cu=2000;$.ap=1000;
    const hideIds=[
      '10000101','10000102','10000104','10000106','10000107','10000109','10000112',
      '10000114','10000116','10000120','10000122','10000123','10000126','10000128',
      '10000129','10000130','10000131','10000140','10000147','10000149','10000150'
    ];
    for(const cid of hideIds){
      assert.equal(GIUpdate.hideNA(cid),true,cid+' should hide NA');
      model.y=cid;$.l=cid;model.ax=0;model.ay='';model.cx='';model.cy='';
      GIUpdate.restore(null);
      const st=GIUpdate.prepare(model,fullB);
      assert.deepEqual(GICombat.attacks(chars[cid],0,st,'CN'),[],cid+' slot 0 empty');
    }
    // Nicole C1 extra entry routes to Skill panel (index === 1) when NA panel is hidden
    model.y='10000131';$.l='10000131';
    GIUpdate.restore(JSON.stringify({'10000131':{'命座1':1}}));
    GIUpdate.prepare(model,fullB);
    const nic1=[];GIUpdate.rows(nic1,1,mockView,{},A,fullB,t,$);
    assert.ok(nic1.flatMap(flatten).some(n=>(typeof n.title==='string'?n.title:n.title?.title||'').includes('奥迹造影·合一')),'Nicole C1 unison in Skill panel');
    // Strategy 2: exact kept specialized T0 rows
    const checkS2=(cid,restoreJson,expected)=>{
      model.y=cid;$.l=cid;GIUpdate.restore(restoreJson?JSON.stringify(restoreJson):null);
      const st=GIUpdate.prepare(model,fullB);
      assert.deepEqual(GICombat.attacks(chars[cid],0,st,'CN').map(r=>r.name),expected,cid+' S2 rows');
    };
    checkS2('10000103',null,['刃轮巡猎一段伤害','刃轮巡猎二段伤害','刃轮巡猎三段伤害','刃轮巡猎四段伤害','刃轮巡猎全部伤害','下坠期间伤害','低空坠地冲击伤害','高空坠地冲击伤害']);
    checkS2('10000111',null,['重击伤害','下坠期间伤害','低空坠地冲击伤害','高空坠地冲击伤害','炽热激情状态重击伤害','炽热激情状态下坠期间伤害','炽热激情状态低空坠地冲击伤害','炽热激情状态高空坠地冲击伤害']);
    checkS2('10000125',null,['月露涤荡伤害']);
    checkS2('10000133',null,['重击扫射伤害','重击冷凝射线伤害','功率过载时伤害']);
    checkS2('10000133',{reaction:{'触发辉映·星超导':1}},['重击扫射伤害','重击冷凝射线星超导伤害','功率过载时伤害']);
    checkS2('10000133',{reaction:{'触发辉映·星扩散':1}},['重击扫射伤害','重击冷凝射线星扩散伤害','功率过载时伤害']);
    checkS2('10000136',null,['递变聚爆伤害','递变聚爆星超导伤害']);
    // Strategy 3: Cyno-style collapsed 普通攻击伤害/每循环: + outer Charged (and reaction rows)
    const foldIds=['10000005-1','10000007-1','10000005-2','10000007-2','10000119','10000143'];
    for(const cid of foldIds){
      assert.equal(GIUpdate.hideNA(cid),false,cid+' should NOT hide NA');
      model.y=cid;$.l=cid;model.ax=0;GIUpdate.restore(null);
      GIUpdate.prepare(model,fullB);
      const out=[];GIUpdate.rows(out,0,mockView,{},A,fullB,t,$);
      const exps=out.filter(n=>n.kind==='expand');
      assert.ok(exps.some(e=>e.title.title==='普通攻击伤害/每循环:'&&e.expanded===false),cid+' collapsed loop');
      const outer=exps.filter(e=>e.title.title!=='普通攻击伤害/每循环:').map(e=>e.title.title)
        .concat(out.filter(n=>n.kind==='dmgRow'||n.kind==='rxRow').map(n=>n.title));
      assert.ok(outer.length>=1,cid+' outer charged row present: '+outer);
    }
    // Lauma C6 keeps Lunar-Bloom row outside the fold
    model.y='10000119';$.l='10000119';
    GIUpdate.restore(JSON.stringify({'10000119':{'命座6':1}}));
    GIUpdate.prepare(model,fullB);
    const lauOut=[];GIUpdate.rows(lauOut,0,mockView,{},A,fullB,t,$);
    assert.ok(lauOut.some(n=>n.kind==='rxRow'&&n.title.startsWith('C6:')),'Lauma C6 outside fold');
    // Traveler Pyro 火噬 wraps outer CA in Vape/Melt
    model.y='10000005-1';$.l='10000005-1';
    GIUpdate.restore(JSON.stringify({'10000005-1':{'圣火之刃·火噬':1}}));
    GIUpdate.prepare(model,fullB);
    const trpOut=[];GIUpdate.rows(trpOut,0,mockView,{},A,fullB,t,$);
    assert.ok(trpOut.some(n=>n.kind==='expand'&&n.title.title.startsWith('重击伤害 [1]:')&&n.children.some(c=>c.title==='蒸发:(150%)')),'Traveler Pyro CA [1] Vape');
    assert.ok(trpOut.some(n=>n.kind==='expand'&&n.title.title==='重击全部伤害:'&&n.children.some(c=>c.title==='蒸发:(150%)')),'Traveler Pyro CA total Vape');
    Object.assign(model,{y:saved.y,ax:saved.ax,ay:saved.ay,cx:saved.cx,cy:saved.cy});
    Object.assign($,{l:saved.l,bo:saved.bo,as:saved.as,cu:saved.cu,ap:saved.ap});
    GIUpdate.restore(null);
  }
}

// Polestar Field: 0 stacks vs 12 stacks, teammate sharing does not stack.
{
  const p0=character(10000133,{'触发辉映·星超导':1,'极星辉域层数':0});
  assert.equal(p0.cryo,20);assert.equal(p0.electro,20);assert.equal(p0.physicalShred,40);
  assert.equal(p0.state.polarActive,true);
  const p12=character(10000133,{'触发辉映·星超导':1,'极星辉域层数':12});
  assert.equal(p12.cryo,40);assert.equal(p12.electro,40);assert.equal(p12.physicalShred,40);
  const shared={state:{id:'10000133',element:'cryo',polarActive:false}};
  const sharedV={};
  GICombat.polestar(shared.state,choose({'触发辉映·星超导':1,'极星辉域层数':6}),addInto(sharedV));
  GICombat.polestar(shared.state,choose({'触发辉映·星超导':1,'极星辉域层数':12}),addInto(sharedV));
  assert.equal(sharedV.cryo,34);assert.equal(sharedV.physicalShred,40);
}

// Odette A4 is multiplicative with C6 elevation on direct Stellar DMG, not indirect reaction Swirl.
{
  const odette=character(10000150,{'华彩':1,'命座6':1,'触发辉映·星超导':1,'极星辉域层数':0},6);
  const direct={el:'cryo',reaction:'starSuper',terms:[['allatk',100]]};
  const indirect={el:'cryo',reaction:'starSwirl',terms:[['fix',1000]],indirect:2};
  const a4Factor=1+Math.min(.30,Math.max(0,mock.bo-1000)*.00015);
  const expectedDirect=mock.bo*1*1.14*(1+6*711/2711+.15)*a4Factor*1.45*.9;
  approx(GICombat.reaction(direct,odette,mock)[0],expectedDirect);
  const expectedIndirect=1000*2*1.14*(1+6*711/2711+.15)*1.45*.9;
  approx(GICombat.reaction(indirect,odette,mock)[0],expectedIndirect);
}

// Stellar Swirl Cryo Melt fixed 1.5x * melt bonus.
{
  const v={state:{code:149,a4:true,element:'cryo',amplify:2}};
  const row={el:'cryo',reaction:'starSwirl',terms:[['fix',1000]],indirect:3};
  const m={...mock,a7:135,bG:120};
  const base=1000*3*1.1*1.14*(1+6*711/2711)*.9;
  approx(GICombat.amplify('hydro',{state:{amplify:1}},m),2*1.35);
  approx(GICombat.amplify('pyro',{state:{amplify:1}},m),1.5*1.35);
  approx(GICombat.amplify('pyro',v,m),2*1.2);
  approx(GICombat.amplify('cryo',v,m),1.5*1.2);
  approx(GICombat.reaction(row,v,m,false)[0],base);
  approx(GICombat.reaction(row,v,m)[0],base*1.5*1.2);
  approx(GICombat.reaction(row,v,{...m,a7:175})[0],base*1.5*1.2);
}

// Danica Q clean slash titles + Radiance switching, C1 purge factor, C2 order & hymn, C6 guard starSuper cap.
{
  const d0=character(10000147,{'护持之志 / 荡除之志':2,'施放爆发':1},0);
  const qOff=GICombat.attacks(chars[10000147],2,d0,'CN');
  assert.ok(!qOff.some(r=>r.reaction),'Danica Q hides starSuper when Radiance OFF');
  assert.ok(qOff.some(r=>r.name==='一段雷元素伤害')&&qOff.some(r=>r.name==='五段雷元素伤害'));
  assert.ok(qOff.some(r=>r.parts&&r.name==='净世卫仪全部伤害'));
  const dSuper=character(10000147,{'护持之志 / 荡除之志':2,'施放爆发':1,'触发辉映·星超导':1},0);
  const qRows=GICombat.attacks(chars[10000147],2,dSuper,'CN');
  const firstElectro=qRows.find(r=>r.name==='一段雷元素伤害');
  const firstStar=qRows.find(r=>r.name==='一段星超导伤害');
  assert.ok(firstElectro&&!firstElectro.reaction);assert.equal(firstStar.reaction,'starSuper');
  assert.ok(qRows.some(r=>r.name==='五段雷元素伤害')&&qRows.some(r=>r.name==='五段星超导伤害'));
  assert.equal(qRows.find(r=>r.parts&&r.name==='净世卫仪全部伤害').parts.length,5);
  // Check Danica Q total does not double-count hit 2/3/4 count=3
  const midRow=qRows.find(r=>r.name.includes('二段/三段/四段'));
  assert.equal(midRow.count,3);
  assert.equal(qRows.find(r=>r.parts).parts.find(p=>p.row===midRow).mult,1);
  const e0=GICombat.attacks(chars[10000147],1,d0,'CN').find(r=>r.name.includes('荡除之志'));
  const d2=character(10000147,{'护持之志 / 荡除之志':2,'施放爆发':1,'命座1':1,'命座2·清扫御令':1,'命座2·祝歌':1},2);
  const e2=GICombat.attacks(chars[10000147],1,d2,'CN').find(r=>r.name.includes('荡除之志'));
  assert.equal(e0.factor||1,1);
  approx(e2.factor,1.5);
  const dLit=character(10000147,{'护持之志 / 荡除之志':2,'施放爆发':1,'命座1':1,'触发辉映·星超导':1},1);
  approx(GICombat.attacks(chars[10000147],1,dLit,'CN').find(r=>r.name.includes('荡除之志')).factor,2.545984);
  const special=character(10000147,{'护持之志 / 荡除之志':2,'施放爆发':1,'命座1':1,'命座2·清扫御令':1,'触发辉映·星超导':1},2);
  approx(GICombat.attacks(chars[10000147],1,special,'CN').find(r=>r.name.includes('荡除之志')).factor,1.5);
  assert.equal(d2.state.chorusDanica,5);
  const d2g=character(10000147,{'护持之志 / 荡除之志':1,'命座2·祝歌':1},2);
  assert.equal(d2g.state.chorusDanica,.8);
  assert.equal(party(147,{'2命':1,'队友攻击力':3000}).starSuperFlat,2400);
}

// Anastasya A1 荣勋份数, C4, C6慈爱/荣耀, teammate 封存自身 & C6慈爱.
{
  const a4=character(10000149,{'荣勋份数':4,'命座1':1,'命座4':1},4);
  approx(a4.cd,12*4*1.3);approx(a4.atk,15*4*1.3);
  const a6l=character(10000149,{'命座2':1,'命座6':1},6);
  assert.equal(a6l.stellarElevation,15);
  const triumph=GICombat.attacks(chars[10000149],2,a6l,'CN').find(r=>r.name.includes('凯旋'));
  assert.equal(triumph.factor,2);
  const a6g=character(10000149,{'命座2':2,'命座6':2},6);
  assert.equal(a6g.stellarElevation,25);
  const doom=GICombat.attacks(chars[10000149],2,a6g,'CN').find(r=>r.name.includes('裁灭三段'));
  approx(doom.factor,1.3*2.5);
  const p0=party(149,{'天赋1':2});
  approx(p0.cd,16);
  const p6=party(149,{'天赋1':2,'1命':1,'2命':1,'4命':1,'6命':1});
  approx(p6.cd,12*2*1.3);assert.equal(p6.stellarElevation,15);assert.equal(p6.stellarCD,50);
}

// Vodyanitsa Q uses factor (大权区), Sandrone C6 Radiance switching + rayCD, Mitya ally A1/C1/C2/C6.
{
  const v140=character(10000140,{'遥久之歌':1});
  const vq=GICombat.attacks(chars[10000140],2,v140,'CN').find(r=>r.factor>1);
  assert.ok(vq&&!vq.bonus);
  const s133Off=character(10000133,{'命座2·冷凝射线':3,'命座6':1},6);
  const sc6Off=GICombat.attacks(chars[10000133],1,s133Off,'CN').find(r=>r.name==='C6');
  assert.ok(sc6Off&&!sc6Off.reaction&&sc6Off.count===4&&sc6Off.terms[0][1]===100);
  const s133=character(10000133,{'命座2·冷凝射线':3,'命座6':1,'触发辉映·星超导':1},6);
  const sc6=GICombat.attacks(chars[10000133],1,s133,'CN').find(r=>r.name==='C6 · 星超导');
  assert.equal(sc6.cd,80);assert.equal(sc6.terms[0][1],80);
  const s133Sw=character(10000133,{'命座2·冷凝射线':3,'命座6':1,'触发辉映·星扩散':1},6);
  const sc6Sw=GICombat.attacks(chars[10000133],1,s133Sw,'CN').find(r=>r.name==='C6 · 星扩散');
  assert.equal(sc6Sw.cd,80);assert.equal(sc6Sw.terms[0][1],120);
  const m136=party(136,{'天赋1':1,'信标':5,'1命':1,'2命':1,'2命·辉域':1,'6命':1});
  assert.equal(m136.em,150+123);assert.equal(m136.cd,40);assert.equal(m136.cryoShred,20);assert.equal(m136.starSuperElevation,20);
}

// Comprehensive Stellar Radiance switching & multi-hit total rows verification.
{
  // Anastasya (10000149) Slot 1 & Slot 2
  const aOff=GICombat.attacks(chars[10000149],1,character(10000149,{}),'CN');
  assert.equal(aOff.length,8);assert.ok(!aOff.some(r=>r.reaction));
  assert.equal(aOff.find(r=>r.name==='苍星圣冕冰元素伤害').count,2);
  const aSup=GICombat.attacks(chars[10000149],1,character(10000149,{'触发辉映·星超导':1}),'CN');
  assert.ok(!aSup.some(r=>r.name==='一段冰元素伤害'||r.name==='三段冰元素伤害'));
  assert.equal(aSup.find(r=>r.name==='苍星圣冕冰元素伤害').count,1);
  assert.equal(aSup.find(r=>r.name==='二段冰元素伤害').count,1);
  assert.equal(aSup.find(r=>r.name==='四段冰元素伤害').count,2);
  assert.equal(aSup.find(r=>r.name==='五段冰元素伤害').count,2);
  assert.deepEqual(
    aSup.map(r=>r.name),
    [
      '点按技能伤害','长按技能伤害',
      '苍星圣冕冰元素伤害','苍星圣冕星超导伤害','苍星圣冕全部伤害',
      '一段星超导伤害',
      '二段冰元素伤害','二段星超导伤害','二段全部伤害',
      '三段星超导伤害',
      '四段冰元素伤害','四段星超导伤害','四段全部伤害',
      '五段冰元素伤害','五段星超导伤害','五段全部伤害'
    ]
  );
  const aSw=GICombat.attacks(chars[10000149],1,character(10000149,{'触发辉映·星扩散':1}),'CN');
  assert.ok(aSw.some(r=>r.name==='一段星扩散伤害')&&!aSw.some(r=>r.reaction==='starSuper'));
  const aQSup=GICombat.attacks(chars[10000149],2,character(10000149,{}),'CN');
  assert.ok(aQSup.some(r=>r.name==='裁灭一段全部伤害')&&aQSup.some(r=>r.name==='裁灭全部伤害'));
  assert.ok(aQSup.some(r=>r.reaction==='starSuper')&&!aQSup.some(r=>r.reaction==='starSwirl'));
  const aQSw=GICombat.attacks(chars[10000149],2,character(10000149,{'触发辉映·星扩散':1}),'CN');
  assert.ok(aQSw.some(r=>r.reaction==='starSwirl')&&!aQSw.some(r=>r.reaction==='starSuper'));

  // Sandrone (10000133) Slot 0/1/2
  const s0Off=GICombat.attacks(chars[10000133],0,character(10000133,{}),'CN');
  assert.deepEqual(s0Off.map(r=>r.name),['重击扫射伤害','重击冷凝射线伤害','功率过载时伤害']);
  const s0Sup=GICombat.attacks(chars[10000133],0,character(10000133,{'触发辉映·星超导':1}),'CN');
  assert.deepEqual(s0Sup.map(r=>r.name),['重击扫射伤害','重击冷凝射线星超导伤害','功率过载时伤害']);
  const s1Sup=GICombat.attacks(chars[10000133],1,character(10000133,{'触发辉映·星超导':1}),'CN');
  assert.ok(s1Sup.some(r=>r.name==='棱晶弹伤害')&&s1Sup.some(r=>r.name==='棱晶弹星超导伤害')&&s1Sup.some(r=>r.name==='棱晶弹全部伤害'));
  const s2Sw=GICombat.attacks(chars[10000133],2,character(10000133,{'触发辉映·星扩散':1}),'CN');
  assert.ok(!s2Sw.some(r=>r.name==='聚能光束伤害')&&s2Sw.some(r=>r.name==='聚能光束星扩散伤害')&&s2Sw.some(r=>r.name==='事象数式·万理证毕全部伤害'));

  // Vesna (10000143)
  const vOff=GICombat.attacks(chars[10000143],1,character(10000143,{}),'CN');
  assert.ok(!vOff.some(r=>r.reaction)&&vOff.some(r=>r.name==='翔风剑三阶灵剑全部伤害'));
  const vSw=GICombat.attacks(chars[10000143],1,character(10000143,{'触发辉映·星扩散':1}),'CN');
  assert.ok(!vSw.some(r=>r.name==='翔风剑二阶灵剑伤害')&&vSw.some(r=>r.name==='翔风剑二阶灵剑星扩散伤害')&&vSw.some(r=>r.name==='翔风剑三阶灵剑全部伤害'));

  // Odette (10000150)
  const oOffCN=GICombat.attacks(chars[10000150],1,character(10000150,{}),'CN');
  assert.ok(oOffCN.some(r=>r.name==='拂羽舞步伤害')&&oOffCN.some(r=>r.name==='破晓终奏星超导伤害')&&!oOffCN.some(r=>r.reaction==='starSwirl'));
  const oSw=GICombat.attacks(chars[10000150],1,character(10000150,{'命座1':1,'命座4':1,'触发辉映·星扩散':1},4),'CN');
  assert.ok(!oSw.some(r=>r.name==='拂羽舞步伤害')&&oSw.some(r=>r.name==='拂羽舞步星扩散伤害')&&oSw.some(r=>r.name==='C1 · 星扩散')&&oSw.some(r=>r.name==='C4 · 星扩散'));
  assert.ok(GICombat.attacks(chars[10000150],2,character(10000150,{}),'CN').some(r=>r.name==='疾板·苍羽一梦全部伤害'));

  // Traveler-Cryo (10000005-2) Slot 2
  const tr0=GICombat.attacks(chars['10000005-2'],2,character('10000005-2',{'寒辉':0}),'CN');
  assert.equal(tr0.find(r=>r.parts&&r.name==='聚冰成锋全部伤害').parts[0].mult,3);
  const tr8=GICombat.attacks(chars['10000005-2'],2,character('10000005-2',{'寒辉':8,'触发辉映·星扩散':1}),'CN');
  assert.ok(!tr8.some(r=>r.name==='投矛单段伤害')&&tr8.some(r=>r.name==='星扩散投矛单段伤害'));
  assert.equal(tr8.find(r=>r.parts&&r.name==='聚冰成锋全部伤害').parts[0].mult,5);

  // Other multi-hit total rows
  assert.ok(GICombat.attacks(chars[10000114],2,character(10000114,{}),'CN').some(r=>r.name==='极恶技·灭全部伤害'));
  assert.ok(GICombat.attacks(chars[10000120],2,character(10000120,{'月兆·满辉':1}),'CN').some(r=>r.name==='旧仪·夜客致访全部伤害'));
  assert.ok(GICombat.attacks(chars[10000120],2,character(10000120,{'月兆·满辉':1}),'CN').some(r=>r.name==='雷霆交响全部伤害'));
  assert.ok(GICombat.attacks(chars[10000122],1,character(10000122,{}),'CN').some(r=>r.name==='幻戏全部伤害'));
  assert.ok(GICombat.attacks(chars[10000123],2,character(10000123,{}),'CN').some(r=>r.name==='白化法·如光流变全部伤害'));
  assert.ok(GICombat.attacks(chars[10000128],1,character(10000128,{}),'CN').some(r=>r.name==='四风将起全部伤害'));
  assert.ok(GICombat.attacks(chars[10000128],1,character(10000128,{}),'CN').some(r=>r.name==='苍噬全部伤害'));
  assert.ok(GICombat.attacks(chars[10000128],2,character(10000128,{}),'CN').some(r=>r.name==='我即朔风全部伤害'));
}

// Varka C1/C6/ally C4, Lohen C1/C4 cap 300, Nicole P[6], Valeriy ally C2, Traveler Cryo C6.
{
  const vk=character(10000128,{'双风 / 双同色 / 两者':2,'命座1':1,'命座6':1,'苍牙之誓':4},6);
  assert.equal(vk.cd,80);
  const wf=GICombat.attacks(chars[10000128],1,vk,'CN').find(r=>r.name.includes('四风将起'));
  approx(wf.factor,4.4);
  assert.deepEqual(party(128,{'4命':1,'扩散元素 1火 2水 3雷 4冰':4}),{anemo:20,cryo:20});
  const lh=character(10000129,{'争胜':300,'命座1':1,'命座4':1},4);
  assert.equal(lh.state.rivalry,300);
  const lhQ=GICombat.attacks(chars[10000129],2,lh,'CN')[0];
  approx(lhQ.factor,1+chars[10000129].talentdata[2].levelmultiplier[9].params[1]*300);
  const nic=character(10000131,{'魔导·秘仪':1});
  assert.equal(nic.state.hexProjection,1);
  assert.equal(party(131,{'魔导·秘仪':1,'队友攻击力':2000}).projectionFlat,6000);
  assert.equal(party(137,{'2命':1}).em,100);
  assert.equal(party(-2,{'6命':1,'寒辉':8}).stellar,40);
}

// Exaiphanes Blade R1 vs R5 & GIUpdate.flat elFlat on type==='other'.
{
  assert.deepEqual(weapon(11521,1,{'命中':1,'共鸣元素数':7}),{atk:16});
  assert.deepEqual(weapon(11521,5,{'命中':1,'共鸣元素数':7}),{atk:40,cd:42});
  const m={y:'10000133',z:90,ax:0,Q:10,as:10,at:10,ay:'',cx:'',cy:'',fx:{p:()=>{}},aj:()=>10};
  const B={bj:{h:()=>({h:(_,k)=>k==='element'?'electro':60})}};
  GIUpdate.restore(JSON.stringify({'party:10000137':{'攻斥':1}}));
  const stats=GIUpdate.prepare(m,B);
  const eFlat=GIUpdate.flat('electro','other',{bo:2000});
  assert.ok(stats.electroFlat>0&&eFlat===stats.electroFlat);
  GIUpdate.restore(null);
}

console.log('OK: 34 character records, 73 weapons, 14 sets, '+partySources.length+' team sources, '+checks+' skill rows.');
