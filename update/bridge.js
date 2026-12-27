// Adapter for the Flutter web build 7bef2ca. Keep dart2js names in this file.
const GIUpdate = (() => {
  const characters = {}, weapons = {}, artifacts = {}, choices = {};
  const element = {grass:'dendro',fire:'pyro',ice:'cryo',water:'hydro',electric:'electro',
    wind:'anemo',rock:'geo',physical:'physical'};
  const suggestions = {
    95:15513,99:13513,101:12513,102:14516,103:11516,104:15514,
    106:12514,107:14517,109:14518,111:14519,112:13514,
    114:11517,116:13515,119:14520,
    120:13516,122:14521,123:11518,125:14522,126:11519,
    128:12515,129:13517,130:15516,131:14523,133:12516,
    136:14525,140:14524,143:11522,147:12517,149:15517,150:11520
  };
  const levels=[1,10,20,30,40,50,60,70,80,90,95,100];
  function levelIndex(value){
    return levels.reduce((best,n,i)=>Math.abs(n-value)<Math.abs(levels[best]-value)?i:best,0);
  }
  // Elemental reaction level multipliers. The Flutter formulas use
  // half of this value as their unit (e.g. a 4x factor for Bloom).
  const reactionLevel={1:17.165606,10:34.143345,20:80.58478,30:136.29291,40:207.38205,
    50:323.6016,60:492.8849,70:765.64026,80:1077.4437,90:1446.8535,95:1561.468,100:1674.8092};
  function reactionBase(value){return reactionLevel[levels[levelIndex(value)]]/2}
  function defaultWeapon(id) {
    return id in GIValues.energy ? String(suggestions[Number(id)-10000000] || 11521) : '';
  }
  function extend(A, map, entries) {
    const fields = {...map.b,...entries};
    const keys = A.a([...new Set([...map.c,...Object.keys(entries)])],A.at(map.c));
    return new A.A(keys.length,fields,keys,map.$ti);
  }
  function character(text,A,B,t) {
    const ch=JSON.parse(text), id=ch.id;
    if(!(id in GIValues.energy))return;
    characters[id]=ch;
    const el=element[ch.element];
    const attrs={iconimage:new A.aE(ch.imageurl),splashimage:new A.aE(ch.imagelargeurl),
      element:el,wtype:ch.weapon,color:ch.rarity,en:ch.ENname,energy:GIValues.energy[id],
      tcolor:B.cb.h(0,el),spoiler:false,constype:GICombat.talentSlot(ch,3)||3};
    B.bj=extend(A,B.bj,{[id]:new A.A(10,attrs,B.aC,t.M)});
  }
  function weapon(text) {
    const item=JSON.parse(text);
    if(item.id in GIValues.weapons)weapons[item.id]=item;
  }
  function sets(text,A,B,t) {
    const rows=JSON.parse(text).data.filter(x=>Number(x.id)>=15037).sort((x,y)=>Number(x.id)-Number(y.id));
    const icons={}, names={}, menu=[];
    for(const item of rows){
      artifacts[item.id]=item;
      names[item.id]=item.id;
      icons[item.id]=new A.aE(item.imageurl);
      menu.push(new A.d6(item.ENname,B.wT.length+menu.length,item.id));
    }
    B.cm=extend(A,B.cm,icons);
    B.a6Q=extend(A,B.a6Q,names);
    B.wT=A.a([...B.wT,...menu],A.at(B.wT));
  }
  function weaponMenu(list,view,a,b,type){
    const items=Object.values(weapons).filter(w=>w.type===type||type==='diy');
    items.sort((x,y)=>y.rarity-x.rarity||x.id-y.id);
    list.unshift(...items.map(w=>view.b5(b,a,w.ENname,w.id)));
  }
  const locale=(A,ctx)=>({zh:'CN',ja:'JP'})[A.cj(ctx).slice(0,2)]||'EN';
  function label(id,A,ctx){
    const key=String(id).replace(/^party:|^@/,'');
    if(key==='moonsign')return GICombat.translate('非月兆角色 E/Q 后20秒',locale(A,ctx));
    if(key==='polestar')return GICombat.translate('极星辉域',locale(A,ctx));
    const data=artifacts[key]||weapons[key]||GIValues.party[key]||characters[key];
    const lang=locale(A,ctx);
    return (data?.[(lang==='JP'?'JA':lang)+'name']||key)+
      (/^party:|^@/.test(id)?GIParty.requirement(id):'');
  }

  let active={}, groups=[], lastCharacter;
  // Simulated triggers belong to the current build. Explicit restores below
  // are authoritative, even when the save selects another character.
  const resetOnSwitch=new Set(['reaction','party:polestar','party:moonsign','10000109','party:10000109',
    '10000005-2','10000007-2','party:10000129','party:10000120','party:10000148','party:10000132',
    'party:10000127','party:10000137','party:10000140','10000140','10000114','party:10000114','party:10000095',
    '15041','15042','15043','party:15041','party:15042']);
  function prepare(model,B) {
    const id=model.y, ch=characters[id];
    if(lastCharacter&&lastCharacter!==id){
      for(const source of resetOnSwitch)delete choices[source];
      delete choices['10000136']?.['末次引爆·消耗信标'];
      delete choices['10000119']?.['命座1'];
      delete choices['10000119']?.['命座1·本次月绽放治疗'];
    }
    lastCharacter=id;
    const state={id,moonsignBearer:!!ch?.talentdata.some(t=>t.CNname?.startsWith('月兆祝赐')),
      level:model.z,cons:model.ax,levels:[model.Q,model.as,model.at],
      element:B.bj.h(0,id)?.h(0,'element'),
      energy:B.bj.h(0,id)?.h(0,'energy')??100};
    const stats={atk:0,hp:0,def:0,em:0,er:0,cr:0,cd:0,heal:0,superconduct:0,
      bloom:0,hyperBloom:0,burgeon:0,electroCharged:0,bloomFlat:0,swirl:0,swirlFlat:0,vapeMelt:0,state,
      innate:{hp:0,def:0,cr:0,cd:0,em:0},
      healthAttack(hp){
        const bonus=Math.min(this.hpToAtkCap||0,Math.max(0,hp-40000)/1000*(this.hpToAtk||0));
        if(bonus)groups.find(g=>g.gains.hpToAtk).gains.atk=bonus;
        return bonus;
      }};
    groups=[];
    function group(source, apply, probeFn){
      const options=[], selected=choices[source]??={};
      // Probes must start with the kinds present before this source ran.
      const {moonlights,silkenEM}=state;
      if(source==='10000114'&&(!selected['七相一闪']||!selected['命座2']))
        delete selected['极恶技·尽后12.5秒'];
      if(source==='10000109'&&!selected['梦浮'])delete selected['廓然梦生·下次周期命中'];
      // Exiting a stance ends this cast. Losing Radiance only suspends it.
      if(source==='10000147'&&selected['施放爆发']&&
          (!selected['护持之志 / 荡除之志']||selected['命座2·清扫御令']))selected['施放爆发']=0;
      if(source==='party:10000147'&&selected['护持之志']===0&&selected['爆发'])selected['爆发']=0;
      const choose=(name,max,initial=0,min=0)=>{
        const value=Math.max(min,Math.min(max,selected[name]??initial));
        options.push({name,value,max,min,init:initial,change:(n=value===max?min:value+1)=>{
          // Freeze the enemy's prior state before changing a legacy combined switch.
          if(source==='reaction'&&name==='触发辉映·星超导')selected['极星辉域内']??=value;
          selected[name]=Math.max(min,Math.min(max,Math.round(n)));
          if(source==='10000147'&&name==='护持之志 / 荡除之志'&&selected[name]!==value)
            selected['施放爆发']=0;
          // Changing C6 preserves the number of complete Catalog bonuses.
          if(selected[name]!==value){
            if(source==='party:10000130'&&name==='6命'&&selected['层数']>0)
              selected['层数']=selected[name]?2:1;
            if(source==='10000130'&&name==='命座6'&&selected['命座1·历览编录']>0){
              const units=selected['命座1·历览编录']/(value?2:1);
              if(Number.isInteger(units))selected['命座1·历览编录']=units*(selected[name]?2:1);
            }
          }
        }});
        return value;
      };
      const gains={};
      const add=(keys,n)=>{
        for(const k of keys.split(' ')){
          stats[k]=(stats[k]||0)+n;
          if(n)gains[k]=(gains[k]||0)+n;
        }
      };
      const runProbe=(overrides={},extraArg)=>{
        const g={}, names=[], seen=new Set();
        const st={...state,moonlights,silkenEM,levels:[...state.levels]};
        if(source==='party:polestar'||source==='reaction'){
          st.polarConfigured=st.radianceSwirlConfigured=false;
          st.polarActive=st.radianceSwirl=st.enemyInField=false;
        }
        const pChoose=(name,max,initial=0,min=0)=>{
          if(!seen.has(name)){seen.add(name);names.push(name);}
          const raw=Object.hasOwn(overrides,name)?overrides[name]:(selected[name]??initial);
          return Math.max(min,Math.min(max,raw));
        };
        const pAdd=(keys,n)=>{
          for(const k of keys.split(' '))if(n)g[k]=(g[k]||0)+n;
        };
        if(probeFn)probeFn(st,pChoose,pAdd,extraArg);
        return {gains:g,names};
      };
      apply(choose,add);
      groups.push({
        source,options,gains,selected,
        probe:(overrides,extraArg)=>runProbe(overrides,extraArg).gains,
        probeNames:(extraArg)=>runProbe({},extraArg).names
      });
    }
    if(['cryo','electro','anemo','diy'].includes(state.element)){
      // The field is presented in one place only. Also accept the party form in an imported build.
      const field=choices['party:polestar'];
      if(state.element!=='anemo'&&field?.['启用']){
        const rx=choices.reaction??={};
        rx['极星辉域内']??=1;
        rx['极星辉域层数']??=field['极星辉域层数']??0;
      }
      const applyReaction=(st,choose,add)=>{
        if(['cryo','electro','diy'].includes(st.element))GICombat.polestar(st,choose,add);
        if(['cryo','anemo','diy'].includes(st.element))GICombat.stellarSwirl(st,choose);
      };
      group('reaction',(choose,add)=>applyReaction(state,choose,add),applyReaction);
    }
    // Skill levels must be resolved before character formulas read talent parameters.
    if(id!=='10000114'){
      const mentor=(st,choose,add)=>GIParty.apply(114,st,choose,add);
      group('party:10000114',(choose,add)=>mentor(state,choose,add),mentor);
    }
    if(ch){
      const row=ch.leveldata.find(r=>r.level===String(model.z));
      if(row){
        // ATK% and energy recharge are already read by Flutter.
        stats.innate.hp=100*(row.hp_percent||0);
        stats.innate.def=100*(row.defense_percent||0);
        stats.innate.em=row.element_mastery||0;
        stats.innate.cr=100*((row.critical??.05)-.05);
        stats.innate.cd=100*((row.critical_hurt??.5)-.5);
        stats.heal=100*(row.heal_add||0);
        // Personal Radiance is resolved above, before the innate element bonus.
        for(const [key,el] of Object.entries(element))stats[el]=(stats[el]||0)+100*(row[key+'_add_hurt']||0);
      }
      group(id,(choose,add)=>GICombat.configure(ch,state,choose,add),
        (st,choose,add,consOverride)=>{
          if(consOverride!==undefined)st.cons=consOverride;
          GICombat.configure(ch,st,choose,add);
        });
    }
    if(model.ay in GIValues.weapons)
      group(model.ay,(choose,add)=>GIEquipment.weapon(model.ay,model.CW,state,choose,add),
        (st,choose,add)=>GIEquipment.weapon(model.ay,model.CW,st,choose,add));
    for(const set of new Set([model.cx,model.cy]))if(artifacts[set]){
      const isFour=model.cx===model.cy;
      group(set,(choose,add)=>GIEquipment.artifact(set,isFour,choose,add,state),
        (st,choose,add,four)=>GIEquipment.artifact(set,four??isFour,choose,add,st));
    }
    const partyCodes=Object.fromEntries(GIParty.groups.flatMap(([,codes])=>codes.map(c=>[GIParty.toId(c),c])));
    GIParty.configure(model,state,(source,apply)=>{
      if(source==='party:10000114')return; // already applied above
      const code=source.startsWith('party:')?partyCodes[source.slice(6)]:undefined;
      group(source,apply,code!==undefined?(st,choose,add)=>GIParty.apply(code,st,choose,add):undefined);
    });
    // The original resistance table is reset at the start of every calculation.
    for(const [el,key] of Object.entries({physical:'c8',pyro:'bt',hydro:'bh',cryo:'cg',electro:'bD',geo:'ch',anemo:'ct',dendro:'cs'})){
      const shred=stats[el+'Shred'];
      if(shred)model.fx.p(0,B[key],model.aj(B[key])-shred);
    }
    active=stats;
    return stats;
  }
  // Exclude only verified source/receiver pairs. The displayed ATK and
  // direct damage readers keep the entire grant, including both fixed 300s.
  function conversionAtk(s,atk,receiver){
    if(receiver==='nicoleGift')return atk-(s.atkGrants?.bennettBurst?.amount||0);
    if(receiver==='ineffaReconstruction')return atk-(s.atkGrants?.nicoleSkill?.amount||0);
    return atk;
  }
  function bonuses($,v){
    const s=v.state;
    const group=groups.find(g=>g.source===s.id);
    function gain(key,n){
      if(!n||!group)return;
      group.gains[key]=(group.gains[key]||0)+n;
    }
    // Both native Nahida C2 (Bloom) controls write fU. It also applies
    // to Lunar-Bloom independently of Lauma's Moonsign.
    if($.fU){
      v.lunarBloomCR=(v.lunarBloomCR||0)+10;
      v.lunarBloomCD=(v.lunarBloomCD||0)+20;
    }
    if(s.flashBoost)s.flashPaid=.7*($.ag||0);
    if(s.code===131)s.giftPaid=GIParty.nicoleGrant(s.gift,s.c2,
      conversionAtk(s,$.bo,'nicoleGift'),s.giftScale,s.giftCap);
    const gift=s.giftPaid?.total??(s.gift?Math.min(s.giftCap,$.bo*s.giftScale):0);
    const flatAtk=gift+(s.moonBuff===1?$.as*.01:0)+(s.songHeal?$.as*.008:0);
    if(flatAtk){$.bo+=flatAtk;$.b8E+=flatAtk;gain('flatAtk',flatAtk)}
    if(s.moonBuff===3){$.cu+=$.as*.01;$.b8F+=$.as*.01;gain('flatDef',$.as*.01)}
    const cap=s.code===116?Infinity:s.code===120&&s.c4?220:160;
    const emBasis=s.code===116?conversionAtk(s,$.bo,'ineffaReconstruction'):$.bo;
    const em=Math.min(cap,emBasis*(v.atkToEM||0))+$.cu*(v.defToEM||0)+(s.moonBuff===2?$.as*.0035:0);
    if(em){
      $.ap+=em; $.bj3+=em;
      gain('em',em);
    }
    if(s.command){
      const n=s.command*$.bo;
      v.electroFlat=(v.electroFlat||0)+n;gain('electroFlat',n);
    }
    if(s.commandStarSuper){
      const n=s.commandStarSuper*$.bo;
      v.starSuperElectroFlat=(v.starSuperElectroFlat||0)+n;
      gain('starSuperElectroFlat',n);
    }
    if(s.chorusDanica){
      const n=s.chorusDanica*$.bo;
      v.starSuperFlat=(v.starSuperFlat||0)+n;
      gain('starSuperFlat',n);
    }
    if(s.code===147&&s.c6&&s.service===1){
      const n=Math.min(40,$.bo*.01);
      v.starSuper=(v.starSuper||0)+n;
      gain('starSuper',n);
    }
    if(s.hexProjection)v.projectionFlat=(v.projectionFlat||0)+3*$.bo;
    if(s.chorus){
      const [keys,n]=GIParty.songBonus($.as,s.vortex);
      for(const k of keys.split(' ')){
        v[k]=(v[k]||0)+n;
        gain(k,n);
      }
    }
    if(s.songGeo){
      const n=s.songGeo*$.ap;
      v.geoFlat=(v.geoFlat||0)+n;gain('geoFlat',n);
    }
    // Only now are both precomputed ally grants and panel-based owner grants
    // available. Keep the raw totals for the panel and classify by origin.
    v.taggedFlat={};
    for(const {source,gains} of groups){
      const id=source.replace(/^party:/,'');
      const keys=id==='10000140'?['hydro','cryo']:id==='10000127'?['geo']:id==='10000137'?['electro']:[];
      for(const el of keys)if(gains[el+'Flat'])
        v.taggedFlat[el]=(v.taggedFlat[el]||0)+gains[el+'Flat'];
    }
    if(s.guidance)v.hitFlat=(v.hitFlat||0)+.7*$.bo;
    // Take one snapshot before granting the share. It is never a saved input.
    if(s.dream&&s.dreamPaid==null){
      s.dreamPaid=GIParty.dreamShare($.ap,s.dreamExcluded);
      $.ap+=s.dreamPaid;$.bj3+=s.dreamPaid;gain('em',s.dreamPaid);
    }
    if(s.swirl){v.swirl+=s.swirl*$.ap;v.starSwirl=(v.starSwirl||0)+s.starSwirl*$.ap}
    if(s.code===109&&group){
      // A fresh mark snapshots Mizuki's EM. Old saves have no snapshot yet.
      if(s.swirlMark){
        const markEM=group.selected.markEM??=$.ap;
        v.swirlFlat+=11*markEM;
        v.anemoReactionSwirlFlat=(v.anemoReactionSwirlFlat||0)+5.5*markEM;
      }else delete group.selected.markEM;
    }
    if(s.hymn)v.bloomFlat+=s.hymnBloom*$.ap;
    if(s.conduction){
      const n=Math.min(50,$.bo*.025);
      v.lunarCharged=(v.lunarCharged||0)+n;gain('lunarCharged',n);
    }
    if(s.code===95&&s.care){
      v.burstCR=(v.burstCR||0)+Math.min(20,$.as*.0004);
      v.burstCD=(v.burstCD||0)+Math.min(110,$.as*.0022);
    }
    if(s.code===148&&s.a4){const n=Math.min(70,$.eh*.35);$.FG+=n;$.fR+=n}
    if(s.burning)$.cd+=Math.min(36,$.bo*.015);
    if(s.code===119&&s.a4)$.FG+=Math.min(32,$.ap*.04);
    if(s.code===128&&s.a1&&s.convert!=='anemo'){
      const n=Math.min(25,$.bo*.01);
      $.T1+=n;
      $[{pyro:'p9',hydro:'kn',cryo:'b2Z',electro:'rL'}[s.convert]]+=n;
    }
    const all=(v.elemental||0)+Math.min(v.defToElementCap||0,$.cu/1000*(v.defToElement||0));
    for(const [el,key] of Object.entries({pyro:'p9',hydro:'kn',cryo:'b2Z',electro:'rL',geo:'T2',anemo:'T1',dendro:'b3_'}))
      $[key]+=all+(v[el]||0);
    $.eW+=(v.normal||0)+Math.min(v.hpToNormalCap||0,$.as/1000*(v.hpToNormal||0));
    $.vq+=v.charged||0;
    $.ahR+=v.plunge||0;
    $.FG+=v.skill||0;
    $.fR+=v.burst||0;
    $.cd+=(v.damage||0)+Math.min(v.atkToDamageCap||0,$.bo/1000*(v.atkToDamage||0));
    s.atk=$.bo;s.hp=$.as;s.def=$.cu;s.em=$.ap;s.er=$.eh;
    if(s.gleamSelf)v.lunar=(v.lunar||0)+GIParty.gleamBonus(s.element,s);
  }
  // Add each extra source to the original panel and its stacked bar. Keep the
  // weapon substat and character ascension separate from conditional effects.
  function breakdown(out,view,key,base,ctx,A,B,bar){
    function part(name,color,n){
      if(!n)return;
      const value=base?n*base/100:n;
      const pct=base?'%('+Number(n.toFixed(2))+')':'';
      out.push(bar?view[bar](color,value):view.v(color,name+pct,String(Number(value.toFixed(2)))));
    }
    if(key==='em')part(A.b('baseEM'),B.n,active.innate.em);
    for(const {source,gains} of groups){
      const value=gains[key]||0;
      const flat=key==='atk'?gains.flatAtk:key==='def'?gains.flatDef:0;
      if(!value&&!flat)continue;
      const color=source.startsWith('party:')?B.W:weapons[source]?B.x:artifacts[source]?B.aw:B.n;
      const text=label(source,A,ctx);
      if(value)part(text,color,value);
      if(flat)out.push(bar?view[bar](color,flat):view.v(color,text,String(Number(flat.toFixed(1)))));
    }
  }
  const ignoreDef=()=>active.ignoreDef||0;
  function nascentBloom(){
    const s=active.state;
    return s?.bloomCrit||(s?.code===119&&s.moon===1);
  }
  // Ordinary Bloom, Hyperbloom and Burgeon share 100% CRIT DMG.
  const bloomCrit=$=>($.fU ? .20 : 0)+(nascentBloom() ? .15 : 0);
  function crit(el,type,stat){return (active[el+stat]||0)+(active[type+stat]||0)}
  function flat(el,type,$){
    const elFlat=active[el+'Flat']||0;
    if(!['normal','charged','plunge','skill','burst'].includes(type))
      return elFlat-(active.taggedFlat?.[el]||0);
    return elFlat+(active[type+'Flat']||0)+(active.hitFlat||0)+
      (type==='normal'?(active.normalFlatAtk||0)*$.bo/100:0)+
      (['normal','charged','plunge'].includes(type)?active.basicFlat||0:0);
  }

  // Native Flutter widget helpers matching the original app styling.
  const headerStyle=(A,B)=>A.j(null,null,B.c,null,null,null,null,null,null,null,null,15,null,null,null,null,1.1,!0,null,null,null,null,null,null,null,null);
  const sectionHeader=(title,A,B,t)=>A.r(A.a([A.a2(title,headerStyle(A,B))],t.p),B.e,B.h,B.d);
  function palette(el,B){
    return ({
      pyro:[B.bs,B.n],hydro:[B.bb,B.z],cryo:[B.bb,B.z],electro:[B.bC,B.G],
      geo:[B.fr,B.ae],anemo:[B.fk,B.at],dendro:[B.jG,B.dd]
    })[el]||[B.h5,B.ai];
  }
  function nativeSel(el,B){
    return ({pyro:B.n,hydro:B.x,cryo:B.x,electro:B.G,geo:B.ae,anemo:B.at,dendro:B.S})[el]||B.x;
  }
  function artifactPalette(id,B){
    return ({
      15037:[B.fr,B.af],15038:[B.bC,B.a1],15039:[B.bC,B.a1],15040:[B.bb,B.z],
      15041:[B.bb,B.x],15042:[B.bb,B.c6],15043:[B.bC,B.a1],15044:[B.bs,B.n],
      15045:[B.fk,B.at],15046:[B.bC,B.a1],15047:[B.fk,B.at],15048:[B.bb,B.x],
      15049:[B.bb,B.z],15050:[B.fn,B.dG]
    })[String(id)]||[B.h5,B.ai];
  }
  function weaponPalette(id,B){
    return ({
      11516:[B.fr,B.ae],11518:[B.bs,B.n],12517:[B.bC,B.G],
      13514:[B.bb,B.c6],13515:[B.bC,B.G],14517:[B.bb,B.c6],
      14520:[B.jG,B.dd],14523:[B.im,B.lc],14524:[B.bb,B.z],
      15437:[B.fk,B.at],15516:[B.fr,B.ae]
    })[String(id)]||[B.bb,B.c6];
  }
  function filterChip(text,tip,bg,selColor,selected,onTap,A,B,$){
    const cb=onTap?new A.amY(null):null;
    if(cb)cb.$1=()=>{onTap();$.mm().q()};
    const chipLabel=A.d(text,null,null,null,null,null,null,null,null,null,null,null,null);
    return A.D(bg,A.C(chipLabel,tip||text,false),cb,selected,selColor);
  }
  function choiceChip(text,selected,onTap,A,$){
    const cb=new A.amY(null);
    cb.$1=()=>{onTap();$.mm().q()};
    return A.a5(A.d(text,null,null,null,null,null,null,null,null,null,null,null,null),cb,selected,null);
  }
  function dropdown(lbl,items,value,onChange,A,B,t,$,width=54){
    const cb=new A.aNS(null);
    cb.$1=n=>{if(n!=null){onChange(n);$.mm().q()}};
    const menu=A.a(items.map(([v,text])=>
      A.aj(A.d(text,null,null,null,null,null,null,null,A.j(null,null,null,null,null,null,null,null,null,null,null,15,null,null,null,null,null,!0,null,null,null,null,null,null,null,null),null,null,null,null),v,t.S)
    ),t.sd);
    const btn=A.q(null,A.h1(null,20,false,menu,cb,value,t.S),B.k,null,null,null,null,null,null,null,null,null,null,width);
    return A.r(A.a([A.a2(lbl+':',headerStyle(A,B)),A.e(null,null,6),btn],t.p),B.e,B.y,B.eq);
  }
  function sliderRow(text,value,min,max,activeColor,inactiveColor,onChange,A,B,t,$,divisions=max-min){
    const cb=new A.asi(null);
    cb.$1=n=>{onChange(n);$.mm().q()};
    const row=A.bp(A.r(A.a([
      A.a2(text+': '+value,headerStyle(A,B)),
      A.dk(activeColor,divisions,inactiveColor,String(value),max,min,cb,value)
    ],t.p),B.e,B.y,B.d),B.D);
    return A.q(B.q,row,B.k,null,null,null,null,null,null,null,null,null,null,Infinity);
  }
  function diffGains(a,b){
    const out={};
    for(const k of new Set([...Object.keys(a||{}),...Object.keys(b||{})])){
      const d=(a?.[k]||0)-(b?.[k]||0);
      if(Math.abs(d)>1e-9)out[k]=d;
    }
    return out;
  }
  function parseChoices(name,min,max,lang){
    const tr=GICombat.translate(name,lang);
    if(name==='队友命座')return {title:tr,items:Array.from({length:max-min+1},(_,i)=>[min+i,'C'+(min+i)])};
    if(name==='队友精炼')return {title:tr,items:Array.from({length:max-min+1},(_,i)=>[min+i,'R'+(min+i)])};
    if(name==='冰晶命中 / 星烁')return {title:tr,items:Array.from({length:max},(_,i)=>[i+1,String(i+1)])};
    if(name==='双风 / 双同色 / 两者')return {
      title:'',
      items:lang==='CN'?[[1,'双风/双同色'],[2,'两者']]:
        lang==='JP'?[[1,'風2人か同元素2人'],[2,'両方']]:[[1,'2 Anemo or 2 alike'],[2,'both']]
    };
    const numMatches=[...tr.matchAll(/(\d+)\s*([^/\d]+?)(?=\s*(?:\/\s*)?\d|$)/g)];
    if(numMatches.length>=2){
      const nums=numMatches.map(m=>Number(m[1]));
      const fromZero=nums.length===max+1&&nums.every((n,i)=>n===i);
      const fromOne=nums.length===max&&nums.every((n,i)=>n===i+1);
      if(fromZero||fromOne){
        const prefix=tr.slice(0,numMatches[0].index).trim();
        return {title:prefix,items:numMatches.map(m=>[Number(m[1]),m[2].trim()])};
      }
    }
    if(tr.includes('/')){
      const parts=tr.split(/\s*\/\s*/);
      if(parts.length===max+1&&/\s0$/.test(parts[0])){
        return {title:parts[0].replace(/\s0$/,'').trim(),items:[[0,'0'],...parts.slice(1).map((p,i)=>[i+1,p])]};
      }
      if(parts.length===max){
        const first=parts[0];
        if(first.includes('·')){
          const idx=first.indexOf('·');
          return {title:first.slice(0,idx).trim(),items:[[1,first.slice(idx+1).trim()],...parts.slice(1).map((p,i)=>[i+2,p])]};
        }
        if(max===3&&first.includes(' ')){
          const idx=first.indexOf(' ');
          return {title:first.slice(0,idx).trim(),items:[[1,first.slice(idx+1).trim()],...parts.slice(1).map((p,i)=>[i+2,p])]};
        }
        return {title:'',items:parts.map((p,i)=>[i+1,p])};
      }
    }
    const start=Math.max(1,min);
    return {title:tr,items:Array.from({length:max-start+1},(_,i)=>[start+i,String(start+i)])};
  }

  function optionDeltaText(grp,opt,zeroMap,maxMap,isMode,lang){
    if(opt.name==='队友命座'||opt.name==='队友精炼')return {text:'',perStack:false};
    if(opt.value>opt.min){
      const d=diffGains(grp.probe(),grp.probe({[opt.name]:opt.min}));
      return {text:GICombat.summary(d,lang),perStack:false};
    }
    if(opt.max===1){
      let d=diffGains(grp.probe({[opt.name]:1}),grp.probe({[opt.name]:0}));
      if(!Object.keys(d).length)
        d=diffGains(grp.probe({...maxMap,[opt.name]:1}),grp.probe({...maxMap,[opt.name]:0}));
      return {text:GICombat.summary(d,lang),perStack:false};
    }
    if(!isMode){
      let d=diffGains(grp.probe({[opt.name]:opt.min+1}),grp.probe({[opt.name]:opt.min}));
      if(!Object.keys(d).length)
        d=diffGains(grp.probe({...maxMap,[opt.name]:opt.min+1}),grp.probe({...maxMap,[opt.name]:opt.min}));
      return {text:GICombat.summary(d,lang),perStack:true};
    }
    return {text:'',perStack:false};
  }

  function discreteBlock(grp,opt,zeroMap,maxMap,bg,sel,tip,headingOverride,prefix,A,B,t,$,lang,centered=false){
    const parsed=parseChoices(opt.name,opt.min,opt.max,lang);
    const isNamedMode=parsed.items.some(([,lbl])=>!/^\d+$/.test(lbl));
    const isFixedMeta=opt.name==='队友命座'||opt.name==='队友精炼';
    const isMode=isNamedMode||isFixedMeta;
    const activeItem=parsed.items.find(([v])=>v===opt.value);
    const {text:deltaText,perStack}=optionDeltaText(grp,opt,zeroMap,maxMap,isMode,lang);
    const heading=headingOverride??(parsed.title||GICombat.translate(opt.name,lang));
    let chipText=prefix?prefix+': ':'';
    if(isFixedMeta){
      chipText+=heading+': '+(activeItem?activeItem[1]:String(opt.value));
    }else if(headingOverride!==undefined){
      chipText+=heading+': '+(deltaText?(perStack?GICombat.translate('每层',lang)+' '+deltaText:deltaText):GICombat.translate(opt.name,lang));
    }else{
      chipText+=heading;
      if(activeItem&&isNamedMode)chipText+=': '+activeItem[1]+(deltaText?' ('+deltaText+')':'');
      else if(deltaText)chipText+=': '+(perStack?GICombat.translate('每层',lang)+' '+deltaText:deltaText);
      else if(opt.value>opt.min)chipText+=' '+opt.value+'/'+opt.max;
    }
    const includesMin=parsed.items.some(([v])=>v===opt.min);
    const headerSelected=isFixedMeta?opt.value>opt.min:opt.value>opt.min;
    const headerTap=isFixedMeta?()=>opt.change(opt.value>=opt.max?opt.min:opt.value+1):
      ()=>opt.change(opt.value>opt.min?opt.min:(isMode?opt.min+1:opt.max));
    const header=filterChip(chipText,tip,bg,sel,headerSelected,headerTap,A,B,$);
    const choicesRow=A.G(centered?B.be:B.l,A.a(parsed.items.map(([v,lbl])=>
      choiceChip(lbl,opt.value===v,()=>opt.change(includesMin?v:(opt.value===v?opt.min:v)),A,$)
    ),t.p),centered?B.aK:B.m,10,10);
    return A.u(A.a([header,A.e(null,10,null),choicesRow],t.p),centered?B.e:B.T,B.h,B.d);
  }

  // Reuse the original FilterChip, ChoiceChip, Wrap, Slider and Alignment widgets.
  function options(out,A,B,t,$,ctx,section){
    if(!groups.length)return;
    const lang=locale(A,ctx);
    if($.fU&&(section==='party'||section==='constellation'&&$.l==='10000073')){
      const note=lang==='CN'?'纳西妲 C2 · 月绽放暴率 +10% / 暴伤 +20%':
        lang==='JP'?'ナヒーダ 2凸 · 月開花 会心率 +10% / 会心ダメージ +20%':
        'Nahida C2 · Lunar-Bloom CR +10% / CD +20%';
      out.push(A.a2(note,headerStyle(A,B)));
    }
    if(section==='reaction'){
      const rGrp=groups.find(g=>g.source==='reaction');
      if(!rGrp)return;
      const s=active.state, tr=key=>GICombat.translate(key,lang);
      const option=key=>rGrp.options.find(o=>o.name===key);
      const light=(key,can,lit,bg,color)=>{
        const o=option(key);
        if(!o)return;
        const paused=can&&o.value&&!lit;
        const text=tr(key)+(paused?' · '+tr('星超导优先，暂不生效'):'');
        const tip=!can?tr('此角色无对应辉映资格'):key==='触发辉映·星超导'?
          GICombat.summary({cryo:s.polar?28+s.polar:20,electro:s.polar?28+s.polar:20},lang):text;
        out.push(filterChip(text,tip,can?bg:null,color,!!lit,can?()=>o.change():null,A,B,$));
      };
      light('触发辉映·星超导',s.canSuper,s.polarActive,B.bb,B.z);
      light('触发辉映·星扩散',s.canSwirl,s.radianceSwirl,B.fk,B.at);
      if(!s.canSuper&&!s.canSwirl)out.push(A.a2(tr('此角色无对应辉映资格'),null));
      const field=option('极星辉域内');
      if(field){
        const label=tr('敌人在极星辉域内')+' · '+GICombat.summary({physicalShred:40},lang);
        const chip=filterChip(label,label,null,B.z,s.enemyInField,()=>field.change(),A,B,$);
        out.push(A.G(B.be,A.a([chip],t.p),B.aK,10,10));
      }
      const polarSlider=option('极星辉域层数');
      if(polarSlider&&(s.enemyInField||s.polarActive)){
        out.push(sliderRow(GICombat.translate(polarSlider.name,lang),polarSlider.value,polarSlider.min,polarSlider.max,B.z,B.bb,n=>polarSlider.change(n),A,B,t,$));
      }
      return;
    }
    if(section==='party'){
      const grpBySource=Object.fromEntries(groups.map(g=>[g.source,g]));
      const setOpt=(grp,key,val,min=0,max=15)=>{
        const o=grp.options.find(x=>x.name===key);
        if(o)o.change(val);
        else grp.selected[key]=Math.max(min,Math.min(max,Math.round(val)));
      };
      const getVal=(grp,key,init=0)=>{
        const o=grp.options.find(x=>x.name===key);
        return o?o.value:(grp.selected[key]??init);
      };
      for(const [kind,codes] of GIParty.groups){
        const isWeapon=kind==='weapon';
        const isArtifact=kind==='artifact';
        const blockNodes=[];
        for(const code of codes){
          const key=GIParty.toId(code);
          const grp=grpBySource['party:'+key];
          const spec=GIParty.specs[code];
          if(!grp||!spec)continue;
          const [bg,sel]=isArtifact?artifactPalette(key,B):isWeapon?weaponPalette(key,B):
            palette(GIParty.elements[code]||element[characters[key]?.element],B);
          const rawName=label(key,A,ctx);
          const inline=[], sliders=[];
          for(const ctrl of spec.controls){
            if(ctrl.drop){
              if(ctrl.showWhen&&!ctrl.showWhen(grp.selected))continue;
              const items=ctrl.items?ctrl.items.map(([v,tk])=>[v,GICombat.translate(tk,lang)]):
                Array.from({length:ctrl.max-ctrl.min+1},(_,i)=>[ctrl.min+i,String(ctrl.min+i)]);
              const cur=getVal(grp,ctrl.drop,ctrl.init??ctrl.min??0);
              const mn=ctrl.items?Math.min(...ctrl.items.map(x=>x[0])):ctrl.min;
              const mx=ctrl.items?Math.max(...ctrl.items.map(x=>x[0])):ctrl.max;
              inline.push(dropdown(GICombat.translate(ctrl.label,lang),items,cur,n=>setOpt(grp,ctrl.drop,n,mn,mx),A,B,t,$,ctrl.width||54));
              continue;
            }
            const cur=code===131&&ctrl.key==='战技'?active.state.partyNicole?.mode||0:getVal(grp,ctrl.key,0);
            const activeMode=ctrl.mode!==undefined?ctrl.mode:1;
            const isSel=(ctrl.mode!==undefined?cur===ctrl.mode:cur>0)&&
              (!(ctrl.key==='夜魂加持状态'&&ctrl.autoOn)||getVal(grp,ctrl.autoOn,0)>0);
            const baseOverrides=ctrl.probeWith?{...ctrl.probeWith}:{};
            const onGains=grp.probe({...baseOverrides,[ctrl.key]:activeMode});
            const offGains=grp.probe({...baseOverrides,[ctrl.key]:0});
            const delta=diffGains(onGains,offGains);
            const detail=code==='moonsign'&&getVal(grp,'最后触发')===8&&active.state.moonsignBearer?
              GICombat.translate('月兆角色本人无法触发',lang):ctrl.detail?GICombat.translate(ctrl.detail,lang):
              ([GICombat.summary(delta,lang),ctrl.extra?GICombat.translate(ctrl.extra,lang):''].filter(Boolean).join(' · ')||
                (ctrl.fallback?GICombat.translate(ctrl.fallback,lang):''));
            const title=ctrl.label?GICombat.translate(ctrl.label,lang):
              ctrl.tag?rawName+'('+GICombat.translate(ctrl.tag,lang)+')':rawName;
            const chipText=detail?title+': '+detail:title;
            const tap=()=>{
              const next=ctrl.mode!==undefined?(cur===ctrl.mode?0:ctrl.mode):(cur>0?0:1);
              if(code===131&&ctrl.key==='战技'&&next===1)setOpt(grp,'6命·全队升变',0);
              setOpt(grp,ctrl.key,next,0,ctrl.mode!==undefined?Math.max(2,ctrl.mode):1);
              if(next>0&&ctrl.autoOn)setOpt(grp,ctrl.autoOn,1,0,1);
              if(next===0&&ctrl.autoOff)setOpt(grp,ctrl.autoOff,0,0,1);
            };
            inline.push(filterChip(chipText,'',bg,sel,isSel,tap,A,B,$));
          }
          for(const sl of spec.sliders||[]){
            if(sl.showWhen&&!sl.showWhen(grp.selected))continue;
            const cur=getVal(grp,sl.key,sl.init);
            sliders.push(sliderRow(GICombat.translate(sl.label,lang),cur,sl.min,sl.max,sel,bg,n=>setOpt(grp,sl.key,n,sl.min,sl.max),A,B,t,$));
          }
          blockNodes.push(A.G(B.be,A.a(inline,t.p),B.aK,10,10));
          for(const sNode of sliders){
            blockNodes.push(A.e(null,6,null));
            blockNodes.push(sNode);
          }
          blockNodes.push(A.e(null,10,null));
        }
        if(!blockNodes.length)continue;
        if(kind==='character'){
          out.push(sectionHeader(A.b('Character Buffs'),A,B,t));
          out.push(A.e(null,10,null));
        }else if(kind==='weapon'){
          out.push(sectionHeader(A.b('Weapon Buffs'),A,B,t));
          out.push(A.e(null,10,null));
        }
        for(const n of blockNodes)out.push(n);
      }
      return;
    }

    for(const grp of groups){
      const {source,options}=grp;
      if(source==='reaction')continue;
      const kind=source.startsWith('party')?'party':artifacts[source]?'artifact':weapons[source]?'weapon':'character';
      const wantChar=section==='character'||section==='constellation';
      if(wantChar?kind!=='character':section!==kind)continue;
      const zeroMap=Object.fromEntries(options.map(o=>[o.name,o.min]));
      const maxMap=Object.fromEntries(options.map(o=>[o.name,o.max]));

      if(section==='artifact'){
        const prefix2=A.b('2 set'), prefix4=A.b('4 set');
        const [bg,sel]=artifactPalette(source,B);
        const twoAlways=grp.probe(zeroMap,false);
        const twoNames=new Set(grp.probeNames(false));
        const twoSummary=GICombat.summary(twoAlways,lang);
        if(twoSummary)out.push(filterChip(prefix2+': '+twoSummary,'',bg,sel,true,()=>{},A,B,$));
        for(const o of options)if(twoNames.has(o.name)){
          if(o.max===1){
            const {text:dt}=optionDeltaText(grp,o,zeroMap,maxMap,false,lang);
            const tText=prefix2+': '+GICombat.translate(o.name,lang)+(dt?': '+dt:'');
            out.push(filterChip(tText,'',bg,sel,o.value>0,()=>o.change(),A,B,$));
          }else if(o.max>=2&&o.max<=7){
            out.push(discreteBlock(grp,o,zeroMap,maxMap,bg,sel,'',undefined,prefix2,A,B,t,$,lang));
          }
        }
        const isFour=$.mm().cx===$.mm().cy;
        if(isFour){
          if(source==='15037'){
            const o1=options.find(o=>o.name==='触发对应元素反应');
            const o2=options.find(o=>o.name==='夜魂加持状态');
            const oEl=options.find(o=>o.name==='相关元素');
            if(o1&&o2&&oEl){
              const elKeyMap={pyro:'Pyro Damage',hydro:'Hydro Damage',electro:'Electro Damage',
                cryo:'Cryo Damage',geo:'Geo Damage',anemo:'Anemo Damage',dendro:'Dendro Damage'};
              const curEl=active.state.element;
              const allEls=[[1,'pyro','火'],[2,'hydro','水'],[3,'electro','雷'],[4,'cryo','冰'],[5,'geo','岩'],[6,'anemo','风'],[7,'dendro','草']];
              const availEls=allEls.filter(([,k])=>k!==curEl);
              const secEntry=availEls.find(([v])=>v===oEl.value);
              const secVal=secEntry?secEntry[0]:0;
              const secEl=secEntry?secEntry[1]:'';
              const curName=elKeyMap[curEl]?A.b(elKeyMap[curEl]):'';
              const secName=elKeyMap[secEl]?A.b(elKeyMap[secEl]):'';
              const fmtBtn=pct=>{
                const parts=[];
                if(curName)parts.push(curName+' +'+pct+'%');
                if(secName)parts.push(secName+' +'+pct+'%');
                if(!parts.length)parts.push(GICombat.translate('元素伤害',lang)+' +'+pct+'%');
                return prefix4+': '+parts.join(' ');
              };
              const b1On=o1.value>0, b2On=b1On&&o2.value>0;
              const t1=fmtBtn(12), t2=fmtBtn(28);
              const chip1=filterChip(t1,t1,bg,sel,b1On,()=>{
                if(b1On){o1.change(0);o2.change(0);}else o1.change(1);
              },A,B,$);
              const chip2=filterChip(t2,t2,bg,sel,b2On,()=>{
                if(b2On)o2.change(0);else{o1.change(1);o2.change(1);}
              },A,B,$);
              const dropItems=[[0,GICombat.translate('无',lang)],...availEls.map(([v,,cn])=>[v,GICombat.translate(cn,lang)])];
              const dropNode=A.bp(dropdown(GICombat.translate('相关元素',lang),dropItems,secVal,n=>oEl.change(n),A,B,t,$,lang==='EN'?84:56),B.D);
              out.push(A.u(A.a([chip1,A.e(null,10,null),chip2,A.e(null,10,null),dropNode],t.p),B.e,B.h,B.d));
            }
            continue;
          }
          const fourAlways=diffGains(grp.probe(zeroMap,true),twoAlways);
          const fourSummary=GICombat.summary(fourAlways,lang);
          if(fourSummary)out.push(filterChip(prefix4+': '+fourSummary,'',bg,sel,true,()=>{},A,B,$));
          for(const o of options)if(!twoNames.has(o.name)){
            if(o.max===1){
              const {text:dt}=optionDeltaText(grp,o,zeroMap,maxMap,false,lang);
              const tText=prefix4+': '+GICombat.translate(o.name,lang)+(dt?': '+dt:'');
              out.push(filterChip(tText,'',bg,sel,o.value>0,()=>o.change(),A,B,$));
            }else if(o.max>=2&&o.max<=7){
              out.push(discreteBlock(grp,o,zeroMap,maxMap,bg,sel,'',undefined,prefix4,A,B,t,$,lang));
            }
          }
        }
        continue;
      }

      if(section==='weapon'){
        if(source==='15513'){
          const [a,b,c,d]=GIValues.weapons['15513'][($.mm().CW||1)-1]||GIValues.weapons['15513'][0];
          const opt=options.find(o=>o.name==='疗护');
          const n=opt?opt.value:0, hpPct=[0,a,b,c][n]||0;
          const hpLbl=(lang==='CN'?'生命值':'HP')+' + '+hpPct+'%';
          const crLbl=(lang==='CN'?'元素爆发暴击率':lang==='JP'?'元素爆発会心率':'Elemental Burst CRIT Rate')+' + '+d+'%';
          const chip1=filterChip(hpLbl,hpLbl,B.bb,B.c6,n>0,()=>opt&&opt.change(n>0?0:1),A,B,$);
          const chip2=filterChip(crLbl,crLbl,B.bb,B.c6,n===3,()=>opt&&opt.change(n===3?0:3),A,B,$);
          const chipsWrap=A.G(B.be,A.a([chip1,chip2],t.p),B.aK,10,10);
          const choicesWrap=A.G(B.be,A.a([1,2,3].map(v=>choiceChip(String(v),n===v,()=>opt&&opt.change(n===v?0:v),A,$)),t.p),B.aK,10,10);
          out.push(A.e(A.u(A.a([chipsWrap,A.e(null,10,null),choicesWrap,A.e(null,10,null)],t.p),B.e,B.h,B.d),null,Infinity));
          continue;
        }
        const ref=weapons[source]?.refinement[({CN:'chs',JP:'jp',EN:'en'})[lang]];
        const passiveName=ref?.name||label(source,A,ctx);
        const panel=[];
        const always=grp.probe(zeroMap);
        const alwaysText=GICombat.summary(always,lang);
        const hasAlways=Boolean(alwaysText);
        if(hasAlways){
          const pText=passiveName+(options.length?'1':'')+': '+alwaysText;
          panel.push(filterChip(pText,'',B.bC,B.a1,true,()=>{},A,B,$));
          panel.push(A.e(null,10,null));
        }
        let idx=hasAlways?2:1;
        const toggles=[];
        for(const o of options){
          if(o.max===1){
            const {text:dt}=optionDeltaText(grp,o,zeroMap,maxMap,false,lang);
            const tText=GICombat.translate(o.name,lang)+(dt?': '+dt:'');
            toggles.push(filterChip(tText,'',B.bb,B.c6,o.value>0,()=>o.change(),A,B,$));
          }
        }
        if(toggles.length){
          panel.push(A.G(B.l,A.a(toggles,t.p),B.m,10,10));
          panel.push(A.e(null,10,null));
        }
        for(const o of options){
          if(o.max>=2&&o.max<=7){
            const headingOverride=o.name==='层数'?passiveName+(hasAlways||options.length>1?idx++:''):undefined;
            panel.push(discreteBlock(grp,o,zeroMap,maxMap,B.bb,B.c6,'',headingOverride,'',A,B,t,$,lang));
            panel.push(A.e(null,10,null));
          }
        }
        for(const o of options){
          if(o.max>=8){
            panel.push(sliderRow(GICombat.translate(o.name,lang),o.value,o.min,o.max,B.c6,B.bb,n=>o.change(n),A,B,t,$));
            panel.push(A.e(null,10,null));
          }
        }
        if(panel.length)out.push(A.e(A.u(A.a(panel,t.p),B.T,B.h,B.d),null,Infinity));
        continue;
      }

      // section === 'character' (talents only) or section === 'constellation'
      const [bg,sel]=palette(active.state.element,B);
      const talentNames=new Set(grp.probeNames(0));
      const panel=[];
      const isConsOpt=o=>/^命之?座/.test(o.name)||!talentNames.has(o.name);
      const filtered=options.filter(o=>section==='character'?!isConsOpt(o):isConsOpt(o));
      if(section==='constellation'&&source==='10000095'){
        const hp=$.as||active.state.hp||0;
        const cr=Number(Math.min(20,hp*.0004).toFixed(1));
        const cd=Number(Math.min(110,hp*.0022).toFixed(1));
        const texts={
          '命之座1':lang==='CN'?'命之座1: 应有适当的休憩加强，伤害上限提升至3500':
            lang==='JP'?'命の星座1: 休息は適度に取るのよ 強化（最大ダメージ+3500）':
            'Constellation1: Requires Appropriate Rest Enhance (max +3,500 DMG)',
          '命之座2':lang==='CN'?'命之座2: 敌人水元素抗性 -35% & 30%生命值水球护盾':
            lang==='JP'?'命の星座2: 敵の水元素耐性 -35% & HP上限30%のバブルシールド':
            'Constellation2: Enemy Hydro RES -35% & 30% Max HP Bubbly Shield',
          '命之座6':lang==='CN'?'命之座6: 元素爆发 暴击率 +'+cr+'% & 暴击伤害 +'+cd+'%':
            lang==='JP'?'命の星座6: 元素爆発 会心率 +'+cr+'% & 会心ダメージ +'+cd+'%':
            'Constellation6: Elemental Burst CRIT Rate +'+cr+'% & CRIT DMG +'+cd+'%'
        };
        for(const o of filtered){
          const txt=texts[o.name];
          if(!txt)continue;
          panel.push(A.G(B.be,A.a([filterChip(txt,txt,null,B.x,o.value>0,()=>o.change(),A,B,$)],t.p),B.aK,10,10));
          panel.push(A.e(null,10,null));
        }
        if(panel.length)out.push(A.e(A.u(A.a(panel,t.p),B.e,B.h,B.d),null,Infinity));
        continue;
      }
      if(section==='constellation'&&source==='10000102'){
        const texts={
          '命座1':lang==='CN'?'命座1: 鲨鲨撕咬&鲨鲨飞弹伤害 +66%生命值上限':
            lang==='JP'?'命の星座1: サメサメバイト&サメサメロケットダメージ +HP上限66%':
            "C1: Sharky's Bite & Shark Missile DMG +66% Max HP",
          '命座4':lang==='CN'?'命座4: 爆瀑飞弹伤害 +75%':
            lang==='JP'?'命の星座4: 爆瀑ロケットダメージ +75%':
            'C4: Boomsharka-laka DMG +75%'
        };
        for(const o of filtered){
          const txt=texts[o.name];
          if(!txt)continue;
          panel.push(A.G(B.be,A.a([filterChip(txt,txt,null,B.x,o.value>0,()=>o.change(),A,B,$)],t.p),B.aK,10,10));
          panel.push(A.e(null,10,null));
        }
        if(panel.length)out.push(A.e(A.u(A.a(panel,t.p),B.e,B.h,B.d),null,Infinity));
        continue;
      }
      if(section==='character'&&source==='10000099'){
        const burn=filtered.find(o=>o.name==='燃烧目标');
        if(burn){
          const atk=$.bo||active.state.atk||0;
          const dmgPct=Number(Math.min(36,atk*.015).toFixed(1));
          const txt=lang==='CN'?'精馏: 对燃烧状态下的敌人的伤害提高 '+dmgPct+'%':
            lang==='JP'?'精留: 燃焼状態の敵へのダメージ +'+dmgPct+'%':
            'Rectification: DMG dealt to Burning opponents +'+dmgPct+'%';
          panel.push(A.G(B.be,A.a([filterChip(txt,txt,null,B.S,burn.value>0,()=>burn.change(),A,B,$)],t.p),B.aK,10,10));
          panel.push(A.e(null,10,null));
        }
        if(panel.length)out.push(A.e(A.u(A.a(panel,t.p),B.e,B.h,B.d),null,Infinity));
        continue;
      }
      if(section==='constellation'&&source==='10000099'){
        const texts={
          '命座1':lang==='CN'?'命座1: 撷萃调香&「清露香氛」伤害 +20%':
            lang==='JP'?'命の星座1: フレグランス·アコード&「清露コロン」ダメージ +20%':
            'C1: Fragrance Extraction & Cleardew Cologne DMG +20%',
          '命座2':lang==='CN'?'命座2: 草抗性 -30%':
            lang==='JP'?'命の星座2: 草元素耐性 -30%':
            'C2: Dendro RES -30%',
          '命座6':lang==='CN'?'命座6: 草元素附魔 & 额外提升攻击力 300%伤害':
            lang==='JP'?'命の星座6: 草元素付与 & 攻撃力300%分のダメージアップ':
            'C6: Dendro Infusion & ATK +300% DMG'
        };
        for(const o of filtered){
          const txt=texts[o.name];
          if(!txt)continue;
          panel.push(A.G(B.be,A.a([filterChip(txt,txt,null,B.S,o.value>0,()=>o.change(),A,B,$)],t.p),B.aK,10,10));
          panel.push(A.e(null,10,null));
        }
        if(panel.length)out.push(A.e(A.u(A.a(panel,t.p),B.e,B.h,B.d),null,Infinity));
        continue;
      }
      // Standardized native layouts for Kinich (10000101) through Anastasya (10000149).
      const stdCodes=[-1,-2,101,103,104,106,107,109,111,112,114,116,119,120,122,123,125,126,128,129,130,131,133,136,140,143,147,149,150];
      const code=active.state.code;
      if(stdCodes.includes(code)){
        const selEl=nativeSel(active.state.element,B);
        const bgEl=bg;
        const pick=(cn,en,jp)=>lang==='CN'?cn:lang==='JP'?jp:en;
        const fmt=(n,d=1)=>Number(Number(n).toFixed(d));
        const byName=n=>options.find(o=>o.name===n);
        const onOf=n=>Boolean(byName(n)?.value);
        const valOf=n=>byName(n)?.value||0;
        const tParams=slot=>characters[source]?.talentdata?.[slot]?.levelmultiplier?.[Math.max(0,(active.state.levels[slot]||10)-1)]?.params||[];
        const atk=$.bo||active.state.atk||0;
        const hp=$.as||active.state.hp||0;
        const def=$.cu||active.state.def||0;
        const em=$.ap||active.state.em||0;
        const elList=[[0,'风','Anemo','風'],[1,'火','Pyro','炎'],[2,'水','Hydro','水'],[3,'雷','Electro','雷'],[4,'冰','Cryo','氷']];
        const elItems=elList.map(([v,cn,en,jp])=>[v,pick(cn,en,jp)]);
        const convName=v=>pick(elList[v]?.[1]||'风',elList[v]?.[2]||'Anemo',elList[v]?.[3]||'風');
        const addChip=(text,selected,onTap)=>{
          panel.push(A.G(B.be,A.a([filterChip(text,text,null,selEl,selected,onTap,A,B,$)],t.p),B.aK,10,10));
          panel.push(A.e(null,10,null));
        };
        const addToggle=(opt,text)=>{if(opt)addChip(text,opt.value>0,()=>opt.change());};
        const addStatic=text=>addChip(text,true,()=>{});
        const addStack=(opt,text,values,defaultOn)=>{
          if(!opt)return;
          const chip=filterChip(text,text,null,selEl,opt.value>0,()=>opt.change(opt.value>0?0:(defaultOn??opt.max)),A,B,$);
          const choicesRow=A.G(B.be,A.a(values.map(v=>choiceChip(String(v),opt.value===v,()=>opt.change(v),A,$)),t.p),B.aK,10,10);
          panel.push(A.u(A.a([chip,A.e(null,10,null),choicesRow],t.p),B.e,B.h,B.d));
          panel.push(A.e(null,10,null));
        };
        const addModes=(opt,text,items,toggleMode=1,onChipTap,onChoiceTap)=>{
          if(!opt)return;
          const chipTap=onChipTap||(()=>opt.change(opt.value>0?0:toggleMode));
          const chip=filterChip(text,text,null,selEl,opt.value>0,chipTap,A,B,$);
          const choicesRow=A.G(B.be,A.a(items.map(([v,lbl])=>
            choiceChip(lbl,opt.value===v,()=>onChoiceTap?onChoiceTap(v):opt.change(opt.value===v?0:v),A,$)
          ),t.p),B.aK,10,10);
          panel.push(A.u(A.a([chip,A.e(null,10,null),choicesRow],t.p),B.e,B.h,B.d));
          panel.push(A.e(null,10,null));
        };
        const addSlider=(opt,chipText,sliderLbl,activeSel,divisions)=>{
          if(!opt)return;
          panel.push(A.G(B.be,A.a([filterChip(chipText,chipText,null,selEl,activeSel,()=>opt.change(opt.value>opt.min?opt.min:opt.max),A,B,$)],t.p),B.aK,10,10));
          panel.push(A.e(null,6,null));
          panel.push(sliderRow(sliderLbl,opt.value,opt.min,opt.max,selEl,bgEl,n=>opt.change(n),A,B,t,$,divisions));
          panel.push(A.e(null,10,null));
        };
        const addDrop=(opt,lbl,items,width)=>{
          if(!opt)return;
          panel.push(A.bp(dropdown(lbl,items,opt.value,n=>opt.change(n),A,B,t,$,width),B.D));
          panel.push(A.e(null,10,null));
        };
        const isTal=section==='character';
        if(isTal&&(code===122||code===130))
          addDrop(byName('月兆·初辉 / 满辉'),GICombat.translate('队伍月兆等级',lang),
            [[1,GICombat.translate('初辉',lang)],[2,GICombat.translate('满辉',lang)]],100);
        switch(code){
          case 101: // Kinich
            if(isTal){
              const o=byName('猎人心得');
              addStack(o,pick('焰灵的契约: 迴猎贯鳞炮伤害 +'+((o?.value||0)*320)+'%攻击力',
                'Flame Spirit Pact: Scalespiker Cannon DMG +'+((o?.value||0)*320)+'% ATK',
                '焔霊の契約: 貫鱗砲ダメージ +'+((o?.value||0)*320)+'%攻撃力'),[0,1,2],2);
            }else{
              addToggle(byName('命座1'),pick('命座1: 迴猎贯鳞炮暴击伤害 +100%','C1: Scalespiker Cannon CRIT DMG +100%','1凸: 貫鱗砲会心ダメージ +100%'));
              addToggle(byName('命座2·草抗'),pick('命座2-1: 草抗性 -30%','C2-1: Dendro RES -30%','2凸-1: 草元素耐性 -30%'));
              addToggle(byName('命座2·首次贯鳞炮'),pick('命座2-2: 首次迴猎贯鳞炮伤害 +100%','C2-2: First Scalespiker Cannon DMG +100%','2凸-2: 初回貫鱗砲ダメージ +100%'));
              addToggle(byName('命座4'),pick('命座4: 元素爆发伤害 +70%','C4: Elemental Burst DMG +70%','4凸: 元素爆発ダメージ +70%'));
              addToggle(byName('命座6'),pick('命座6: 迴猎贯鳞炮弹跳 700%攻击力草元素伤害','C6: Scalespiker Cannon bounce 700% ATK Dendro DMG','6凸: 貫鱗砲バウンド 攻撃力700%草ダメージ'));
            }
            break;
          case 103: // Xilonen
            if(isTal){
              const shred=fmt(100*(tParams(1)[1]||0),1);
              addToggle(byName('岩源音采样'),pick('音火锻淬: 岩抗性 -'+shred+'%','Yohual\'s Scratch: Geo RES -'+shred+'%','音火鍛淬: 岩元素耐性 -'+shred+'%'));
              addToggle(byName('刃轮巡猎'),pick('刃轮巡猎: 夜魂加持普攻/下落','Blade Roller: Nightsoul NA/Plunge','ブレードローラー: 夜魂通常/落下'));
              addToggle(byName('转化采样少于2'),pick('四境四象回声: 普攻&下落伤害 +30%','Netotiliztli\'s Echoes: NA & Plunge DMG +30%','ネトティリズトリの残響: 通常&落下ダメージ +30%'));
              addToggle(byName('夜魂迸发'),pick('便携铠装护层: 防御力 +20%','Portable Armored Sheath: DEF +20%','ポータブル・アーマー: 防御力 +20%'));
            }else{
              addToggle(byName('命座2'),pick('命座2: 岩元素伤害 +50%','C2: Geo DMG +50%','2凸: 岩ダメージ +50%'));
              addToggle(byName('命座4'),pick('命座4: 荣花之赐 普攻/重击/下落 +65%防御力','C4: Blooming Blessing NA/CA/Plunge +65% DEF','4凸: 花の恩恵 通常/重撃/落下 +65%防御力'));
              addToggle(byName('命座6'),pick('命座6: 永夜的祝福 普攻/下落 +300%防御力 & 治疗120%防御力','C6: Evernight NA/Plunge +300% DEF & Heal 120% DEF','6凸: 永夜の祝福 通常/落下 +300%防御力 & 回復120%防御力'));
            }
            break;
          case 104: // Chasca
            if(isTal){
              addDrop(byName('转化元素'),pick('转化元素','Conversion','変化元素'),elItems,lang==='EN'?88:58);
              const o=byName('焕影之灵');
              const p=[0,15,35,65][o?.value||0];
              addStack(o,pick('子弹的戏法: 焕光追影弹伤害 +'+p+'%','Bullet Trick: Shining Shadowhunt Shell DMG +'+p+'%','弾丸トリック: 光輝弾ダメージ +'+p+'%'),[0,1,2,3],3);
            }else{
              addToggle(byName('命座2'),pick('命座2: 焕光追影弹 额外400%攻击力转化元素伤害','C2: Shining Shell extra 400% ATK converted DMG','2凸: 光輝弾 追加400%攻撃力変化ダメージ'));
              addToggle(byName('命座4'),pick('命座4: 溢光索魂弹 额外400%攻击力转化元素伤害','C4: Radiant Soulseeker extra 400% ATK converted DMG','4凸: 溢光弾 追加400%攻撃力変化ダメージ'));
              addToggle(byName('命座6'),pick('命座6: 命袭 追影弹&焕光追影弹暴击伤害 +120%','C6: Fatal Round Shell CRIT DMG +120%','6凸: 命襲 追影弾&光輝弾会心ダメージ +120%'));
            }
            break;
          case 106: // Mavuika
            if(isTal){
              const oSp=byName('战意（100起可施放）');
              const sp=oSp?.value||0;
              const effSp=sp>=100?sp:0;
              const dmgPct=fmt(effSp*.2+(onOf('命座4')&&effSp?10:0),1);
              addSlider(oSp,pick('燔天之时: 战意 '+effSp+' / 200','Hour of Burning Skies: Fighting Spirit '+effSp+' / 200','燔天の時: 戦意 '+effSp+' / 200'),
                pick('战意','Fighting Spirit','戦意'),effSp>=100,20);
              addToggle(byName('夜魂迸发'),pick('炎花献礼: 攻击力 +30%','Gift of Flaming Flowers: ATK +30%','炎花の貢物: 攻撃力 +30%'));
              addToggle(byName('战意增伤·初始'),pick('「基扬戈兹」: 伤害 +'+dmgPct+'%','「Kiongozi」: DMG +'+dmgPct+'%','「キオンゴズィ」: ダメージ +'+dmgPct+'%'));
            }else{
              addToggle(byName('命座1'),pick('命座1: 攻击力 +40%','C1: ATK +40%','1凸: 攻撃力 +40%'));
              const om=byName('命座2·夜魂形态');
              const mLbl=om?.value===1?pick('焚曜之环 (防御力 -20%)','Ring (DEF -20%)','輪 (防御力 -20%)'):
                om?.value===2?pick('驰轮车 (普攻/重击/坠日斩附加倍率)','Flamestrider (NA/CA/Burst ATK scaling)','バイク (通常/重撃/爆発加算)'):
                pick('基础攻击力 +200 & 形态强化','Base ATK +200 & Form Bonus','基礎攻撃力 +200 & 形態強化');
              addModes(om,pick('命座2: '+mLbl,'C2: '+mLbl,'2凸: '+mLbl),
                [[1,pick('焚曜之环','Ring','焚曜の輪')],[2,pick('驰轮车','Flamestrider','バイク')]],2);
              addToggle(byName('命座4'),pick('命座4: 「基扬戈兹」不再衰减 & 增伤 +10%','C4: 「Kiongozi」 no decay & DMG +10%','4凸: 「キオンゴズィ」減衰なし & ダメージ +10%'));
              addToggle(byName('命座6'),pick('命座6: 防御力 -20% & 战技追加200%/500%攻击力伤害','C6: DEF -20% & Skill extra 200%/500% ATK DMG','6凸: 防御力 -20% & スキル追加200%/500%攻撃力'));
            }
            break;
          case 107: // Citlali
            if(isTal){
              const shred=onOf('命座2')?40:20;
              addToggle(byName('冻结或融化'),pick('五重天的寒雨: 火抗性 -'+shred+'% & 水抗性 -'+shred+'%','Mamaloaco\'s Frigid Rain: Pyro RES -'+shred+'% & Hydro RES -'+shred+'%','五重天の寒雨: 炎耐性 -'+shred+'% & 水耐性 -'+shred+'%'));
            }else{
              addToggle(byName('命座1'),pick('命座1: 星刃 伤害提高200%元素精通','C1: Opalstar Blade DMG +200% EM','1凸: 星刃 ダメージ +200%熟知'));
              addToggle(byName('命座2'),pick('命座2: 元素精通 +125 & 火/水抗性额外 -20%','C2: EM +125 & extra Pyro/Hydro RES -20%','2凸: 元素熟知 +125 & 炎/水耐性追加 -20%'));
              addToggle(byName('命座4'),pick('命座4: 宿灵之髑 1800%元素精通冰元素伤害','C4: Spiritvessel Skull 1800% EM Cryo DMG','4凸: 霊髑 1800%熟知氷ダメージ'));
              const o6=byName('命座6·秘律之数');
              const n=o6?.value||0;
              addSlider(o6,pick('命座6: 增伤 +'+fmt(n*2.5,1)+'% & 火/水伤 +'+fmt(n*1.5,1)+'%','C6: DMG +'+fmt(n*2.5,1)+'% & Pyro/Hydro +'+fmt(n*1.5,1)+'%','6凸: ダメージ +'+fmt(n*2.5,1)+'% & 炎/水 +'+fmt(n*1.5,1)+'%'),
                pick('秘律之数','Secret Law points','秘律の数'),n>0,8);
            }
            break;
          case -1: // Traveler (Pyro)
            if(isTal){
              addToggle(byName('圣火之刃·火噬'),pick('异邦的星火: 重击·火噬 火伤 +200%攻击力','Foreign Starfire: CA Scorch Pyro +200% ATK','異邦の星炎: 重撃・火噬 炎 +200%攻撃力'));
            }else{
              const o1=byName('命座1');
              const p1=o1?.value===2?15:o1?.value===1?6:0;
              addModes(o1,pick('命座1: 伤害 +'+p1+'%','C1: DMG +'+p1+'%','1凸: ダメージ +'+p1+'%'),
                [[1,pick('常态 (+6%)','Base (+6%)','通常 (+6%)')],[2,pick('夜魂 (+15%)','Nightsoul (+15%)','夜魂 (+15%)')]],1);
              addToggle(byName('命座4'),pick('命座4: 施放爆发 火元素伤害 +20%','C4: Burst Pyro DMG +20%','4凸: 爆発後 炎ダメージ +20%'));
              addToggle(byName('命座6'),pick('命座6: 火元素附魔 & 暴击伤害 +40%','C6: Pyro Infusion & CRIT DMG +40%','6凸: 炎元素付与 & 会心ダメージ +40%'));
            }
            break;
          case 109: // Yumemizuki Mizuki
            if(isTal){
              const sw=fmt(100*(tParams(1)[1]||0),1);
              const ssw=fmt(100*(tParams(1)[5]||0),1);
              addToggle(byName('梦浮'),pick('梦浮: 每100点精通 扩散 +'+sw+'% / 星扩散 +'+ssw+'%',
                'Dreamdrifter: per 100 EM, Swirl +'+sw+'% / Stellar Swirl +'+ssw+'%',
                '夢浮かみ: 元素熟知100ごとに拡散 +'+sw+'% / 星拡散 +'+ssw+'%'));
              if(onOf('梦浮')){
                const paid=fmt(active.state.dreamPaid??GIParty.dreamShare(em,valOf('不可转化精通')),2);
                addStatic(GICombat.translate('梦浮·分享可转化精通10%',lang)+' (+'+paid+')');
                const excluded=byName('不可转化精通');
                panel.push(sliderRow(GICombat.translate(excluded.name,lang),excluded.value,0,excluded.max,
                  selEl,bgEl,n=>excluded.change(n),A,B,t,$));
                addToggle(byName('廓然梦生·下次周期命中'),lang==='CN'?
                  '廓然梦生: 扩散或星扩散后，下次周期风伤 +1000%精通（每2.5秒一次）':
                  GICombat.translate('廓然梦生·下次周期命中',lang));
                if(active.state.dreamHit&&active.state.radianceSwirl)
                  addStatic(GICombat.translate('廓然梦生·直伤星扩散',lang)+pick(' · 1000%精通',' · 1000% EM',' · 熟知の1000%'));
              }
              addToggle(byName('梦浮·队友命中'),pick('昼想夜梦: 元素精通 +100','Thoughts by Day: EM +100','昼想夜夢: 元素熟知 +100'));
              addModes(byName('点心·本人拾取'),GICombat.translate('点心·本人治疗 +100%',lang),
                [[0,GICombat.translate('其他角色',lang)],[1,GICombat.translate('本人',lang)]]);
            }else{
              const mark=choices[source].markEM;
              addToggle(byName('命座1'),pick('命座1: 二十三夜待 扩散+1100% / 反应星扩散·风+550% 标记时精通',
                'C1: Swirl +1100% / Anemo Stellar Swirl reaction +550% of EM at mark',
                '1凸: 拡散+1100% / 星拡散反応・風+550% 印付与時の熟知')+(mark==null?'':' ('+fmt(mark,1)+')'));
              addToggle(byName('命座6'),pick('命座6: 扩散可暴击 & 星扩散暴率 +10% & 暴伤 +20%','C6: Swirl can CRIT & Stellar Swirl CR +10% & CD +20%','6凸: 拡散会心可 & 星拡散会心率 +10% & 会心ダメ +20%'));
            }
            break;
          case 111: // Varesa
            if(isTal){
              const bonus=onOf('命座1')?180:50;
              addToggle(byName('虹色坠击'),pick('连势，三重腾跃！: 坠地冲击 +'+bonus+'%攻击力 (激情+180%)','Tag-Team Triple Jump!: Plunge +'+bonus+'% ATK (Passion +180%)','連翔、三段跳び！: 落下 +'+bonus+'%攻撃力 (激情+180%)'));
              const o=byName('夜魂迸发');
              addStack(o,pick('英雄，二度归来！: 攻击力 +'+((o?.value||0)*35)+'%','The Hero Twice-Returned!: ATK +'+((o?.value||0)*35)+'%','ヒーロー、二度目の見参！: 攻撃力 +'+((o?.value||0)*35)+'%'),[0,1,2],2);
            }else{
              addToggle(byName('命座1'),pick('命座1: 虹色坠击 常态坠地冲击提升至 +180%攻击力','C1: Rainbow Crash base Plunge raised to +180% ATK','1凸: 虹色の落下 通常落下も +180%攻撃力'));
              const o4=byName('命座4');
              const txt4=o4?.value===1?pick('精进勇猛 (坠地冲击 +500%攻击力，上限20000)','Plunge +500% ATK (max 20000)','落下 +500%攻撃力 (上限20000)'):
                o4?.value===2?pick('激情爆发 (元素爆发伤害 +100%)','Burst DMG +100%','爆発ダメージ +100%'):
                pick('精进勇猛 / 激情爆发','Diligent / Passionate','精進勇猛 / 激情爆発');
              addModes(o4,pick('命座4: '+txt4,'C4: '+txt4,'4凸: '+txt4),
                [[1,pick('精进勇猛','Plunge','精進勇猛')],[2,pick('激情爆发','Burst','激情爆発')]],1);
              addToggle(byName('命座6'),pick('命座6: 下落&爆发 暴击率 +10% & 暴击伤害 +100%','C6: Plunge & Burst CR +10% & CD +100%','6凸: 落下&爆発 会心率 +10% & 会心ダメ +100%'));
            }
            break;
          case 112: // Escoffier
            if(isTal){
              const o=byName('水冰人数·命中');
              const sh=[0,5,10,15,55][o?.value||0];
              addStack(o,pick('灵感浸入调味: 水抗性 -'+sh+'% & 冰抗性 -'+sh+'%','Inspiration-Immersed Seasoning: Hydro RES -'+sh+'% & Cryo RES -'+sh+'%','シーズニングの中の閃き: 水耐性 -'+sh+'% & 氷耐性 -'+sh+'%'),[0,1,2,3,4],4);
            }else{
              addToggle(byName('命座1'),pick('命座1: 冰元素暴击伤害 +60%','C1: Cryo CRIT DMG +60%','1凸: 氷会心ダメージ +60%'));
              addToggle(byName('命座6'),pick('命座6: 特级冻霜芭菲 500%攻击力冰元素伤害','C6: Special Parfait 500% ATK Cryo DMG','6凸: 特製パフェ 500%攻撃力氷ダメージ'));
            }
            break;
          case 114: // Skirk
            if(isTal){
              addToggle(byName('水冰队·战技等级 +1'),pick('诸武相授: 仅水冰双全，战技等级 +1','Mentorship: only Hydro + Cryo, both present, Skill Lv. +1','武芸伝授: 水と氷の両方のみ、スキルLv. +1'));
              addToggle(byName('已手动加级'),GICombat.translate('已手动加级',lang)+': '+GICombat.translate('不再增加战技等级',lang));
              addToggle(byName('七相一闪'),GICombat.translate('七相一闪',lang));
              addToggle(byName('极恶技·尽后12.5秒'),pick('极恶技·尽后12.5秒: 攻击力 +70%（极恶技·灭除外）',
                'Within 12.5s of Extinction: ATK +70% (excludes Ruin)','極悪技・尽の後12.5秒: 攻撃力 +70%（極悪技・滅を除く）'));
              const oEx=byName('蛇之狡谋·超过50');
              const exMax=onOf('命座2')?22:12;
              addSlider(oEx,pick('极恶技·灭: 蛇之狡谋额外 '+Math.min(oEx?.value||0,exMax)+' / '+exMax,'Havoc: Ruin: Extra Serpent\'s Subtlety '+Math.min(oEx?.value||0,exMax)+' / '+exMax,'極悪技・滅: 超過分 '+Math.min(oEx?.value||0,exMax)+' / '+exMax),
                pick('蛇之狡谋·超过50','Serpent points above 50','蛇の狡智・50超過分'),(oEx?.value||0)>0,Math.max(1,exMax));
              const oRf=byName('凋尽 1至4档');
              addStack(oRf,pick('极恶技·尽: 凋尽 '+(oRf?.value||0)+' 档','Havoc: Extinction: Havoc tier '+(oRf?.value||0),'極悪技・尽: 凋尽 '+(oRf?.value||0)+' 段階'),[0,1,2,3,4],4);
              const oRv=byName('死河渡断');
              const nm=[100,110,120,170][oRv?.value||0], bm=[100,105,115,160][oRv?.value||0];
              addStack(oRv,pick('万流归寂: 普攻 '+nm+'% & 爆发 '+bm+'%','Return to Oblivion: NA '+nm+'% & Burst '+bm+'%','万流帰寂: 通常 '+nm+'% & 爆発 '+bm+'%'),[0,1,2,3],3);
            }else{
              addToggle(byName('命座1'),pick('命座1: 晶刃 500%攻击力冰元素重击伤害','C1: Crystal Blade 500% ATK Cryo CA DMG','1凸: 晶刃 500%攻撃力氷重撃ダメージ'));
              addToggle(byName('命座2'),pick('命座2: 蛇之狡谋额外上限 12→22，七相一闪中可开启尽后加攻',
                'C2: extra Subtlety cap 12→22, enables post-Extinction ATK during Flash',
                '2凸: 超過分の上限12→22、七相一閃中に尽の後の攻撃力強化が可能'));
              addToggle(byName('命座4'),pick('命座4: 死河渡断 攻击力 +10%/20%/40%','C4: Death\'s Crossing ATK +10%/20%/40%','4凸: 死河渡断 攻撃力 +10%/20%/40%'));
              addToggle(byName('命座6'),GICombat.translate('命座6·普攻/重击180%×3，爆发每层750%',lang));
              const spent=byName('命座6·爆发消耗层数');
              if(spent)addStack(spent,GICombat.translate(spent.name,lang)+' '+spent.value+' · '+750*spent.value+'%',[0,1,2,3],1);
            }
            break;
          case 116: // Ineffa
            if(isTal){
              const up=fmt(Math.min(14,atk*.007),1);
              const emAdd=fmt(conversionAtk(active.state,atk,'ineffaReconstruction')*.06,2);
              addStatic(pick('月兆祝赐·象拟中继: 月感电基础伤害 +'+up+'%','Moonsign Benediction: Lunar-Charged base +'+up+'%','月兆の祝福: 月感電基礎 +'+up+'%'));
              addToggle(byName('参数重构'),pick('全相重构协议: 元素精通 +'+emAdd,'Panoramic Permutation Protocol: EM +'+emAdd,'再構築プロトコル: 元素熟知 +'+emAdd));
            }else{
              const lcAdd=fmt(Math.min(50,atk*.025),1);
              addToggle(byName('命座1'),pick('命座1: 载流复合 月感电伤害 +'+lcAdd+'%','C1: Composite Carrier Lunar-Charged +'+lcAdd+'%','1凸: 電荷複合 月感電ダメージ +'+lcAdd+'%'));
              addToggle(byName('命座2'),pick('命座2: 惩戒敕谕 300%攻击力月感电伤害','C2: Punishment Edict 300% ATK Lunar-Charged','2凸: 懲戒勅諭 300%攻撃力月感電'));
              addToggle(byName('命座6'),pick('命座6: 额外135%攻击力月感电伤害','C6: Extra 135% ATK Lunar-Charged','6凸: 追加135%攻撃力月感電'));
            }
            break;
          case 119: // Lauma
            if(isTal){
              const up=fmt(Math.min(14,em*.0175),1);
              const skAdd=fmt(Math.min(32,em*.04),1);
              addStatic(pick('月兆祝赐·千籁恩宠: 月绽放基础伤害 +'+up+'%','Moonsign Benediction: Lunar-Bloom base +'+up+'%','月兆の祝福: 月開花基礎 +'+up+'%'));
              addStatic(pick('奉向甘泉的沐濯: 战技伤害 +'+skAdd+'%','Cleansing for the Spring: Skill DMG +'+skAdd+'%','甘泉に捧ぐ禊: スキルダメージ +'+skAdd+'%'));
              const oDew=byName('草露');
              addStack(oDew,pick('圣言述咏·终宵永眠: 草露 '+(oDew?.value||0)+' / 3','Runo: Dawnless Rest: Verdant Dew '+(oDew?.value||0)+' / 3','終宵永眠: 草露 '+(oDew?.value||0)+' / 3'),[0,1,2,3],3);
              const sh=fmt(100*(tParams(1)[7]||0),1);
              addToggle(byName('霜林圣域命中'),pick('霜林圣域命中: 草抗性 -'+sh+'% & 水抗性 -'+sh+'%','Frostgrove hit: Dendro RES -'+sh+'% & Hydro RES -'+sh+'%','霜林命中: 草耐性 -'+sh+'% & 水耐性 -'+sh+'%'));
              addToggle(byName('苍色祷歌'),pick('圣言述咏·众心为月: 苍色祷歌','Runo: All Hearts Become Moon: Pale Hymn','衆心為月: 蒼の祈り')+
                (onOf('命座6')?pick('（普攻每击均有效）',' (each Normal Attack hit)','（通常攻撃の各段に適用）'):''));
              const oMoon=byName('月兆·初辉 / 满辉');
              const mTxt=oMoon?.value===1?pick('初辉 (绽放可暴击)','Nascent (Bloom CRIT)','初照 (開花会心可)'):
                oMoon?.value===2?pick('满辉 (月绽放暴率+10%/暴伤+20%)','Ascendant (LB CR+10%/CD+20%)','満照 (月開花会心+10%/+20%)'):
                pick('未激活','Inactive','未発動');
              addModes(oMoon,pick('奉向霜夜的明光·队伍月兆: '+mTxt,'Light for the Frosty Night · Team Moonsign: '+mTxt,'霜夜に捧ぐ光・チームの月兆: '+mTxt),
                [[1,pick('初辉','Nascent','初照')],[2,pick('满辉','Ascendant','満照')]],2);
            }else{
              addToggle(byName('命座1'),GICombat.translate('命座1·前台治疗500%精通',lang));
              addToggle(byName('命座1·本次月绽放治疗'),GICombat.translate('命座1·E或Q后20秒内触发月绽放，间隔≥1.9秒',lang));
              addToggle(byName('命座2'),pick('命座2: 苍色祷歌加强 & 满辉月绽放 +40%','C2: Pale Hymn enhanced & Ascendant LB +40%','2凸: 蒼の祈り強化 & 満照月開花 +40%'));
              addToggle(byName('命座6'),pick('命座6: 月绽放额外伤害 & 满辉月绽放擢升 +25%','C6: Extra Lunar-Bloom DMG & Ascendant elevation +25%','6凸: 月開花追加ダメージ & 満照引き上げ +25%'));
            }
            break;
          case 120: // Flins
            if(isTal){
              const up=fmt(Math.min(14,atk*.007),1);
              const emAdd=fmt(Math.min(onOf('命座4')?220:160,atk*(onOf('命座4')?.10:.08)),0);
              addStatic(pick('月兆祝赐·旧世潜藏: 月感电基础伤害 +'+up+'%','Moonsign Benediction: Lunar-Charged base +'+up+'%','月兆の祝福: 月感電基礎 +'+up+'%'));
              addStatic(pick('幽焰的呢喃: 元素精通 +'+emAdd,'Whispering Flame: EM +'+emAdd,'幽炎の囁き: 元素熟知 +'+emAdd));
              addToggle(byName('月兆·满辉'),pick('寒冬的交响: 满辉 月感电伤害 +20%','Symphony of Winter: Ascendant LC DMG +20%','厳冬の響き: 満照 月感電ダメージ +20%'));
            }else{
              addToggle(byName('命座2'),pick('命座2: 50%攻击力月感电 & 满辉雷抗性 -25%','C2: 50% ATK LC & Ascendant Electro RES -25%','2凸: 50%攻撃力月感電 & 満照雷耐性 -25%'));
              addToggle(byName('命座4'),pick('命座4: 攻击力 +20% & 幽焰的呢喃上限220精通','C4: ATK +20% & Whispering Flame cap 220 EM','4凸: 攻撃力 +20% & 幽炎の囁き上限220熟知'));
              addToggle(byName('命座6'),pick('命座6: 月感电擢升 +35% (满辉+45%)','C6: Lunar-Charged elevation +35% (Ascendant +45%)','6凸: 月感電引き上げ +35% (満照+45%)'));
            }
            break;
          case 122: // Nefer
            if(isTal){
              const up=fmt(Math.min(14,em*.0175),1);
              addStatic(pick('月兆祝赐·廊下暮影: 月绽放基础伤害 +'+up+'%','Moonsign Benediction: Lunar-Bloom base +'+up+'%','月兆の祝福: 月開花基礎 +'+up+'%'));
              const o=byName('伪秘之帷');
              const cap=onOf('命座2')?5:3;
              const v=Math.min(o?.value||0,cap);
              const emTip=v>=cap?(onOf('命座2')?' (精通+200)':' (精通+100)'):'';
              addStack(o,pick('月下的豪赌: 伪秘之帷 '+v+' / '+cap+emTip,'A Wager of Moonlight: Veils '+v+' / '+cap+emTip,'月下の賭け: 偽秘の帳 '+v+' / '+cap+emTip),
                cap===5?[0,1,2,3,4,5]:[0,1,2,3],cap);
            }else{
              addToggle(byName('命座1'),pick('命座1: 幻戏月绽放基础伤害 +60%元素精通','C1: Phantasm LB base +60% EM','1凸: 幻戯月開花基礎 +60%熟知'));
              addToggle(byName('命座2'),pick('命座2: 伪秘之帷上限5层 & 满层精通 +200','C2: Veil cap 5 & max EM +200','2凸: 偽秘の帳上限5 & 熟知 +200'));
              addToggle(byName('命座4'),pick('命座4: 影舞 草抗性 -20%','C4: Shadow Dance Dendro RES -20%','4凸: 影の舞 草元素耐性 -20%'));
              addToggle(byName('命座6'),pick('命座6: 幻戏追加月绽放 & 满辉月绽放擢升 +15%','C6: Phantasm extra LB & Ascendant elevation +15%','6凸: 幻戯追加月開花 & 満照引き上げ +15%'));
            }
            break;
          case 123: // Durin
            if(isTal){
              const oD=byName('白焰减抗 / 黑蚀增幅');
              const mult=onOf('魔导·秘仪')?1.75:1;
              const dTxt=oD?.value===1?pick('白焰 (火抗性 -'+fmt(20*mult,0)+'%)','White (Pyro RES -'+fmt(20*mult,0)+'%)','白焔 (炎耐性 -'+fmt(20*mult,0)+'%)'):
                oD?.value===2?pick('黑蚀 (蒸发/融化 +'+fmt(40*mult,0)+'%)','Dark (Vape/Melt +'+fmt(40*mult,0)+'%)','黒蝕 (蒸発/溶解 +'+fmt(40*mult,0)+'%)'):
                pick('未激活','Inactive','未発動');
              addModes(oD,pick('光灵遵神数显现: '+dTxt,'Light Manifest: '+dTxt,'顕現せし光霊: '+dTxt),
                [[1,pick('白焰','White','白焔')],[2,pick('黑蚀','Dark','黒蝕')]],1);
              addToggle(byName('魔导·秘仪'),pick('魔女的前夜礼·升华赞歌: 光灵遵神数显现效果 +75%','Witch\'s Eve Rite: Light Manifest +75%','魔女の贈り物: 顕現せし光霊効果 +75%'));
              const sub=fmt(Math.min(75,atk*.03),1);
              addToggle(byName('肇象熔炼'),pick('混沌如黑夜构成: 龙伤害额外 +'+sub+'%','Chaos Formed Like the Night: Dragon DMG +'+sub+'%','混沌を創りし闇夜: 竜ダメージ +'+sub+'%'));
            }else{
              addToggle(byName('命座1'),pick('命座1: 轮变启迪 黑蚀爆发附加150%攻击力','C1: Cycle of Enlightenment Dark Burst +150% ATK','1凸: 輪変の啓示 黒蝕爆発 +150%攻撃力'));
              addToggle(byName('命座2'),pick('命座2: 火元素伤害 +50%','C2: Pyro DMG +50%','2凸: 炎ダメージ +50%'));
              addToggle(byName('命座4'),pick('命座4: 元素爆发伤害 +40%','C4: Elemental Burst DMG +40%','4凸: 元素爆発ダメージ +40%'));
              addToggle(byName('命座6'),pick('命座6: 爆发无视防御30%/70% & 白焰减防30%','C6: Burst DEF ignore 30%/70% & White DEF -30%','6凸: 爆発防御無視30%/70% & 白焔防御-30%'));
            }
            break;
          case 125: // Columbina
            if(isTal){
              const up=fmt(Math.min(7,hp*.0002),1);
              addStatic(pick('月兆祝赐·借汝月光: 月曜基础伤害 +'+up+'%','Moonsign Benediction: Lunar base +'+up+'%','月兆の祝福: 月反応基礎 +'+up+'%'));
              const oL=byName('月诱');
              addStack(oL,pick('月亮诱发的疯狂: 暴击率 +'+((oL?.value||0)*5)+'%','Lunacy\'s Lure: CRIT Rate +'+((oL?.value||0)*5)+'%','月が呼んだ狂気: 会心率 +'+((oL?.value||0)*5)+'%'),[0,1,2,3],3);
              const lb=fmt(100*(tParams(2)[1]||0),1);
              addToggle(byName('月之领域'),pick('她的乡愁: 月曜反应伤害 +'+lb+'%','Moonlit Melancholy: Lunar DMG +'+lb+'%','彼女の郷愁: 月反応ダメージ +'+lb+'%'));
            }else{
              addToggle(byName('命座1'),pick('命座1: 12%生命值雨海护盾 & 月曜擢升 +1.5%','C1: 12% HP Sea-Rain Shield & Lunar elevation +1.5%','1凸: 12%HP雨海シールド & 月反応引き上げ +1.5%'));
              const oG=byName('命座2');
              const oMB=byName('命座2·月曜类型');
              const mbCur=oG?.value?oMB?.value||0:0;
              const mbLbl=['','月感电 (攻击力+1%HP)','月绽放 (精通+0.35%HP)','月结晶 (防御力+1%HP)'][mbCur]||'';
              const mbLblEn=['','Lunar-Charged (ATK+1%HP)','Lunar-Bloom (EM+0.35%HP)','Lunar-Crystallize (DEF+1%HP)'][mbCur]||'';
              const mbLblJp=['','月感電 (攻撃+1%HP)','月開花 (熟知+0.35%HP)','月結晶 (防御+1%HP)'][mbCur]||'';
              const c2Chip=filterChip(
                pick('命座2: 生命值 +40% & 月曜擢升 +7%'+(mbLbl?' & '+mbLbl:''),
                  'C2: HP +40% & Lunar elevation +7%'+(mbLblEn?' & '+mbLblEn:''),
                  '2凸: HP +40% & 月反応引き上げ +7%'+(mbLblJp?' & '+mbLblJp:'')),
                pick('命座2: 生命值 +40% & 月曜擢升 +7%'+(mbLbl?' & '+mbLbl:''),
                  'C2: HP +40% & Lunar elevation +7%'+(mbLblEn?' & '+mbLblEn:''),
                  '2凸: HP +40% & 月反応引き上げ +7%'+(mbLblJp?' & '+mbLblJp:'')),
                null,selEl,Boolean(oG?.value),()=>oG?.change(),A,B,$);
              const mbRow=A.G(B.be,A.a([[1,'月感电','Lunar-Charged','月感電'],[2,'月绽放','Lunar-Bloom','月開花'],[3,'月结晶','Lunar-Crystallize','月結晶']].map(([v,cn,en,jp])=>
                choiceChip(pick(cn,en,jp),mbCur===v,()=>{
                  if(mbCur===v)oMB?.change(0);
                  else{oG?.change(1);oMB?.change(v);}
                },A,$)
              ),t.p),B.aK,10,10);
              panel.push(A.u(A.a([c2Chip,A.e(null,10,null),mbRow],t.p),B.e,B.h,B.d));
              panel.push(A.e(null,10,null));
              addToggle(byName('命座3'),pick('命座3: 月曜擢升 +1.5%','C3: Lunar elevation +1.5%','3凸: 月反応引き上げ +1.5%'));
              addToggle(byName('命座4'),pick('命座4: 引力干涉强化 & 月曜擢升 +1.5%','C4: Interference bonus & Lunar elevation +1.5%','4凸: 引力干渉強化 & 月反応引き上げ +1.5%'));
              addToggle(byName('命座5'),pick('命座5: 月曜擢升 +1.5%','C5: Lunar elevation +1.5%','5凸: 月反応引き上げ +1.5%'));
              const o6=byName('命座6');
              const c6Lbl=['','水&雷暴伤+80%','水&草暴伤+80%','水&岩暴伤+80%'][o6?.value||0]||'';
              const c6En=['','Hydro/Electro CD+80%','Hydro/Dendro CD+80%','Hydro/Geo CD+80%'][o6?.value||0]||'';
              const c6Jp=['','水&雷会心ダメ+80%','水&草会心ダメ+80%','水&岩会心ダメ+80%'][o6?.value||0]||'';
              addModes(o6,pick('命座6: 月曜擢升 +7%'+(c6Lbl?' & '+c6Lbl:''),
                'C6: Lunar elevation +7%'+(c6En?' & '+c6En:''),
                '6凸: 月反応引き上げ +7%'+(c6Jp?' & '+c6Jp:'')),
                [[1,pick('月感电','Lunar-Charged','月感電')],[2,pick('月绽放','Lunar-Bloom','月開花')],[3,pick('月结晶','Lunar-Crystallize','月結晶')]],1);
            }
            break;
          case 126: // Zibai
            if(isTal){
              const up=fmt(Math.min(14,def*.007),1);
              addStatic(pick('月兆祝赐·浮明若流: 月结晶基础伤害 +'+up+'%','Moonsign Benediction: Lunar-Crystallize base +'+up+'%','月兆の祝福: 月結晶基礎 +'+up+'%'));
              addToggle(byName('太阴降'),pick('月下素娥降仙: 灵驹飞踏二段 +60%防御力 (满辉2命+550%)','The Selenic Adeptus Descends: Stride 2 +60% DEF (C2 +550%)','月下に舞い降りる天女: 霊駒二段 +60%防御力 (2凸+550%)'));
              const oG=byName('岩队友'), oW=byName('水队友');
              addStack(oG,pick('叠嶂峦岫出云: 岩队友 防御力 +'+((oG?.value||0)*15)+'%','Layered Peaks: Geo allies DEF +'+((oG?.value||0)*15)+'%','雲間に連なる山々: 岩の仲間 防御力 +'+((oG?.value||0)*15)+'%'),[0,1,2,3],2);
              addStack(oW,pick('叠嶂峦岫出云: 水队友 元素精通 +'+((Math.min(3-(oG?.value||0),oW?.value||0))*60),'Layered Peaks: Hydro allies EM +'+((Math.min(3-(oG?.value||0),oW?.value||0))*60),'雲間に連なる山々: 水の仲間 元素熟知 +'+((Math.min(3-(oG?.value||0),oW?.value||0))*60)),[0,1,2,3],1);
            }else{
              addToggle(byName('命座1'),pick('命座1: 首次灵驹飞踏二段伤害 +220%','C1: First Stride 2-Hit DMG +220%','1凸: 初回霊駒二段ダメージ +220%'));
              const o2=byName('命座2');
              const m2=o2?.value===2?pick(' & 满辉灵驹二段+550%防御力',' & Ascendant Stride 2 +550% DEF',' & 満照霊駒二段+550%防御力'):'';
              addModes(o2,pick('命座2: 月结晶伤害 +'+(o2?.value?30:0)+'%'+m2,'C2: Lunar-Crystallize DMG +'+(o2?.value?30:0)+'%'+m2,'2凸: 月結晶ダメージ +'+(o2?.value?30:0)+'%'+m2),
                [[1,pick('初辉','Nascent','初照')],[2,pick('满辉','Ascendant','満照')]],2);
              addToggle(byName('命座4'),pick('命座4: 月涣华 四段额外伤害 ×250%','C4: Moonflash 4th extra hit ×250%','4凸: 月煥華 4段追加 ×250%'));
              const o6=byName('命座6·时隙浮光');
              const n=o6?.value||0;
              addSlider(o6,pick('命座6: 月结晶擢升 +'+fmt(n*1.6,1)+'%','C6: Lunar-Crystallize elevation +'+fmt(n*1.6,1)+'%','6凸: 月結晶引き上げ +'+fmt(n*1.6,1)+'%'),
                pick('时隙浮光·超过70','Radiance above 70','70を超える光'),n>0,30);
            }
            break;
          case 128: // Varka
            if(isTal){
              addDrop(byName('转化元素'),pick('转化元素','Conversion','変化元素'),elItems,lang==='EN'?88:58);
              const atkPct=fmt(Math.min(25,atk*.01),1);
              const oT=byName('双风 / 双同色 / 两者');
              const f=[100,140,220][oT?.value||0];
              addModes(oT,pick('晓风的行军: 风伤&转化元素 +'+atkPct+'% & 倍率 '+f+'%','Dawn Wind\'s March: Anemo/Conv +'+atkPct+'% & Mult '+f+'%','暁の風の行軍: 風&変化 +'+atkPct+'% & 倍率 '+f+'%'),
                [[1,pick('双风/双同色','2 Anemo/Alike','風2/同2')],[2,pick('两者','Both','両方')]],2);
              const oO=byName('苍牙之誓');
              addStack(oO,pick('风帜的先引: 苍牙之誓 伤害 +'+fmt((oO?.value||0)*7.5,1)+'%','Wind\'s Vanguard: Fang Oath DMG +'+fmt((oO?.value||0)*7.5,1)+'%','風の御旗の導き: 蒼牙の誓い ダメージ +'+fmt((oO?.value||0)*7.5,1)+'%'),[0,1,2,3,4],4);
            }else{
              addToggle(byName('命座1'),pick('命座1: 歌中的佳酿 四风将起/苍噬 ×200%','C1: Fine Wine in Song Skill/CA ×200%','1凸: 歌の中の美酒 特殊戦技/重撃 ×200%'));
              addToggle(byName('命座2'),pick('命座2: 额外800%攻击力风元素范围伤害','C2: Extra 800% ATK Anemo AoE DMG','2凸: 追加800%攻撃力風範囲ダメージ'));
              const convLbl=valOf('转化元素')?pick(' & '+convName(valOf('转化元素'))+'伤 +20%',' & '+convName(valOf('转化元素'))+' +20%',' & '+convName(valOf('转化元素'))+' +20%'):'';
              addToggle(byName('命座4'),pick('命座4: 扩散后风伤 +20%'+convLbl,'C4: Swirl Anemo DMG +20%'+convLbl,'4凸: 拡散後 風ダメージ +20%'+convLbl));
              addToggle(byName('命座6'),pick('命座6: 每层苍牙之誓暴击伤害 +20%','C6: CRIT DMG +20% per Fang Oath stack','6凸: 蒼牙の誓い1層ごと会心ダメ +20%'));
            }
            break;
          case 129: // Lohen
            if(isTal){
              addToggle(byName('乘兴·战技等级 +1'),pick('兴尽且去来: 元素战技等级 +1','When the Mood Strikes: Skill Lv. +1','気の赴くままに: スキルLv. +1'));
              const oR=byName('争胜');
              const rMax=active.state.rivalryCap;
              addSlider(oR,pick('奇兵诡出: 争胜 '+Math.min(oR?.value||0,rMax)+' / '+rMax,'Unforeseen Strike: Rivalry '+Math.min(oR?.value||0,rMax)+' / '+rMax,'奇兵詭出: 争勝 '+Math.min(oR?.value||0,rMax)+' / '+rMax),
                pick('争胜','Rivalry','争勝'),(oR?.value||0)>0,rMax);
              addToggle(byName('奇谋状态'),GICombat.translate('奇谋状态',lang));
              addToggle(byName('队友触发冰反应'),pick('戏言的杰作: 奇谋中队友触发冰反应，攻击力 +15%（8秒）',
                'Ally Cryo reaction during Stratagem: ATK +15% (8s)',
                '奇謀中に味方が氷反応: 攻撃力 +15%（8秒）'));
              addToggle(byName('魔导·秘仪'),pick('魔导·秘仪: 镂骨彻心命中或施放爆发时争胜≥'+rMax/2+'，普攻/重击 +40% (6秒)',
                'Hexerei: Special Skill hit or Burst cast at ≥'+rMax/2+' Rivalry, NA/CA +40% (6s)',
                '魔導: 特殊戦技命中・爆発発動時の争勝≥'+rMax/2+'、通常/重撃 +40% (6秒)'));
            }else{
              addToggle(byName('命座1'),pick('命座1: 争胜上限提升至 300','C1: Rivalry cap raised to 300','1凸: 争勝上限 300'));
              addToggle(byName('命座2'),pick('命座2: 破邪之刃 500%攻击力冰元素伤害','C2: Evilbane Blade 500% ATK Cryo DMG','2凸: 破邪の刃 500%攻撃力氷ダメージ'));
              addToggle(byName('命座4'),pick('命座4: 奇谋中爆发按争胜满额计算','C4: Burst at full Rivalry during Stratagem','4凸: 奇謀中の爆発は争勝最大で計算')+' ('+active.state.rivalryCap+')');
              addToggle(byName('命座6'),pick('命座6: 镂骨彻心&爆发 暴击伤害 +175%','C6: Special Skill & Burst CRIT DMG +175%','6凸: 特殊戦技&爆発 会心ダメージ +175%'));
            }
            break;
          case 130: // Linnea
            if(isTal){
              const up=fmt(Math.min(14,def*.007),1);
              addStatic(pick('月兆祝赐·栖地考察: 月结晶基础伤害 +'+up+'%','Moonsign Benediction: Lunar-Crystallize base +'+up+'%','月兆の祝福: 月結晶基礎 +'+up+'%'));
              const oL=byName('露米 / 露米满辉');
              const sh=(oL?.value||0)*15;
              addModes(oL,pick('野外观察手记: 岩抗性 -'+sh+'%','Field Observation Notes: Geo RES -'+sh+'%','野外観察日誌: 岩元素耐性 -'+sh+'%'),
                [[1,pick('露米','Lumi','ルミ')],[2,pick('露米满辉','Ascendant','ルミ満照')]],2);
              const emAdd=fmt(def*.05,0);
              addToggle(byName('精通加成'),pick('万类博物图鉴: 元素精通 +'+emAdd,'Universal Naturalist Archive: EM +'+emAdd,'博物分類図鑑: 元素熟知 +'+emAdd));
            }else{
              const oC=byName('命座1·历览编录');
              const cMax=onOf('命座6')?10:5;
              const spent=active.state.catalog===null?pick('请选择完整组','Select complete pairs','偶数を選択'):
                (oC?.value||0)+' / '+cMax;
              addStack(oC,pick('命座1: 历览编录消耗层数 ','C1: Field Catalog stacks spent ','1凸: 記録の消費層数 ')+spent,
                cMax===10?[0,2,4,6,8,10]:[0,1,2,3,4,5],cMax===10?2:1);
              addToggle(byName('命座2'),pick('命座2: 暴击伤害 +40% & 百万吨重锤暴伤 +150%','C2: CRIT DMG +40% & Megaton Hammer CD +150%','2凸: 会心ダメ +40% & 百万トンハンマー会心+150%'));
              const o4=byName('命座4');
              addModes(o4,pick('命座4: 防御力 +'+((o4?.value||0)*25)+'%','C4: DEF +'+((o4?.value||0)*25)+'%','4凸: 防御力 +'+((o4?.value||0)*25)+'%'),
                [[1,pick('月笼谐奏','Moondrift','月籠共鳴')],[2,pick('前台叠加','On-field','出場中')]],2);
              addToggle(byName('命座6'),pick('命座6: 历览编录强化至150% & 满辉月结晶擢升 +25%','C6: Catalog ×150% & Ascendant Lunar-Crystallize elevation +25%','6凸: 記録150%化 & 満照時に月結晶引き上げ +25%'));
            }
            break;
          case 131: // Nicole
            if(isTal){
              const oG={...byName('虚己之赐 / 圣祝之引'),value:active.state.gift};
              const paid=active.state.giftPaid;
              const baseAtk=fmt(paid?.scaled||0,2),tot=fmt(paid?.total||0,2);
              addModes(oG,pick((oG?.value===2?'慕善·圣祝之引':'虚己之赐')+': 攻击力 +'+tot+' (基础'+baseAtk+')',
                (oG?.value===2?'Sacred Guidance':'Selfless Gift')+': ATK +'+tot+' (base '+baseAtk+')',
                (oG?.value===2?'聖なる祝福':'虚己の賜')+': 攻撃力 +'+tot+' (基礎'+baseAtk+')'),
                [[1,pick('虚己之赐','Gift','虚己')],[2,pick('圣祝之引','Guidance','聖祝')]],2,null,v=>{
                  if(v===1)byName('命座6·全队升变')?.change(0);
                  oG.change(oG.value===v?0:v);
                });
              addToggle(byName('魔导·秘仪'),pick('魔女的前夜礼·光自暗来: 奥迹造影 +300%攻击力','Witch\'s Eve Rite: Arcane Projection +300% ATK','魔女の贈り物: 投影 +300%攻撃力'));
            }else{
              addToggle(byName('命座1'),pick('命座1: 奥迹造影·合一 600%攻击力','C1: Arcane Projection · Unison 600% ATK','1凸: 投影・合一 600%攻撃力'));
              addToggle(byName('命座2'),pick('命座2: 攻击力额外 +300 & 圣祝火抗性 -25%','C2: Extra ATK +300 & Guidance Pyro RES -25%','2凸: 攻撃力+300 & 聖祝時炎耐性 -25%'));
              addToggle(byName('命座4'),pick('命座4: 先导之佑 全技能附加70%攻击力','C4: Guiding Blessing +70% ATK to all hits','4凸: 先導の加護 全攻撃+70%攻撃力'));
              addToggle(byName('命座6'),pick('命座6: 圣祝之引时无视防御 40%','C6: Ignore 40% DEF with Guidance','6凸: 聖祝中に防御力40%無視'));
              addToggle(byName('命座6·全队升变'),pick('命座6: 全队升变（虚己之赐转为圣祝之引）','C6: Party promotion (Gift to Guidance)','6凸: チーム全員昇格（虚己の賜を聖祝に）'));
            }
            break;
          case 133: // Sandrone
            if(isTal){
              const up=fmt(Math.min(14,atk*.007),1);
              const emAdd=fmt(Math.min(160,atk*.08),0);
              addStatic(pick('星耀祝礼·唯理为光: 星烁基础伤害 +'+up+'%','Stellar Jubilee: Stellar base +'+up+'%','星光の祝福: 星反応基礎 +'+up+'%'));
              addStatic(pick('淑女的行事准则: 元素精通 +'+emAdd,'A Lady\'s Code of Conduct: EM +'+emAdd,'淑女の礼儀作法: 元素熟知 +'+emAdd));
              addToggle(byName('解算功率超过50'),pick('悠久的演算机关: 第二枚棱晶弹 400%伤害','Eternal Speculation Engine: 2nd Prism Shot 400%','悠久の演算機関: 第2プリズム弾 400%'));
              const oT=byName('改进战术');
              addSlider(oT,pick('改进战术: 聚能光束伤害 +'+((oT?.value||0)*10)+'%','Improved Tactics: Beam DMG +'+((oT?.value||0)*10)+'%','戦術改良: 収束光線 +'+((oT?.value||0)*10)+'%'),
                pick('改进战术','Improved Tactics','戦術改良'),(oT?.value||0)>0,10);
            }else{
              addToggle(byName('命座1'),pick('命座1: 星烁反应伤害 +30%','C1: Stellar reaction DMG +30%','1凸: 星反応ダメージ +30%'));
              const oR=byName('命座2·冷凝射线');
              const rayCD=oR?.value?20+20*oR.value:0;
              addModes(oR,pick('命座2: 冷凝射线暴击伤害 +'+rayCD+'%','C2: Condensing Ray CRIT DMG +'+rayCD+'%','2凸: 冷却光線会心ダメージ +'+rayCD+'%'),
                [[1,pick('0层','0','0層')],[2,pick('1层','1','1層')],[3,pick('2层','2','2層')],[4,pick('3层','3','3層')]],4);
              addToggle(byName('命座4'),pick('命座4: 棱晶谐振炮 125%/187.5%攻击力星烁伤害','C4: Resonance Cannon 125%/187.5% ATK Stellar','4凸: 共振砲 125%/187.5%攻撃力星反応'));
              addToggle(byName('命座6'),pick('命座6: 集束型冷凝射线 4段 & 星烁擢升 +20%','C6: Focused Ray 4 hits & Stellar elevation +20%','6凸: 集束冷却光線 4段 & 星反応引き上げ +20%'));
            }
            break;
          case 150: // Odette
            if(isTal){
              const up=fmt(Math.min(14,atk*.007),1);
              const a4Pct=fmt(Math.min(30,Math.max(0,atk-1000)*.015),1);
              addStatic(pick('星耀祝礼·银晓之舞: 星烁基础伤害 +'+up+'%','Stellar Jubilee: Stellar base +'+up+'%','星光の祝福: 星反応基礎 +'+up+'%'));
              addStatic(pick('赤忱者的悲歌: 星烁反应伤害 +'+(a4Pct)+'%','Pathetique of Pateticheskaya: Stellar DMG +'+a4Pct+'%','誠実なる者の悲しき歌: 星反応 +'+a4Pct+'%'));
              const oH=byName('华彩');
              const hMax=onOf('命座1')?6:4;
              const hv=Math.min(oH?.value||0,hMax);
              addStack(oH,pick('获选者的春祭: 华彩 星烁伤害 +'+(hv*15)+'%','Spring Rite: Cadenza Stellar DMG +'+(hv*15)+'%','選ばれし者の祝祭: 華彩 星反応 +'+(hv*15)+'%'),
                hMax===6?[0,1,2,3,4,5,6]:[0,1,2,3,4],hMax);
              const sb=fmt(100*(tParams(2)[2]||0),1);
              addToggle(byName('雪鹄之梦'),pick('疾板·苍羽一梦: 星烁反应伤害 +'+sb+'%','Bluebird Finale: Stellar DMG +'+sb+'%','蒼羽一夢: 星反応ダメージ +'+sb+'%'));
            }else{
              addToggle(byName('命座1'),pick('命座1: 华彩上限 +2 & 额外300%/450%攻击力星烁','C1: Cadenza cap +2 & extra 300%/450% ATK Stellar','1凸: 華彩上限 +2 & 追加300%/450%攻撃力星反応'));
              const o2=byName('命座2'), o2T=byName('命座2·倒影');
              const tCur=o2?.value?o2T?.value||0:0;
              const shTxt=tCur===1?pick(' & 冰/雷抗性 -20%',' & Cryo/Electro RES -20%',' & 氷/雷耐性 -20%'):
                tCur===2?pick(' & 冰/风抗性 -20%',' & Cryo/Anemo RES -20%',' & 氷/風耐性 -20%'):'';
              const c2Txt=pick('命座2: 每层华彩攻击力 +7%'+shTxt,'C2: ATK +7% per Cadenza'+shTxt,'2凸: 華彩ごと攻撃力 +7%'+shTxt);
              const c2Chip=filterChip(c2Txt,c2Txt,null,selEl,Boolean(o2?.value),()=>o2?.change(),A,B,$);
              const c2Row=A.G(B.be,A.a([[1,'星超导','Stellarconduct','星超電導'],[2,'星扩散','Stellar Swirl','星拡散']].map(([v,cn,en,jp])=>
                choiceChip(pick(cn,en,jp),tCur===v,()=>{
                  if(tCur===v)o2T?.change(0);
                  else{o2?.change(1);o2T?.change(v);}
                },A,$)
              ),t.p),B.aK,10,10);
              panel.push(A.u(A.a([c2Chip,A.e(null,10,null),c2Row],t.p),B.e,B.h,B.d));
              panel.push(A.e(null,10,null));
              addToggle(byName('命座4'),pick('命座4: 协同66%/99%攻击力星烁伤害','C4: Coordinated 66%/99% ATK Stellar DMG','4凸: 連携66%/99%攻撃力星反応ダメージ'));
              addToggle(byName('命座6'),pick('命座6: 星烁擢升 +20% (华彩时额外+25%)','C6: Stellar elevation +20% (+25% w/ Cadenza)','6凸: 星反応引き上げ +20% (華彩時+25%)'));
            }
            break;
          case -2: // Traveler (Cryo)
            if(isTal){
              const up=fmt(Math.min(7,atk*.0035),1);
              const emAdd=fmt(Math.min(160,atk*.08),0);
              addStatic(pick('星耀祝礼·幻变冰镜: 星烁基础伤害 +'+up+'%','Stellar Jubilee: Stellar base +'+up+'%','星光の祝福: 星反応基礎 +'+up+'%'));
              addStatic(pick('通明的冽冰: 元素精通 +'+emAdd,'Lucent Ice: EM +'+emAdd,'透明なる冷氷: 元素熟知 +'+emAdd));
              const oC=byName('寒辉');
              const cold=active.state.cold;
              addSlider(oC,pick('聚冰成锋: 寒辉 ','Frostbound Javelin: Chill ','聚氷成鋒: 寒光 ')+cold+' / 8',
                pick('原有寒辉','Initial Chill','元の寒光'),cold>0,8);
              addToggle(byName('栗烈寒星存在'),pick('栗烈寒星存在: 辉映·星超导时冰附魔 & +80%攻击力',
                'Frost Star present: Stellarconduct Radiance grants Cryo infusion & +80% ATK',
                '栗烈寒星あり: 輝映・星超電導時に氷付与 & 攻撃力の80%加算'));
              addStack(byName('凝冰之刃'),pick('凝冰之刃: 3层触发冰凝，两段各 +140%攻击力，共得2层寒辉（15秒一次）',
                '3 blades: Frostbound CA, +140% ATK per hit, +2 Chill total (once per 15s)',
                '凝氷の刃3層: 氷凝で各段に攻撃力の140%加算、寒光を計2層獲得（15秒に1回）'),[0,1,2,3],3);
              addToggle(byName('冰凝冷却中'),pick('冰凝冷却中: 普通重击','On cooldown: regular CA','氷凝クールタイム中: 通常の重撃'));
            }else{
              const o2=byName('命座2');
              addModes(o2,pick('命座2: 元素精通 +'+((o2?.value||0)*60),'C2: EM +'+((o2?.value||0)*60),'2凸: 元素熟知 +'+((o2?.value||0)*60)),
                [[1,pick('冰晶命中','Crystal hit','氷晶命中')],[2,pick('触发星烁','Stellar','星反応')]],2);
            }
            break;
          case 140: // Vodyanitsa
            if(isTal){
              const sh=fmt(100*(tParams(1)[7]||0),1);
              addToggle(byName('战技命中'),pick('宣叙·晨声纷流: 水抗性 -'+sh+'% & 冰抗性 -'+sh+'%','Rechitativ: Sonorous Dawn: Hydro RES -'+sh+'% & Cryo RES -'+sh+'%','宣叙: 水耐性 -'+sh+'% & 氷耐性 -'+sh+'%'));
              addToggle(byName('流荡风旋'),GICombat.translate('风旋存在或引爆后5秒',lang)+': '+GICombat.translate('领唱和重唱转为星扩散',lang));
              addToggle(byName('风旋·风抗'),GICombat.translate('风旋创造或引爆后6秒',lang)+': '+GICombat.summary({anemoShred:35},lang));
              const qB=fmt(100*(tParams(2)[1]||0),1);
              addToggle(byName('遥久之歌'),pick('终奏·伴尔沉沦: 爆发伤害倍率 +'+qB+'%','Koda: Sink With Thee: Burst Mult +'+qB+'%','終奏: 爆発倍率 +'+qB+'%'));
              const isV=onOf('流荡风旋');
              const cVal=fmt(isV?Math.min(6500,Math.max(0,hp-40000)*.26):Math.min(3500,Math.max(0,hp-40000)*.14),0);
              addToggle(byName('领唱或重唱'),pick('十二弦的泪歌: '+(isV?'星扩散':'水/冰')+'附加值 +'+cVal,'Dirge of the Fandyr: '+(isV?'Stellar Swirl':'Hydro/Cryo')+' flat +'+cVal,'十二弦の涙唄: '+(isV?'星拡散':'水/氷')+'加算 +'+cVal));
            }else{
              const c1Atk=fmt(hp*.008,0);
              addToggle(byName('命座1'),pick('命座1: 遥久之歌治疗后 攻击力 +'+c1Atk,'C1: After healing ATK +'+c1Atk,'1凸: 回復後 攻撃力 +'+c1Atk));
              const isV=onOf('流荡风旋');
              addToggle(byName('命座2'),pick(isV?'命座2: 黑与白的双音 星扩散暴击伤害 +60%':'命座2: 黑与白的双音 水/冰暴击伤害 +50%',
                isV?'C2: Duet Stellar Swirl CD +60%':'C2: Duet Hydro/Cryo CD +50%',
                isV?'2凸: 二重奏 星拡散会心ダメ +60%':'2凸: 二重奏 水/氷会心ダメ +50%'));
              const o4H=byName('命座4·生命不低于40%');
              addStack(o4H,pick('命座4-1: 生命值上限 +'+((o4H?.value||0)*20)+'%','C4-1: Max HP +'+((o4H?.value||0)*20)+'%','4凸-1: HP上限 +'+((o4H?.value||0)*20)+'%'),[0,1,2,3],3);
              addToggle(byName('命座4·生命低于40%'),pick('命座4-2: 治疗量 +50%','C4-2: Healing +50%','4凸-2: 回復量 +50%'));
              addToggle(byName('命座6'),pick('命座6: 星扩散擢升 +25% & 水/冰伤 +60%','C6: Stellar Swirl elevation +25% & Hydro/Cryo +60%','6凸: 星拡散引き上げ +25% & 水/氷 +60%'));
            }
            break;
          case 143: // Vesna
            if(isTal){
              const up=fmt(Math.min(14,atk*.007),1);
              addStatic(pick('星耀祝礼·散华序饰: 星扩散基础伤害 +'+up+'%','Stellar Jubilee: Stellar Swirl base +'+up+'%','星光の祝福: 星拡散基礎 +'+up+'%'));
              addToggle(byName('巡风列装'),pick('操典·制胜有道: 巡风列装','The Art of Victory: Wind Patrol','操典: 巡風モード'));
              const oO=byName('整肃');
              addStack(oO,pick('仪典·春之行列: 整肃 灵剑伤害 +'+((oO?.value||0)*10)+'%','Rite of Spring: Spirit Blade DMG +'+((oO?.value||0)*10)+'%','春の行列: 霊剣ダメージ +'+((oO?.value||0)*10)+'%'),[0,1,2,3,4,5,6],6);
              const oN=byName('冰风人数');
              const f=onOf('命座4')?3:1;
              const nv=Math.max(1,oN?.value||1);
              const winter=active.state.radianceSwirl?
                pick('理典·冬之凯风: 攻击力 +'+(nv*6*f)+'% & 精通 +'+((4-nv)*25*f),'Truth Prevails: ATK +'+(nv*6*f)+'% & EM +'+((4-nv)*25*f),'冬の凱旋: 攻撃 +'+(nv*6*f)+'% & 熟知 +'+((4-nv)*25*f)):
                pick('理典·冬之凯风: 未生效（需要星扩散辉映）','Truth Prevails: Inactive (requires Stellar Swirl Radiance)','冬の凱旋: 無効（星拡散の輝映が必要）');
              addStack(oN,winter,[1,2,3,4],4);
            }else{
              addToggle(byName('命座1'),pick('命座1: 巡风列装 星扩散伤害 +20%','C1: Wind Patrol Stellar Swirl DMG +20%','1凸: 巡風モード 星拡散ダメージ +20%'));
              addToggle(byName('命座2'),pick('命座2: 满层整肃 攻击力 +40%','C2: Max Discipline ATK +40%','2凸: 粛正最大 攻撃力 +40%'));
              addToggle(byName('命座4'),pick('命座4: 理典·冬之凯风效果变为3倍','C4: Truth Prevails tripled','4凸: 冬の凱旋効果3倍'));
              addToggle(byName('命座6'),pick('命座6: 翔风剑·变移 & 星扩散擢升 +20%','C6: Windborne Shift & Stellar Swirl elevation +20%','6凸: 飛翔の剣・変移 & 星拡散引き上げ +20%'));
            }
            break;
          case 136: // Mitya
            if(isTal){
              const up=fmt(Math.min(14,em*.028),1);
              addStatic(pick('星耀祝礼·极密协议: 星超导基础伤害 +'+up+'%','Stellar Jubilee: Stellarconduct base +'+up+'%','星光の祝福: 星超電導基礎 +'+up+'%'));
              const oS=byName('稳态·信标');
              const sMax=onOf('命座1')?5:4;
              const sv=Math.min(oS?.value||0,sMax);
              addStack(oS,pick('基准承压测验: 稳态 元素精通 +'+(sv*30),'Baseline Stress Test: EM +'+(sv*30),'基準耐圧テスト: 元素熟知 +'+(sv*30)),
                sMax===5?[0,1,2,3,4,5]:[0,1,2,3,4],sMax);
              const spent=byName('末次引爆·消耗信标');
              const per=fmt(tParams(1)[4]*100,2);
              addStack(spent,GICombat.translate(spent.name,lang)+' '+spent.value+' · '+per+'%EM ×'+spent.value,
                Array.from({length:sMax+1},(_,i)=>i),sMax);
              const oC=byName('创造信标');
              addStack(oC,pick('超限易爆试剂: 暴击率 +'+((oC?.value||0)*5)+'%','Explosive Reagent: CRIT Rate +'+((oC?.value||0)*5)+'%','臨界爆発性試薬: 会心率 +'+((oC?.value||0)*5)+'%'),[0,1,2,3,4],4);
            }else{
              addToggle(byName('命座1'),pick('命座1: 信标上限5 & 前台暴击伤害 +40%','C1: Beacon cap 5 & active CRIT DMG +40%','1凸: 標識上限5 & 出場会心ダメ +40%'));
              const o2=byName('命座2');
              const em2=[0,123,234][o2?.value||0];
              addModes(o2,pick('命座2: 元素精通 +'+em2+' & 极星辉域冰/雷抗性 -20%','C2: EM +'+em2+' & Field Cryo/Electro RES -20%','2凸: 熟知 +'+em2+' & 領域氷/雷耐性 -20%'),
                [[1,pick('稳态 (+123)','Stable (+123)','安定 (+123)')],[2,pick('过载 (+234)','Overload (+234)','過負荷 (+234)')]],2);
              addToggle(byName('命座4'),pick('命座4: 300%元素精通星超导伤害','C4: 300% EM Stellarconduct DMG','4凸: 300%熟知星超電導ダメージ'));
              addToggle(byName('命座6'),pick('命座6: 稳态伤害 ×115% & 星超导擢升 +20%','C6: Stable DMG ×115% & Stellarconduct elevation +20%','6凸: 安定 ×115% & 星超電導引き上げ +20%'));
            }
            break;
          case 147: // Danica
            if(isTal){
              const up=fmt(Math.min(14,atk*.007),1);
              addStatic(pick('星耀祝礼·纤毫不遗: 星超导基础伤害 +'+up+'%','Stellar Jubilee: Stellarconduct base +'+up+'%','星光の祝福: 星超電導基礎 +'+up+'%'));
              const oA=byName('准雷定锚 / 辉映');
              const shTxt=oA?.value===1?pick('雷抗性 -15%','Electro RES -15%','雷元素耐性 -15%'):
                oA?.value===2?pick('雷抗性 -30% & 冰抗性 -30%','Electro RES -30% & Cryo RES -30%','雷耐性 -30% & 氷耐性 -30%'):
                pick('未激活','Inactive','未発動');
              addModes(oA,pick('古海浪的咏歌: '+shTxt,'Hymn of Ancient Waves: '+shTxt,'古波の賛歌: '+shTxt),
                [[1,pick('常态','Base','通常')],[2,pick('辉映','Radiance','輝映')]],2);
              const oS=byName('护持之志 / 荡除之志');
              const sTxt=oS?.value===1?pick('护持之志 (攻击力+20%)','Guard (ATK+20%)','護衛 (攻撃+20%)'):
                oS?.value===2?pick('荡除之志 (清扫者)','Sweep (Cleaner)','掃討 (清掃者)'):
                pick('未选择','None','未選択');
              addModes(oS,pick('应是扫除之日: '+sTxt,'Time to Clean House: '+sTxt,'掃除の時間: '+sTxt),
                [[1,pick('护持之志','Guard','護衛')],[2,pick('荡除之志','Sweep','掃討')]],1);
              const effect=active.state.c2Order?pick('清扫御令不叠加','No stacking with Decree','清掃の御令とは重複不可'):
                !oS.value?pick('请先选择形态','Choose a stance first','先に形態を選択'):
                !active.state.polarActive?pick('离开辉映暂停','Paused outside Radiance','輝映外は無効'):
                pick('退出形态后需重施','Recast after leaving stance','形態解除後は再発動');
              addToggle(byName('施放爆发'),pick('净世卫仪: 侍者强化 (20秒) ','Burst buff (20s) ','浄世衛儀: 侍者強化 (20秒) ')+effect);
            }else{
              addToggle(byName('命座1'),pick('命座1: 净世卫仪 护持×200% / 荡除×220%','C1: Burst Guard ×200% / Sweep ×220%','1凸: 爆発 護衛×200% / 掃討×220%'));
              addToggle(byName('命座2·祝歌'),pick('命座2-1: 祝歌 星超导附加80%/500%攻击力','C2-1: Hymn Stellarconduct +80%/500% ATK','2凸-1: 祝歌 星超電導+80%/500%攻撃力'));
              addToggle(byName('命座2·清扫御令'),pick('命座2-2: 清扫御令 荡除之志 ×150%','C2-2: Cleaning Decree Sweep ×150%','2凸-2: 清掃の御令 掃討 ×150%'));
              const gAdd=fmt(Math.min(40,atk*.01),1), cr=fmt(Math.min(10,atk*.005),1);
              addToggle(byName('命座6'),pick('命座6: 擢升+15% & 护持星超导+'+gAdd+'% / 荡除双暴+'+cr+'%/'+(fmt(cr*10,0))+'%',
                'C6: Elev+15% & Guard SC+'+gAdd+'% / Sweep CR+'+cr+'%/CD+'+fmt(cr*10,0)+'%',
                '6凸: 引き上げ+15% & 護衛+'+gAdd+'% / 掃討会心+'+cr+'%/'+fmt(cr*10,0)+'%'));
            }
            break;
          case 149: // Anastasya
            if(isTal){
              const up=fmt(Math.min(14,atk*.007),1);
              addStatic(pick('星耀祝礼·无染复临: 星烁基础伤害 +'+up+'%','Stellar Jubilee: Stellar base +'+up+'%','星光の祝福: 星反応基礎 +'+up+'%'));
              const oH=byName('荣勋份数');
              const mult=onOf('命座4')?1.3:1;
              const hv=oH?.value||0;
              addStack(oH,pick('煌夜的明威: 荣勋 暴击伤害 +'+fmt(hv*12*mult,1)+'%'+(onOf('命座1')?' & 攻击力 +'+fmt(hv*15*mult,1)+'%':''),
                'Radiant Reign: Medal CD +'+fmt(hv*12*mult,1)+'%'+(onOf('命座1')?' & ATK +'+fmt(hv*15*mult,1)+'%':''),
                '煌夜の威厳: 勲章 会心ダメ +'+fmt(hv*12*mult,1)+'%'+(onOf('命座1')?' & 攻撃 +'+fmt(hv*15*mult,1)+'%':'')),[0,1,2,3,4],4);
              const sb=fmt(100*(tParams(2)[1]||0),1);
              addToggle(byName('致新世界'),pick('致新世界: 星烁反应伤害 +'+sb+'%','To the New World: Stellar DMG +'+sb+'%','新世界へ: 星反応ダメージ +'+sb+'%'));
            }else{
              addToggle(byName('命座1'),pick('命座1: 荣勋 冰角色攻击力 +15% / 其他精通 +60','C1: Medal Cryo ATK +15% / other EM +60','1凸: 勲章 氷攻撃力 +15% / 他熟知 +60'));
              const o2=byName('命座2');
              const g2=o2?.value===1?pick('慈爱 (星烁暴伤+50%)','Compassion (Stellar CD+50%)','慈愛 (星反応会心+50%)'):
                o2?.value===2?pick('荣耀 (普攻/永夜/裁灭×130%)','Glory (NA/Burst/Doom ×130%)','栄光 (通常/爆発/殲滅×130%)'):'';
              addModes(o2,pick('命座2: 星烁擢升 +5%'+(g2?' & '+g2:''),'C2: Stellar elevation +5%'+(g2?' & '+g2:''),'2凸: 星反応引き上げ +5%'+(g2?' & '+g2:'')),
                [[1,pick('慈爱','Compassion','慈愛')],[2,pick('荣耀','Glory','栄光')]],1);
              addToggle(byName('命座4'),pick('命座4: 荣勋全部效果变为 130%','C4: All Medal effects ×130%','4凸: 勲章の全効果130%化'));
              const o6=byName('命座6');
              const g6=o6?.value===1?pick('慈爱·凯旋 (擢升+10% & ×200%)','Compassion (Elev+10% & ×200%)','慈愛 (引上+10% & ×200%)'):
                o6?.value===2?pick('荣耀·裁灭三段 (擢升+20% & ×250%)','Glory (Elev+20% & ×250%)','栄光 (引上+20% & ×250%)'):'';
              addModes(o6,pick('命座6: '+(g6||pick('慈爱 / 荣耀','Compassion / Glory','慈愛 / 栄光')),
                'C6: '+(g6||'Compassion / Glory'),'6凸: '+(g6||'慈愛 / 栄光')),
                [[1,pick('慈爱·凯旋','Triumph','慈愛・凱旋')],[2,pick('荣耀·裁灭三段','Final Doom','栄光・裁滅三段')]],1);
            }
            break;
        }
        if(panel.length)out.push(A.e(A.u(A.a(panel,t.p),B.e,B.h,B.d),null,Infinity));
        continue;
      }
      const staticChips=[];
      if(section==='character'){
        const always=grp.probe(zeroMap,0);
        const alwaysText=GICombat.summary(always,lang);
        if(alwaysText)staticChips.push(filterChip(GICombat.translate('常驻',lang)+': '+alwaysText,'',bg,sel,true,()=>{},A,B,$));
      }else{
        for(let rank=1;rank<=active.state.cons;rank++){
          const d=diffGains(grp.probe(zeroMap,rank),grp.probe(zeroMap,rank-1));
          const txt=GICombat.summary(d,lang);
          if(txt){
            const cLabel=lang==='CN'?'命座'+rank:lang==='JP'?rank+'凸':'C'+rank;
            staticChips.push(filterChip(cLabel+': '+txt,'',bg,sel,true,()=>{},A,B,$));
          }
        }
      }
      const toggles=[];
      for(const o of filtered){
        if(o.max===1){
          const {text:dt}=optionDeltaText(grp,o,zeroMap,maxMap,false,lang);
          const tText=GICombat.translate(o.name,lang)+(dt?': '+dt:'');
          toggles.push(filterChip(tText,'',bg,sel,o.value>0,()=>o.change(),A,B,$));
        }
      }
      const allChips=[...staticChips,...toggles];
      if(allChips.length){
        panel.push(A.G(B.be,A.a(allChips,t.p),B.aK,10,10));
        panel.push(A.e(null,10,null));
      }
      for(const o of filtered){
        if(o.max>=2&&o.max<=7){
          if(section==='character'&&source==='10000102'&&o.name==='逐浪心得'){
            const pct=o.value*15;
            const txt=lang==='CN'?'纳塔最好的向导: 爆瀑飞弹伤害+'+pct+'%生命值上限':
              lang==='JP'?'ナタのナンバーワンガイド: 爆瀑ロケットダメージ+HP上限'+pct+'%':
              "Natlan's Greatest Guide: Boomsharka-laka DMG +"+pct+'% Max HP';
            const chip=filterChip(txt,txt,null,B.x,o.value>0,()=>o.change(o.value>0?0:3),A,B,$);
            const choicesRow=A.G(B.be,A.a([0,1,2,3].map(v=>choiceChip(String(v),o.value===v,()=>o.change(v),A,$)),t.p),B.aK,10,10);
            panel.push(A.u(A.a([chip,A.e(null,10,null),choicesRow],t.p),B.e,B.h,B.d));
            panel.push(A.e(null,10,null));
            continue;
          }
          panel.push(discreteBlock(grp,o,zeroMap,maxMap,bg,sel,'',undefined,'',A,B,t,$,lang,true));
          panel.push(A.e(null,10,null));
        }
      }
      for(const o of filtered){
        if(o.max>=8){
          if(section==='character'&&source==='10000095'&&o.name==='全队生命之契 / 1000')continue;
          panel.push(sliderRow(GICombat.translate(o.name,lang),o.value,o.min,o.max,sel,bg,n=>o.change(n),A,B,t,$));
          panel.push(A.e(null,10,null));
        }
      }
      if(section==='character'&&source==='10000095'){
        const bol=filtered.find(o=>o.name==='全队生命之契 / 1000');
        if(bol){
          const healPct=bol.value*3;
          const bolTxt=lang==='CN'?'细致入微的诊疗: 治疗加成 +'+healPct+'%':
            lang==='JP'?'丁寧な診療: 与える治療効果 +'+healPct+'%':
            'Detailed Diagnosis, Thorough Treatment: Healing Bonus +'+healPct+'%';
          panel.push(A.G(B.be,A.a([filterChip(bolTxt,bolTxt,bg,sel,true,()=>{},A,B,$)],t.p),B.aK,10,10));
          panel.push(A.e(null,6,null));
          panel.push(sliderRow(GICombat.translate('全队生命之契',lang),bol.value*1000,0,10000,sel,bg,n=>bol.change(Math.round(n/1000)),A,B,t,$,10));
          panel.push(A.e(null,10,null));
        }
      }
      if(panel.length)out.push(A.e(A.u(A.a(panel,t.p),B.e,B.h,B.d),null,Infinity));
    }
  }
  function reactions(out,view,ctx,A,B,$,t){
    const v=active,lang=locale(A,ctx);
    const listType=t?.p;
    const entries=GICombat.contributions(v,2*reactionBase(v.state.level));
    if(v.state.swirlCrit)for(const [el,n] of [['pyro',$.baI],['cryo',$.baF],['hydro',$.baH],['electro',$.baG]]){
      const colors=B.cb.h(0,el);
      out.push(A.e(null,10,null),view.hk(B.c,GICombat.translate('命座6·扩散暴击',lang)+' · '+A.b({pyro:'Pyro',cryo:'Cryo',hydro:'Hydro',electro:'Electro'}[el]),
        ...[500,700,900].map(i=>colors.b.h(0,i)),n,n*1.3,n*2));
    }
    if(entries.length){
      out.push(A.e(null,10,null),A.a2(GICombat.translate('反应伤害·单人贡献（未作队伍加权）',lang),null));
      for(const row of entries){
        const colors=B.cb.h(0,row.el);
        const shades=[500,700,900].map(i=>colors.b.h(0,i));
        // The expandable Melt line always starts from an unamplified contribution.
        const values=GICombat.reaction(row,v,$,false);
        const mainRow=view.hk(B.c,GICombat.translate(row.name,lang),...shades,...values);
        if(row.reaction==='starSwirl'&&row.el==='cryo'){
          const factor=GICombat.amplify('cryo',{state:{amplify:2}},$);
          const pct=Number((100*factor).toFixed(1));
          const meltRow=view.hk(B.n,A.b('Melt')+':('+pct+'%)',...shades,...values.map(n=>n*factor));
          const source=GICombat.translate('伤害源为本次风旋最后一次反应星扩散·风的触发者',lang);
          const note=GICombat.translate('仅当前角色为伤害源或两者系数相同时可等价拆分',lang);
          const children=[meltRow,A.a2(source,null),A.a2(note,null),A.e(null,10,null)];
          out.push(A.e(null,10,null),A.aO(A.a(children,listType),new A.z(0,0,0,0),false,new A.z(0,0,0,0),mainRow));
        }else{
          out.push(A.e(null,10,null),mainRow);
        }
      }
    }
  }

  // Keep the legacy build format. The optional string survives native
  // JSON export and local saves; loading an old build clears new toggles.
  function serialize(){
    const data={};
    for(const {source,options} of groups){
      if(source==='10000109'&&choices[source]?.['命座1']&&Number.isFinite(choices[source].markEM))
        (data[source]??={}).markEM=choices[source].markEM;
      for(const {name,value} of options){
        const splitVortex=name==='风旋·风抗'&&choices[source]?.['流荡风旋'];
        if(splitVortex||Object.hasOwn(choices[source]||{},name))(data[source]??={})[name]=value;
      }
    }
    return Object.keys(data).length?JSON.stringify(data):'';
  }
  function restore(text){
    lastCharacter=undefined;
    for(const key of Object.keys(choices))delete choices[key];
    if(typeof text!=='string'||!text)return;
    let data;
    try{data=JSON.parse(text)}catch{return}
    for(const [source,params] of Object.entries(data||{})){
      if(!/^(?:party(?::polestar|:moonsign)?|reaction|(?:party:)?\d{5,8}(?:-[12])?)$/.test(source)||!params)continue;
      const values=Object.entries(params).filter(([,v])=>Number.isFinite(v));
      if(values.length)choices[source]=Object.fromEntries(values);
      // Only the old party dropdown used 1 as its C6 default. Keep personal odd values unresolved.
      const opt=choices[source];
      // Legacy saves used one switch for both the 5s change and 6s RES window.
      if((source==='10000140'||source==='party:10000140')&&opt?.['流荡风旋'])
        opt['风旋·风抗']??=1;
      if(source==='party:10000130'&&opt?.['6命']&&opt['层数']===1)opt['层数']=2;
    }
  }
  function importTalents(model){
    const ch=characters[model.y];
    if(!ch)return false;
    // Enka gives the base talent levels. Add the correct C3 and C5 slots
    // once, including Normal Attack constellations.
    for(const rank of [3,5])if(model.ax>=rank&&ch.constellation[rank-1]){
      const field=['Q','as','at'][GICombat.talentSlot(ch,rank)];
      model[field]=Math.min(15,model[field]+3);
    }
    model.q();
    return true;
  }
  function formatRowTitle(row,factor){
    const repeats=row.count||1;
    let expr=GICombat.formula(row.terms);
    if(row.extra)expr+='+'+GICombat.formula(row.extra);
    const multiTerm=row.terms.length+(row.extra?row.extra.length:0)>1;
    const factorStr=factor!==1?' ×'+Number((factor*100).toFixed(1))+'%':'';
    if(repeats>1&&multiTerm&&!factorStr)return row.name+':('+expr+')×'+repeats;
    const countStr=repeats>1?' ×'+repeats:'';
    return row.name+':('+expr+factorStr+countStr+')';
  }
  // Preview each alternative independently. Only parts of a fixed sequence
  // share charges. A rerender, CRIT column or Melt preview never spends one.
  function allocateBedrest(rows,rest,lang){
    if(!rest)return;
    const grant=(row,left,copies=1)=>{
      if(row.type!=='skill'||row.utility||row.reaction)return left;
      const hits=(row.count||1)*copies, used=Math.min(left,hits);
      // Native wi multiplies the entire single-hit result by the hit count.
      // Offset the unbuffed hits only, keeping other flat damage unchanged.
      row.bedrestOffset=rest.value*(used/hits-1);
      row.bedrestLabel=' · '+GICombat.translate('静养计数',lang)+' '+used+'/'+hits;
      return left-used;
    };
    for(const row of rows)if(!row.parts)grant(row,rest.stacks);
    for(const total of rows)if(total.parts){
      let left=rest.stacks;
      for(const part of total.parts){
        const copies=part.mult||1;
        if(copies>1)part.row={...part.row}; // preserve the single-hit alternative
        left=grant(part.row,left,copies);
      }
    }
  }
  function nativeParams(row,factor,A,t){
    const terms=row.bedrestOffset?[...row.terms,['fix',row.bedrestOffset]]:row.terms;
    return A.a(terms.map(([key,n])=>{
      const f=new A.f();
      // A Ruin offset represents excluded ATK scaling, not an external flat grant.
      f.j(key==='fix'&&!row.exitsFlash?n:n*factor,key);
      return f;
    }),t.h);
  }
  function evalAtomic(r,v,$,A,t){
    const repeats=r.count||1;
    if(r.reaction)return GICombat.reaction(r,v,$).map(n=>n*repeats);
    const factor=!r.utility&&r.factor&&r.factor!==1?r.factor:1;
    const params=nativeParams(r,factor,A,t);
    const bonus=r.bonus?[r.bonus]:[];
    return ['nc','exp','c'].map(mode=>A.cD(params,bonus,r.el,r.type,mode,r.cd||0,r.cr||0,'',r.ignore||0,false)*repeats);
  }
  function rows(out,index,view,ctx,A,B,t,$){
    const ch=characters[$.l],v=active;
    if(!ch&&!v.procHP&&!v.procAtk&&!v.projection&&!v.unison&&!v.state.bloomCrit)return;
    const lang=locale(A,ctx);
    const chEntries=ch?GICombat.attacks(ch,index,v,lang):[];
    allocateBedrest(chEntries,v.state.bedrest,lang);
    const extraSlot=GICombat.hideNA($.l)?1:0;
    const extraEntries=[];
    if(index===extraSlot&&v.projection)extraEntries.push({name:GICombat.translate('奥迹造影',lang),el:v.state.element,
      type:'other',terms:[['allatk',v.projection],...(v.projectionFlat?[['fix',v.projectionFlat]]:[])]});
    if(index===extraSlot&&v.unison)extraEntries.push({name:GICombat.translate('奥迹造影·合一',lang),el:v.state.element,
      type:'other',terms:[['allatk',v.unison],...(v.projectionFlat?[['fix',v.projectionFlat]]:[])]});
    if(index===extraSlot&&(v.procHP||v.procAtk))extraEntries.push({name:label($.mm().ay,A,ctx),el:'physical',
      type:'other',terms:[[v.procHP?'allHP':'allatk',v.procHP||v.procAtk]]});
    let entries;
    const FOLD_NA_IDS=new Set(['10000099','10000005-1','10000007-1','10000005-2','10000007-2','10000119','10000143']);
    if(FOLD_NA_IDS.has($.l)&&index===0&&chEntries.length){
      const totalRow=chEntries.find(r=>r.parts&&r.type==='normal'&&/普通攻击|Normal Attack|通常攻撃/.test(r.name))||chEntries.find(r=>r.parts);
      const outsideRows=chEntries.filter(r=>r.type==='charged'||(!r.parts&&r.reaction&&!r.convertedNormal));
      const foldedRows=chEntries.filter(r=>r!==totalRow&&!outsideRows.includes(r));
      if(totalRow){
        const sum=[0,0,0];
        for(const p of totalRow.parts){
          const vals=evalAtomic(p.row,v,$,A,t);
          const m=p.mult||1;
          for(let i=0;i<3;i++)sum[i]+=vals[i]*m;
        }
        const colors=B.cb.h(0,totalRow.el);
        const shades=[500,700,900].map(i=>colors.b.h(0,i));
        const header=view.hk(B.c,A.b('Normal Attack Damage')+'/'+A.b('per loop')+':',...shades,...sum);
        const children=[];
        for(const r of foldedRows){
          if(r.convertedNormal){
            children.push(view.hk(B.c,formatRowTitle(r,1)+' · '+GICombat.translate('月绽放',lang),
              ...shades,...evalAtomic(r,v,$,A,t)),A.e(null,10,null));
            continue;
          }
          if(r.parts){
            const s=[0,0,0];
            for(const p of r.parts){
              const vals=evalAtomic(p.row,v,$,A,t);
              const m=p.mult||1;
              for(let i=0;i<3;i++)s[i]+=vals[i]*m;
            }
            const rc=B.cb.h(0,r.el);
            children.push(view.hk(B.c,r.name+':',...[500,700,900].map(i=>rc.b.h(0,i)),...s),A.e(null,10,null));
            continue;
          }
          const factor=!r.utility&&!r.reaction&&r.factor&&r.factor!==1?r.factor:1;
          const params=nativeParams(r,factor,A,t);
          children.push(view.wi(B.c,formatRowTitle(r,factor),params,r.bonus?[r.bonus]:[],r.el,r.type,r.count||1,r.cd||0,r.cr||0,r.ignore||0),A.e(null,10,null));
        }
        out.push(A.aO(A.a(children,t.p),new A.z(0,0,0,0),false,new A.z(0,0,0,0),header),A.e(null,10,null));
      }
      entries=[...outsideRows,...extraEntries];
    }else{
      entries=[...chEntries,...extraEntries];
    }
    for(const row of entries){
      if(row.parts){
        const sum=[0,0,0];
        for(const p of row.parts){
          const vals=evalAtomic(p.row,v,$,A,t);
          const m=p.mult||1;
          for(let i=0;i<3;i++)sum[i]+=vals[i]*m;
        }
        const colors=B.cb.h(0,row.el);
        const shades=[500,700,900].map(i=>colors.b.h(0,i));
        const mainRow=view.hk(B.c,row.name+':',...shades,...sum);
        const pureEl=row.parts.every(p=>!p.row.reaction&&p.row.el===row.el)?row.el:null;
        if(pureEl==='cryo'){
          const pct=Number((1.5*$.bG).toFixed(1));
          const melt=view.hk(B.n,A.b('Melt')+':('+pct+'%)',...shades,...sum.map(n=>n*1.5*$.bG/100));
          out.push(A.aO(A.a([melt,A.e(null,10,null)],t.p),new A.z(0,0,0,0),false,new A.z(0,0,0,0),mainRow));
        }else if(pureEl==='hydro'){
          const pct=Number((2*$.a7).toFixed(1));
          const vape=view.hk(B.z,A.b('Vaporize')+':('+pct+'%)',...shades,...sum.map(n=>n*2*$.a7/100));
          out.push(A.aO(A.a([vape,A.e(null,10,null)],t.p),new A.z(0,0,0,0),false,new A.z(0,0,0,0),mainRow));
        }else if(pureEl==='pyro'){
          const vp=Number((1.5*$.a7).toFixed(1)), mp=Number((2*$.bG).toFixed(1));
          const vape=view.hk(B.n,A.b('Vaporize')+':('+vp+'%)',...shades,...sum.map(n=>n*1.5*$.a7/100));
          const melt=view.hk(B.n,A.b('Melt')+':('+mp+'%)',...shades,...sum.map(n=>n*2*$.bG/100));
          out.push(A.aO(A.a([vape,A.e(null,10,null),melt,A.e(null,10,null)],t.p),new A.z(0,0,0,0),false,new A.z(0,0,0,0),mainRow));
        }else{
          out.push(mainRow);
        }
        out.push(A.e(null,10,null));
        continue;
      }
      const {name,el,type,terms}=row;
      const factor=!row.utility&&!row.reaction&&row.factor&&row.factor!==1?row.factor:1;
      const repeats=row.count||1;
      if(row.utility){
        let n=GICombat.base(terms,$)*(row.utility==='heal'?1+$.df/100+($.eN||0)/100:1)*(row.factor||1);
        if(row.cap!==undefined)n=Math.min(n,row.cap);
        if(row.floor!==undefined)n=Math.max(n,row.floor);
        const expr=GICombat.formula(terms);
        const text=name+':'+Number(n.toFixed(1))+'('+expr+')';
        if(row.utility==='heal')out.push(A.m7(B.c,text,B.cq,n));
        else if(row.utility==='shield')out.push(A.m7(B.c,text,B.bN,n));
        else out.push(A.a2(text,headerStyle(A,B)));
      }else if(row.reaction){
        let title=formatRowTitle(row,row.factor&&row.factor!==1?row.factor:1);
        if(row.requiresHymn)title+=' · '+GICombat.translate(v.state.hymn?'祷歌转化·单次':'需苍色祷歌·未生效',lang);
        if(row.receivesHymn&&!row.consumesHymn)title+=' · '+GICombat.translate('享受祷歌且不消耗',lang);
        const values=GICombat.reaction(row,v,$).map(n=>n*repeats);
        const colors=B.cb.h(0,el);
        out.push(view.hk(B.c,title,...[500,700,900].map(i=>colors.b.h(0,i)),...values));
      }else{
        const params=nativeParams(row,factor,A,t);
        const title=formatRowTitle(row,factor)+(row.bedrestLabel||'');
        const bonus=row.bonus?[row.bonus]:[];
        const mainRow=view.wi(B.c,title,params,bonus,el,type,repeats,row.cd||0,row.cr||0,row.ignore||0);
        if(el==='cryo'){
          const pct=Number((1.5*$.bG).toFixed(1));
          const melt=view.wi(B.n,A.b('Melt')+':('+pct+'%)',params,bonus,el,type,repeats*1.5*$.bG/100,row.cd||0,row.cr||0,row.ignore||0);
          out.push(A.aO(A.a([melt,A.e(null,10,null)],t.p),new A.z(0,0,0,0),false,new A.z(0,0,0,0),mainRow));
        }else if(el==='hydro'){
          const pct=Number((2*$.a7).toFixed(1));
          const vape=view.wi(B.z,A.b('Vaporize')+':('+pct+'%)',params,bonus,el,type,repeats*2*$.a7/100,row.cd||0,row.cr||0,row.ignore||0);
          out.push(A.aO(A.a([vape,A.e(null,10,null)],t.p),new A.z(0,0,0,0),false,new A.z(0,0,0,0),mainRow));
        }else if(el==='pyro'){
          const vp=Number((1.5*$.a7).toFixed(1)), mp=Number((2*$.bG).toFixed(1));
          const vape=view.wi(B.n,A.b('Vaporize')+':('+vp+'%)',params,bonus,el,type,repeats*1.5*$.a7/100,row.cd||0,row.cr||0,row.ignore||0);
          const melt=view.wi(B.n,A.b('Melt')+':('+mp+'%)',params,bonus,el,type,repeats*2*$.bG/100,row.cd||0,row.cr||0,row.ignore||0);
          out.push(A.aO(A.a([vape,A.e(null,10,null),melt,A.e(null,10,null)],t.p),new A.z(0,0,0,0),false,new A.z(0,0,0,0),mainRow));
        }else{
          out.push(mainRow);
        }
      }
      out.push(A.e(null,10,null));
    }
    if(index===2&&nascentBloom()){
      const rate=bloomCrit($);
      const colors=B.cb.h(0,'dendro');
      for(const [name,value] of [['绽放',$.b2Y],['超绽放',$.b3F],['烈绽放',$.b30]])
        out.push(view.hk(B.c,GICombat.translate(name,lang),...[500,700,900].map(i=>colors.b.h(0,i)),
          value,value*(1+rate),value*2));
    }
  }
  return {levels,levelIndex,reactionBase,defaultWeapon,hideNA:GICombat.hideNA,character,weapon,sets,weaponMenu,prepare,bonuses,breakdown,ignoreDef,bloomCrit,crit,flat,options,rows,reactions,serialize,restore,importTalents,label};
})();
