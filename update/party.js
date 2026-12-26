// Independent, optional ally effects for the existing Usual Buffs panel.
// Each talent, skill, burst, constellation, and equipment mode is its own
// toggle chip, with inline dropdowns for levels/stacks/refinement and
// centered sliders shown when a stat-scaling effect is active.
const GIParty = (() => {
  const toId=code=>typeof code==='string'&&!Number.isFinite(+code)?code:code<0?'10000005'+code:String(code<1000?10000000+code:code);
  const unlock={ '-1':1,97:4,99:2,100:4,101:2,105:6,108:4,121:1,128:4 };
  const groups=[
    ['artifact',[15037,15041,15042,15045,15048]],
    ['character',[
      'polestar','moonsign',
      95,97,99,100,101,103,105,106,107,
      -1,-2,108,109,110,112,113,114,
      116,119,120,121,122,123,124,125,126,127,128,129,130,131,132,
      133,136,137,140,143,147,148,149,150
    ]],
    ['weapon',[11516,11518,12517,13514,13515,14517,14520,14523,14524,15437,15516]]
  ];
  const meta={
    moonsign:['非月兆角色','月曜增伤','Non-Moonsign','Lunar DMG','月兆を持たないキャラ','月反応ダメージ'],
    polestar:['极星辉域','冰雷伤/物理抗性','Polestar Field','Cryo·Electro/Phys RES','極星領域','氷雷ダメージ/物理耐性'],
    15037:['烬城4','增伤','Scroll 4pc','DMG','絵巻4','ダメージ'],
    15041:['穹境4','月曜','Night 4pc','Lunar','穹境4','月反応'],
    15042:['纺月4','精通/月曜','Silken Moon 4pc','EM/Lunar','紡月4','熟知/月反応'],
    15045:['天之美赐4','增伤','Celestial Gift 4pc','DMG','天からの贈り物4','ダメージ'],
    15048:['炉火4','星烁','Furnace 4pc','Stellar','炉炎4','星反応'],
    '-1':['1命','增伤','C1','DMG','1凸','ダメージ'],
    '-2':['天赋/命座','星烁基础提升','Talent/Cons','Stellar base','天賦/命ノ星座','星反応基礎アップ'],
    95:['天赋/命座','后台战技/水抗性','Talent/Cons','Off-field Skill/Hydro RES','天賦/命ノ星座','待機中スキル/水耐性'],
    97:['4命','元素精通 +80','C4','EM +80','4凸','熟知 +80'],
    99:['2命','草抗性 -30%','C2','Dendro RES -30%','2凸','草元素耐性 -30%'],
    100:['4命','防御力','C4','DEF','4凸','防御力'],
    101:['2命','草抗性 -30%','C2','Dendro RES -30%','2凸','草元素耐性 -30%'],
    103:['战技/命座','抗性/增伤','Skill/Cons','RES shred/DMG','スキル/命ノ星座','耐性低下/ダメージ'],
    105:['6命','攻击力','C6','ATK','6凸','攻撃力'],
    106:['天赋/2命','增伤/减防','Talent/C2','DMG/DEF shred','天賦/2凸','ダメージ/防御力低下'],
    107:['天赋/命座','火水抗性/精通','Talent/Cons','Pyro·Hydro RES/EM','天賦/命ノ星座','炎水耐性低下/熟知'],
    108:['4命','元素精通 +60','C4','EM +60','4凸','熟知 +60'],
    109:['战技/命座','扩散/星扩散','Skill/Cons','Swirl/Stellar Swirl','スキル/命ノ星座','拡散/星拡散'],
    110:['爆发/命座','攻击力/增伤','Burst/Cons','ATK/DMG','爆発/命ノ星座','攻撃力/ダメージ'],
    112:['天赋/命座','水冰抗性/冰暴伤','Talent/Cons','Hydro·Cryo RES/Cryo CD','天賦/命ノ星座','水氷耐性低下/氷会心'],
    113:['天赋/2命','扩散/感电/星扩散','Talent/C2','Swirl/EC/Stellar Swirl','天賦/2凸','拡散/感電/星拡散'],
    114:['诸武相授','战技等级','Mentorship','Skill Lv.','武芸伝授','スキルLv.'],
    116:['天赋/1命','月感电/精通','Talent/C1','Lunar-Charged/EM','天賦/1凸','月感電/熟知'],
    119:['战技/爆发','水草抗性/月绽放','Skill/Burst','Hydro·Dendro RES/Bloom','スキル/爆発','水草耐性低下/月開花'],
    120:['天赋/命座','月感电/雷抗性','Talent/Cons','Lunar-Charged/Electro RES','天賦/命ノ星座','月感電/雷耐性低下'],
    121:['1命/6命','精通/月曜','C1/C6','EM/Lunar','1凸/6凸','熟知/月反応'],
    122:['天赋/4命','月绽放/草抗性','Talent/C4','Lunar-Bloom/Dendro RES','天賦/4凸','月開花/草耐性低下'],
    123:['天赋/命座','抗性/增伤/减防','Talent/Cons','RES/DMG/DEF shred','天賦/命ノ星座','耐性低下/ダメージ/防御'],
    124:['天赋/6命','精通/双暴','Talent/C6','EM/CR·CD','天賦/6凸','熟知/会心'],
    125:['爆发/命座','月曜增伤/擢升','Burst/Cons','Lunar DMG/Elevation','爆発/命ノ星座','月反応ダメージ/引き上げ'],
    126:['天赋/2命','月结晶','Talent/C2','Lunar-Crystallize','天賦/2凸','月結晶'],
    127:['战技/爆发/命座','岩伤/月结晶','Skill/Burst/Cons','Geo/Lunar-Crystallize','スキル/爆発/命ノ星座','岩/月結晶'],
    128:['4命','风伤/扩散元素','C4','Anemo/Swirl El','4凸','風/拡散元素'],
    129:['天赋/2命','攻击力/精通','Talent/C2','ATK/EM','天賦/2凸','攻撃力/熟知'],
    130:['天赋/命座','岩抗性/月结晶','Talent/Cons','Geo RES/Lunar-Crystallize','天賦/命ノ星座','岩耐性低下/月結晶'],
    131:['战技/爆发','攻击力/投影/抗性','Skill/Burst','ATK/Projection/RES','スキル/爆発','攻撃力/投影/耐性低下'],
    132:['天赋/6命','增伤/攻击力','Talent/C6','DMG/ATK','天賦/6凸','ダメージ/攻撃力'],
    133:['天赋/1命','星烁提升','Talent/C1','Stellar bonus','天賦/1凸','星反応強化'],
    136:['天赋/命座','星超导/精通/抗性','Talent/Cons','Stellarconduct/EM/RES','天賦/命ノ星座','星超電導/熟知/耐性低下'],
    137:['攻斥/命座','雷伤/星超导附加','Directive/Cons','Electro/Stellarconduct flat','指令/命ノ星座','雷/星超電導加算'],
    140:['战技/爆发','水冰风抗性/星扩散','Skill/Burst','Hydro·Cryo·Anemo RES/Swirl','スキル/爆発','水氷風耐性低下/星拡散'],
    143:['天赋','星扩散基础提升','Talent','Stellar Swirl base','天賦','星拡散基礎アップ'],
    147:['天赋/爆发','雷冰抗性/星超导','Talent/Burst','Electro·Cryo RES/Conduct','天賦/爆発','雷氷耐性低下/星超電導'],
    148:['战技/6命','攻击力/精通/星超导','Skill/C6','ATK/EM/Stellarconduct','スキル/6凸','攻撃力/熟知/星超電導'],
    149:['天赋/爆发','暴伤/星烁','Talent/Burst','CD/Stellar','天賦/爆発','会心ダメージ/星反応'],
    150:['天赋/命座','星烁/攻击力/抗性','Talent/Cons','Stellar/ATK/RES','天賦/命ノ星座','星反応/攻撃力/耐性低下'],
    14524:['','生命转攻击力','','HP to ATK','','HP→攻撃力']
  };
  const elements={
    polestar:'cryo',moonsign:'hydro',
    '-1':'pyro','-2':'cryo',95:'hydro',97:'electro',99:'dendro',100:'geo',101:'dendro',
    103:'geo',105:'electro',106:'pyro',107:'cryo',108:'anemo',109:'anemo',110:'electro',
    112:'cryo',113:'anemo',114:'cryo',116:'electro',119:'dendro',120:'electro',121:'hydro',122:'dendro',
    123:'pyro',124:'anemo',125:'hydro',126:'geo',127:'geo',128:'anemo',129:'cryo',130:'geo',131:'pyro',
    132:'anemo',133:'cryo',136:'electro',137:'electro',140:'hydro',143:'anemo',147:'electro',
    148:'electro',149:'cryo',150:'cryo'
  };
  function configure(model,state,group){
    for(const [,codes] of groups){
      for(const code of codes){
        if(code==='polestar'){
          if(state.polarConfigured)continue;
          group('party:polestar',(choose,add)=>apply('polestar',state,choose,add));
          continue;
        }
        const key=toId(code);
        // A character may not act as their own teammate. Prevent the same
        // named team-wide equipment effect from stacking with itself.
        if(key===model.y||key===model.ay)continue;
        // A teammate can still trigger the wearer's inactive Moon set.
        if(key===model.cx&&key===model.cy&&
          (![15041,15042].includes(code)||state.moonlights?.[code]))continue;
        if(code<0&&model.y?.includes('-'))continue;
        group('party:'+key,(choose,add)=>apply(code,state,choose,add));
      }
    }
  }
  // The same passive applies to the selected character and to allies.
  function rescue(points,c2,add){
    const stacks=c2?Math.min(200,points+4*Math.max(0,points-60)):Math.min(150,points);
    add('swirl electroCharged',1.5*stacks);
    add('lunarCharged',.2*stacks);
    add('starSwirl',.24*stacks);
  }
  function lampOath(active,full,c6,add){
    if(!active)return;
    add('geoCR',c6?10:5);add('geoCD',c6?30:10);
    if(full)add('em',c6?80:50);
  }
  function songBonus(hp,vortex){
    const excess=Math.max(0,hp-40000);
    return vortex?['starSwirlFlat',Math.min(6500,excess*.26)]:
      ['hydroFlat cryoFlat',Math.min(3500,excess*.14)];
  }
  function songEffects(c,vortex,song,on,add){
    if(c>=2&&on('黑与白的双音')){
      if(vortex)add('starSwirlCD',60);
      else add('hydroCD cryoCD',50);
    }
    if(c>=6&&song){
      add('starSwirlElevation',25);
      add('hydro cryo',60);
    }
  }
  function catalogBonus(def,c,stacks,hammer=false){
    // Inputs are actual stacks spent. Only complete groups have a known bonus.
    const units=stacks/(c>=6?2:1);
    if(!Number.isInteger(units)||units<0)return null;
    return def*(hammer?1.5:.75)*Math.min(units,hammer?5:1)*(c>=6?1.5:1);
  }
  function nicoleGrant(mode,c2,atk,scale,cap){
    const scaled=mode?Math.min(cap,atk*scale):0;
    const sharing=mode===2?300:0;
    const constellation=mode&&c2?300:0;
    return {mode,scaled,sharing,constellation,total:scaled+sharing+constellation};
  }
  // Only the last Skill/Burst caster matters. A weaker trigger replaces the previous one.
  function gleamBonus(el,panel){
    const n=['pyro','electro','cryo'].includes(el)?panel.atk*.009:
      el==='hydro'?panel.hp*.0006:el==='geo'?panel.def*.01:
      ['anemo','dendro'].includes(el)?panel.em*.0225:0;
    return Math.min(36,Math.max(0,n));
  }
  function mentorship(s,enabled,manual,add){
    if(!s.levels)return;
    const base=s.skillInput??=s.levels[1];
    s.skillRaised=!!enabled&&!manual&&base<15;
    s.levels[1]=s.skillRaised?base+1:base;
    if(s.skillRaised)add('skillLevel',1);
  }
  function hunter(s,stacks,scale,choose,add){
    s.hunterStacks=stacks;
    const off=choose('后台',1);
    const lit=choose('触发辉映·星超导',1,s.polarActive?1:0);
    if(!stacks||off)return;
    add('atk',100*scale*stacks);
    if(stacks===2)add('em',100);
    if(lit)add('starSuper',20*stacks);
  }
  const dreamShare=(em,excluded)=>Math.max(0,em-excluded)*.1;
  function apply(code,s,choose,add){
    const el=s.element;
    const on=label=>choose(label,1);
    const talent=(label)=>choose(label,15,10,1)-1;
    const em=(init=1000)=>choose('队友元素精通',2000,init);
    const hp=(init=400)=>100*choose('队友生命上限 / 100',900,init);
    const def=(init=3000)=>choose('队友防御力',5000,init);
    const atk=(init=2500)=>choose('队友攻击力',6000,init);
    const grantAtk=(source,attribute,amount)=>{
      // Probes use shallow state copies. Never mutate a live grant in a probe.
      s.atkGrants={...s.atkGrants,[source]:{attribute,amount}};
      add('flatAtk',amount);
    };
    const level=()=>talent('队友战技等级');
    const burst=()=>talent('队友爆发等级');
    let n,m,c,r,k;
    if(code==='polestar'){
      if(!on('启用'))return;
      const layers=choose('极星辉域层数',12,0,0);
      if(!s.polarConfigured){
        s.polarConfigured=true;
        s.polarActive=true;
        s.polar=layers;
        add('cryo electro',layers?28+layers:20);
        add('physicalShred',40);
      }
      return;
    }
    if(code==='moonsign'){
      const enabled=on('启用'), moon=choose('月兆',2,1,1), last=choose('最后触发',8,1,1);
      const panel={atk:atk(),hp:hp(),def:def(),em:em()};
      if(enabled&&moon===2){
        if(last===8){
          if(s.moonsignBearer)return;
          // Live stats are available to UI probes, but only after bonuses() in a calculation.
          s.gleamSelf=true;
          if(s.atk!=null)add('lunar',gleamBonus(el,s));
        }else add('lunar',gleamBonus(['','pyro','hydro','electro','cryo','geo','anemo','dendro'][last],panel));
      }
      return;
    }
    const key=toId(code), data=GIValues.party[key];
    if(GIValues.weapons[key]){
      const rank=choose('队友精炼',5,1,1);
      const [,b,cVal,d,e]=GIValues.weapons[key][rank-1]||GIValues.weapons[key][0];
      switch(code){
        case 11516:
          if(on('启用'))add('elemental',Math.min(d,def(3200)*cVal/1000));
          break;
        case 11518:
          m=choose('模式',2);
          if(m)add('atk',cVal*(m===2?1.75:1));
          break;
        case 12517:
          m=choose('模式',2);
          if(m)add('starSuper',b+(m===2?d:0));
          break;
        case 13514:if(on('启用'))add('atk',cVal);break;
        case 13515:if(on('启用'))add('lunarCharged',b);break;
        case 14517:if(on('启用'))add('damage',b);break;
        case 14520:
          if(on('启用')){add('bloom',cVal);add('hyperBloom burgeon',d);add('lunarBloom',e);}
          break;
        case 14523:
          m=choose('模式',2);
          if(m)add('damage',Math.min(cVal,atk(2500)*b/1000)*(m===2?.5:1));
          break;
        case 14524:
          m=choose('模式',2);
          if(m){
            n=choose('层数',3,3,1)*(1+.75*(m===2));
            add('atk',Math.min(d,Math.max(0,hp(600)-40000)*cVal/1000)*n);
          }
          break;
        case 15516:if(on('启用')){add('geo',d);add('crystallize',e);}break;
        case 15437:if(on('启用'))add('stellar',b);break;
      }
      return;
    }
    switch(code){
      case 15037: {
        const b1=on('触发对应元素反应');
        const b2=on('夜魂加持状态')&&b1?1:0;
        const value=12*b1+28*b2;
        if(value&&el&&el!=='physical'&&el!=='diy')add(el,value);
        break;
      }
      case 15041:
        if(on('启用'))GIEquipment.moonlight(s,code,add);
        break;
      case 15042:
        m=choose('模式',2);
        if(m)GIEquipment.moonlight(s,code,add,m===2?120:60);
        break;
      case 15045:
        m=choose('模式',2);
        if(m&&el!=='physical'&&el!=='diy')add(el,m===2?40:20);
        break;
      case 15048:
        if(on('启用'))add('stellar',50);
        break;
      case -1:
        m=choose('1命',2);
        if(m)add('damage',m===2?15:6);
        break;
      case -2:
        if(on('天赋'))add('stellarBase',Math.min(7,atk(2000)*.0035));
        if(on('2命'))add('em',60*choose('层数',2,2,1));
        if(on('6命'))add('stellar',5*choose('寒辉',8,8,1));
        break;
      case 95:{
        const enabled=on('天赋'), off=on('后台'), stacks=choose('静养计数',20,1);
        const c1=on('1命');
        if(enabled){
          const value=Math.min(35000,Math.max(0,hp(650)-30000))*(c1?.10:.08);
          if(off&&stacks&&s.id!=='10000095'&&value){
            s.bedrest={stacks,value};
            add('skillFlat',value);
          }
        }
        if(on('2命'))add('hydroShred',35);
        break;
      }
      case 97:if(on('4命'))add('em',80);break;
      case 99:case 101:if(on('2命'))add('dendroShred',30);break;
      case 100:if(on('4命'))add('def',[0,8,12,16,20][choose('敌人数',4,4,1)]);break;
      case 103:
        if(on('战技')&&['geo','pyro','hydro','cryo','electro'].includes(el))
          add(el+'Shred',100*data.e2[level()]);
        if(on('2命')&&['geo','pyro','hydro','cryo','electro'].includes(el)){
          if(el==='geo')add('damage',50);
          if(el==='pyro')add('atk',45);
          if(el==='hydro')add('hp',45);
          if(el==='cryo')add('cd',60);
        }
        if(on('4命'))add('basicFlat',def(3000)*.65);
        break;
      case 105:if(on('6命'))add('atk',10*choose('层数',3,3,1));break;
      case 106:
        if(on('天赋')){
          n=choose('战意（100起可施放）',200,200);
          const pct=choose('剩余增伤比例%',100,100);
          if(n>=100)add('damage',on('4命')?n*.2+10:n*.2*pct/100);
        }
        if(on('2命'))add('defShred',20);
        break;
      case 107:
        if(on('天赋'))add('pyroShred hydroShred',20);
        if(on('1命'))add('hitFlat',2*em(1000));
        if(on('2命')){add('em',250);add('pyroShred hydroShred',20);}
        if(on('6命'))add('pyro hydro',1.5*choose('秘律之数',40,40));
        break;
      case 108:if(on('4命'))add('em',60);break;
      case 109:{
        const tE=on('战技'), c1=on('1命'), c2=on('2命'), c6=on('6命');
        if(tE||c1||c2)n=em(1000);
        if(tE){
          r=level();
          // Keep the existing input as settled EM for Skill and mark calculations.
          add('swirl',n*data.e2[r]);add('starSwirl',n*data.e6[r]);
          add('em',dreamShare(n,choose('不可转化精通',2000)));
        }
        if(c1){add('swirlFlat',n*11);add('anemoReactionSwirlFlat',n*5.5);}
        if(c2)add('pyro hydro cryo electro',n*.04);
        if(c6){s.swirlCrit=true;add('starSwirlCR',10);add('starSwirlCD',20);}
        break;
      }
      case 110:
        if(on('爆发')){
          r=burst();n=choose('夜魂值（42起高档）',54,54);
          grantAtk('iansanBurst','atk',Math.min(data.q4[r],atk(2500)*(n>=42?data.q2[r]:n*data.q3[r])));
        }
        if(on('2命'))add('atk',30);
        if(on('6命'))add('damage',25);
        break;
      case 112:
        n=choose('水冰人数·命中',4,4,1);
        if(on('天赋'))add('hydroShred cryoShred',[0,5,10,15,55][n]);
        if(on('1命')&&n===4)add('cryoCD',60);
        if(on('2命'))add('cryoFlat',2.4*atk(2500));
        break;
      case 113:
        if(on('天赋'))rescue(choose('全队夜魂值',150,150),on('2命'),add);
        break;
      case 114:{
        const enabled=on('诸武相授'), team=choose('全队元素',4), manual=on('已手动加级');
        if(s.id!=='10000114')mentorship(s,enabled&&team===3&&['hydro','cryo'].includes(el),manual,add);
        break;
      }
      case 116:{
        const t1=on('天赋1'), t2=on('天赋2'), c1=on('1命');
        if(t1||t2||c1)n=atk(2500);
        if(t1)add('lunarChargedBase',Math.min(14,n*.007));
        if(t2)add('em',n*.06);
        if(c1)add('lunarCharged',Math.min(50,n*.025));
        break;
      }
      case 119:{
        const tE=on('战技'), tP=on('天赋'), moon=choose('月兆',2), tQ=on('爆发'), c2=on('2命'), c6=on('6命');
        if(tP||tQ||c2)n=em(1000);
        if(tE)add('hydroShred dendroShred',100*data.e8[level()]);
        if(tP)add('lunarBloomBase',Math.min(14,n*.0175));
        if(moon===1)s.bloomCrit=true;
        else if(moon===2){add('lunarBloomCR',10);add('lunarBloomCD',20);}
        if(tQ){r=burst();add('bloomFlat',n*data.q3[r]);add('lunarBloomFlat',n*data.q4[r]);}
        if(c2){
          if(tQ){add('bloomFlat',n*5);add('lunarBloomFlat',n*4);}
          if(moon===2)add('lunarBloom',40);
        }
        if(c6&&moon===2)add('lunarBloomElevation',25);
        break;
      }
      case 120:
        if(on('天赋'))add('lunarChargedBase',Math.min(14,atk(2000)*.007));
        if(on('2命'))add('electroShred',25);
        if(on('6命')&&choose('月兆',2,1,1)===2)add('lunarChargedElevation',10);
        break;
      case 121:
        if(on('1命'))add('em',80);
        m=choose('6命',2);
        if(m)add('electroCharged bloom lunar',m===2?35:15);
        break;
      case 122:
        if(on('天赋'))add('lunarBloomBase',Math.min(14,em(1000)*.0175));
        if(on('4命'))add('dendroShred',20);
        break;
      case 123:{
        const wf=on('白焰'), hex=on('魔导·秘仪'), c1=on('1命'), c2=on('2命'), c6=on('6命');
        const related=choose('反应元素 1草 2雷 3风 4岩 5水 6冰',6,0,0);
        const relEl=['','dendro','electro','anemo','geo','hydro','cryo'][related];
        if(wf){
          n=hex?35:20;
          add('pyroShred',n);
          if(relEl&&related<5)add(relEl+'Shred',n);
        }
        if(c1)add('hitFlat',atk(2500)*.6);
        if(c2){add('pyro',50);if(relEl)add(relEl,50);}
        if(c6)add('defShred',30);
        break;
      }
      case 124:
        if(on('天赋'))add('em',100);
        if(on('6命')){add('cr',5);add('cd',40);}
        break;
      case 125:{
        const tP=on('天赋'), tQ=on('爆发'), c1=on('1命'), c2=on('2命'), c4=on('4命'), c6=on('6命');
        if(tP||c2)n=hp(500);
        if(tP)add('lunarBase',Math.min(7,n*.0002));
        if(tQ)add('lunar',100*data.q2[burst()]);
        let elev=0;
        if(c1)elev+=1.5;
        if(c2)elev+=7;
        if(on('3命'))elev+=1.5;
        if(c4)elev+=1.5;
        if(on('5命'))elev+=1.5;
        if(c6)elev+=7;
        if(elev)add('lunarElevation',elev);
        if(c2||c6)k=choose('月曜类型',3,1,1);
        if(c2&&k===1)grantAtk('columbinaC2','hp',n*.01);
        else if(c2&&k)add(k===2?'em':'flatDef',n*(k===2?.0035:.01));
        if(c6&&k)add('hydroCD '+['','electroCD','dendroCD','geoCD'][k],80);
        break;
      }
      case 126:
        if(on('天赋'))add('crystallizeBase',Math.min(14,def(2000)*.007));
        if(on('2命'))add('crystallize',30);
        break;
      case 127:{
        const tE=on('战技'), tQ=on('爆发'), full=on('满辉'), c4=on('4命'), c6=on('6命');
        lampOath(tE||tQ,full,c6,add);
        if(tQ){
          n=em(1000);r=burst();k=choose('水岩人数（至多3）',3,3,0);
          add('geoFlat',n*(data.q3[r]+[0,.07,.14,.24][k]));
          add('directCrystallizeFlat',n*(data.q4[r]+[0,.48,.96,1.6][k]));
        }
        if(c4)add('flatDef',200);
        break;
      }
      case 128:
        if(on('4命')){
          const el2=['','pyro','hydro','electro','cryo'][choose('扩散元素 1火 2水 3雷 4冰',4,0,0)];
          add('anemo',20);
          if(el2)add(el2,20);
        }
        break;
      case 129:{
        const stratagem=on('奇谋状态'), cryo=on('本人触发冰反应');
        const c2=on('2命'), blade=on('破邪之刃追加攻击');
        if(stratagem&&cryo)add('atk',15);
        if(c2&&blade)add('em',200);
        break;
      }
      case 130:{
        const t1=choose('天赋1',2), t2=on('天赋2'), t3=on('天赋3'), c1=on('1命'), c2=on('2命'), c4=on('4命'), c6=on('6命');
        if(t2||t3||c1)n=def(2000);
        if(t1)add('geoShred',t1===2?30:15);
        if(t2)add('crystallizeBase',Math.min(14,n*.007));
        if(t3)add('em',.05*n);
        if(c1){
          const cost=c6?2:1;
          const bonus=catalogBonus(n,c6?6:0,choose('层数',cost,cost));
          if(bonus!==null)add('crystallizeFlat',bonus);
        }
        if(c2&&(el==='geo'||el==='hydro'))add('cd',40);
        if(c4)add('def',25);
        if(c6&&choose('月兆',2,1,1)===2)add('crystallizeElevation',25);
        break;
      }
      case 131:{
        const skill=choose('战技',2), tQ=on('爆发'), hex=on('魔导·秘仪'), c1=on('1命'), c2=on('2命'), c4=on('4命'), c6=on('6命');
        const promote=on('6命·全队升变');
        const mode=skill&&c6&&promote?2:skill;
        if(mode||hex||c4)n=atk(2500);
        if(mode){
          r=level();
          s.partyNicole=nicoleGrant(mode,c2,n,data.e5[r],data.e6[r]);
          grantAtk('nicoleSkill','atk',s.partyNicole.scaled);
          if(s.partyNicole.sharing)grantAtk('nicoleSharing','fixed',s.partyNicole.sharing);
          if(s.partyNicole.constellation)grantAtk('nicoleC2','fixed',s.partyNicole.constellation);
        }
        if(tQ)add('projection',data.q2[burst()]*100);
        if(hex)add('projectionFlat',3*n);
        if(c1)add('unison',600);
        if(c2&&mode===2&&el&&el!=='physical'&&el!=='diy')add(el+'Shred',25);
        if(c4)add('hitFlat',n*.7);
        if(c6&&mode===2)add('ignoreDef',40);
        break;
      }
      case 132:{
        const bell=on('天赋'), rite=on('魔导·秘仪'), hex=on('受益者为魔导角色');
        const reaction=choose('振铃期间的反应',3);
        if(bell)add('normal charged plunge skill burst',Math.min(50,Math.max(0,atk(2500)-2000)*.025));
        if(bell&&rite&&hex&&(reaction===2||reaction===3))add('atk',30);
        if(on('6命'))add('flatAtk',350);
        break;
      }
      case 133:
        if(on('天赋'))add('stellarBase',Math.min(14,atk(2000)*.007));
        if(on('1命'))add('stellar',30);
        break;
      case 136:
        if(on('天赋1'))add('em',30*choose('信标',5,4,1));
        if(on('天赋2'))add('starSuperBase',Math.min(14,em(1000)*.028));
        if(on('1命'))add('cd',40);
        m=choose('2命',2);
        if(m)add('em',m===2?234:123);
        if(on('2命·辉域'))add('cryoShred electroShred',20);
        if(on('6命'))add('starSuperElevation',20);
        break;
      case 137:
        m=choose('攻斥',2);
        if(m){
          r=talent('队友普攻等级');n=atk(2500);k=choose('消耗冲击势能',130,100);
          if(m===2)add('starSuperElectroFlat',n*(data.a8[r]+.009*k));
          else add('electroFlat',n*(data.a7[r]+.003*k));
        }
        if(on('2命'))add('em',100);
        if(on('6命')){add('electroCR',10);add('starSuperElectroCD',40);}
        break;
      case 140:{
        const tE=on('战技'), vortex=on('流荡风旋'), chorus=on('领唱或重唱'), c1=on('1命'), c2=on('2命'), c6=on('6命');
        if(chorus||c1)n=hp(600);
        if(tE)add('hydroShred cryoShred',100*data.e8[level()]);
        if(on('风旋·风抗'))add('anemoShred',35);
        if(chorus)add(...songBonus(n,vortex));
        if(c1)grantAtk('voyaC1','hp',n*.008);
        if(c2){
          if(vortex)add('starSwirlCD',60);
          else add('hydroCD cryoCD',50);
        }
        if(c6){add('starSwirlElevation',25);add('hydro cryo',60);}
        break;
      }
      case 143:
        if(on('天赋'))add('starSwirlBase',Math.min(14,atk(2000)*.007));
        break;
      case 147:{
        const t1=choose('天赋1',2), t2=on('天赋2'), tQ=on('爆发'), c1=on('1命'), c2=on('2命'), c6=on('6命');
        if(t2||tQ||c2||c6)n=atk(2500);
        if(t1){add('electroShred',t1===2?30:15);if(t1===2)add('cryoShred',30);}
        if(t2)add('starSuperBase',Math.min(14,n*.007));
        const guard=choose('护持之志',1,1);
        const lit=choose('触发辉映·星超导',1,s.polarActive?1:0);
        if(tQ){
          r=burst();
          if(guard&&lit)add('flatAtk',Math.min(data.q7[r],n*data.q6[r])*(c1?2:1));
        }
        if(c2)add('starSuperFlat',.8*n);
        if(c6){add('starSuperElevation',15);add('starSuper',Math.min(40,n*.01));}
        break;
      }
      case 148:
        hunter(s,choose('战技',2),data.e5[level()],choose,add);
        break;
      case 149:{
        const t1=choose('天赋1',2), t2=on('天赋2'), tQ=on('爆发'), c1=on('1命'), c2=on('2命'), c4=on('4命'), c6=on('6命');
        const honors=(t1===2?(c1?2:4/3):1)*(c4?1.3:1);
        if(t1)add('cd',12*honors);
        if(c1){if(el==='cryo')add('atk',15*honors);else add('em',60*honors);}
        if(t2){add('stellarBase',Math.min(14,atk(2000)*.007));s.enhancedSwirl=true;}
        if(tQ)add('stellar',100*data.q2[burst()]);
        if(c2){add('stellarElevation',5);add('stellarCD',50);}
        if(c6)add('stellarElevation',10);
        break;
      }
      case 150:{
        const t1=on('天赋1'), t2=on('天赋2'), c2=on('2命'), c4=on('4命'), c6=on('6命');
        if(t1)add('stellar',15*choose('华彩',6,4,1));
        if(t2)add('stellarBase',Math.min(14,atk(2000)*.007));
        if(c2){
          const stacks=choose('华彩',6,4,1);
          add('atk',7*stacks);
          k=choose('倒影 1星超导 2星扩散',2,0,0);
          if(k)add(k===1?'cryoShred electroShred':'cryoShred anemoShred',20);
        }
        if(c4)add('stellar',50*data.q3[burst()]);
        if(c6)add('stellarElevation',25);
        break;
      }
    }
  }

  // UI layout metadata for every party source: independent toggle chips,
  // inline dropdowns, and conditional sliders shown only while active.
  const lvDrop=(key,label)=>({drop:key,label,min:1,max:15,init:10,width:54});
  const refDrop={drop:'队友精炼',label:'精炼',min:1,max:5,init:1,width:50};
  const atkSlider=(init,showWhen)=>({key:'队友攻击力',label:'队友攻击力',min:0,max:6000,init,showWhen});
  const hpSlider=(init,showWhen)=>({key:'队友生命上限 / 100',label:'队友生命上限 / 100',min:0,max:900,init,showWhen});
  const defSlider=(init,showWhen)=>({key:'队友防御力',label:'队友防御力',min:0,max:5000,init,showWhen});
  const emSlider=(init,showWhen)=>({key:'队友元素精通',label:'队友元素精通',min:0,max:2000,init,showWhen});
  const anyOn=(...keys)=>sel=>keys.some(k=>(sel[k]||0)>0);
  const specs={
    moonsign:{controls:[
      {key:'启用',label:'非月兆角色 E/Q 后20秒',fallback:'满辉时月曜增伤至多36%'},
      {drop:'月兆',label:'队伍月兆等级',init:1,items:[[1,'初辉'],[2,'满辉']],width:115},
      {drop:'最后触发',label:'最后触发',init:1,width:98,
        items:[[1,'火'],[2,'水'],[3,'雷'],[4,'冰'],[5,'岩'],[6,'风'],[7,'草'],[8,'本人']]}
    ],sliders:[
      atkSlider(2500,s=>s['启用']&&[1,3,4].includes(s['最后触发']??1)),
      hpSlider(400,s=>s['启用']&&s['最后触发']===2),
      defSlider(3000,s=>s['启用']&&s['最后触发']===5),
      emSlider(1000,s=>s['启用']&&[6,7].includes(s['最后触发']))
    ]},
    polestar:{controls:[
      {key:'启用',label:'极星辉域'},
      {drop:'极星辉域层数',label:'极星辉域层数',min:0,max:12,init:0,width:54}
    ]},
    15037:{controls:[
      {key:'触发对应元素反应',label:'烬城4',detail:'增伤 +12%',autoOff:'夜魂加持状态'},
      {key:'夜魂加持状态',label:'烬城4',detail:'增伤 +28%',autoOn:'触发对应元素反应',probeWith:{'触发对应元素反应':1}}
    ]},
    15041:{controls:[{key:'启用',label:'穹境4·月辉明光',fallback:'同种月辉明光不叠加'}]},
    15042:{controls:[
      {key:'模式',mode:1,label:'纺月4(初辉)'},
      {key:'模式',mode:2,label:'纺月4(满辉)'}
    ]},
    15045:{controls:[
      {key:'模式',mode:1,label:'天之美赐4'},
      {key:'模式',mode:2,label:'天之美赐4(魔导)'}
    ]},
    15048:{controls:[{key:'启用',label:'炉火4'}]},
    '-1':{controls:[
      {key:'1命',mode:1,tag:'1命'},
      {key:'1命',mode:2,tag:'1命·夜魂'}
    ]},
    '-2':{controls:[
      {key:'天赋',tag:'天赋'},
      {key:'2命',tag:'2命'},
      {drop:'层数',label:'层数',min:1,max:2,init:2,width:48},
      {key:'6命',tag:'6命'},
      {drop:'寒辉',label:'寒辉',min:1,max:8,init:8,width:48}
    ],sliders:[atkSlider(2000,anyOn('天赋'))]},
    95:{controls:[
      {key:'天赋',tag:'后台战技·静养',fallback:'后台战技每击消耗1层'},
      {key:'后台',tag:'受益者在后台',fallback:'前台不生效'},
      {drop:'静养计数',label:'静养计数',min:0,max:20,init:1,width:52,showWhen:anyOn('天赋')},
      {key:'1命',tag:'1命',detail:'超30000生命每千点加100，上限3500'},
      {key:'2命',tag:'2命'}
    ],sliders:[hpSlider(650,anyOn('天赋'))]},
    97:{controls:[{key:'4命',tag:'4命'}]},
    99:{controls:[{key:'2命',tag:'2命'}]},
    100:{controls:[
      {key:'4命',tag:'4命'},
      {drop:'敌人数',label:'敌人数',min:1,max:4,init:4,width:48}
    ]},
    101:{controls:[{key:'2命',tag:'2命'}]},
    103:{controls:[
      {key:'战技',tag:'战技',fallback:'岩/火/水/冰/雷抗性'},
      lvDrop('队友战技等级','战技等级'),
      {key:'2命',tag:'2命',fallback:'岩+50%/火攻+45%/水生+45%/冰暴+60%'},
      {key:'4命',tag:'4命'}
    ],sliders:[defSlider(3000,anyOn('4命'))]},
    105:{controls:[
      {key:'6命',tag:'6命'},
      {drop:'层数',label:'层数',min:1,max:3,init:3,width:48}
    ]},
    106:{controls:[
      {key:'天赋',tag:'天赋'},
      {key:'2命',tag:'2命'},
      {key:'4命',tag:'4命',autoOn:'天赋',probeWith:{'天赋':1}}
    ],sliders:[
      {key:'战意（100起可施放）',label:'战意（100起可施放）',min:0,max:200,init:200,showWhen:anyOn('天赋')},
      {key:'剩余增伤比例%',label:'剩余增伤比例%',min:0,max:100,init:100,showWhen:anyOn('天赋')}
    ]},
    107:{controls:[
      {key:'天赋',tag:'天赋'},
      {key:'1命',tag:'1命'},
      {key:'2命',tag:'2命'},
      {key:'6命',tag:'6命'}
    ],sliders:[
      emSlider(1000,anyOn('1命')),
      {key:'秘律之数',label:'秘律之数',min:0,max:40,init:40,showWhen:anyOn('6命')}
    ]},
    108:{controls:[{key:'4命',tag:'4命'}]},
    109:{controls:[
      {key:'战技',tag:'梦浮·分享可转化精通10%'},
      lvDrop('队友战技等级','战技等级'),
      {key:'1命',tag:'1命'},
      {key:'2命',tag:'2命'},
      {key:'6命',tag:'6命',extra:'扩散可暴击'}
    ],sliders:[
      {...emSlider(1000,anyOn('战技','1命','2命')),label:'队友精通·结算或标记时'},
      {key:'不可转化精通',label:'不可转化精通',min:0,max:2000,init:0,showWhen:anyOn('战技')}
    ]},
    110:{controls:[
      {key:'爆发',tag:'爆发'},
      lvDrop('队友爆发等级','爆发等级'),
      {key:'2命',tag:'2命'},
      {key:'6命',tag:'6命'}
    ],sliders:[
      atkSlider(2500,anyOn('爆发')),
      {key:'夜魂值（42起高档）',label:'夜魂值（42起高档）',min:0,max:54,init:54,showWhen:anyOn('爆发')}
    ]},
    112:{controls:[
      {key:'天赋',tag:'天赋'},
      {drop:'水冰人数·命中',label:'水冰人数',min:1,max:4,init:4,width:48},
      {key:'1命',tag:'1命',probeWith:{'水冰人数·命中':4}},
      {key:'2命',tag:'2命'}
    ],sliders:[atkSlider(2500,anyOn('2命'))]},
    113:{controls:[
      {key:'天赋',tag:'天赋'},
      {key:'2命',tag:'2命',autoOn:'天赋',probeWith:{'天赋':1,'全队夜魂值':150}}
    ],sliders:[{key:'全队夜魂值',label:'全队夜魂值',min:0,max:150,init:150,showWhen:anyOn('天赋')}]},
    114:{controls:[
      {key:'诸武相授',tag:'诸武相授',fallback:'仅水冰双全且低于15级时加一级'},
      {drop:'全队元素',label:'全队元素',init:0,width:130,
        items:[[0,'无'],[1,'纯水'],[2,'纯冰'],[3,'仅水冰双全'],[4,'含其他元素']]},
      {key:'已手动加级',tag:'已手动加级',detail:'不再增加战技等级'}
    ]},
    116:{controls:[
      {key:'天赋1',tag:'天赋1'},
      {key:'天赋2',tag:'天赋2'},
      {key:'1命',tag:'1命'}
    ],sliders:[atkSlider(2500,anyOn('天赋1','天赋2','1命'))]},
    119:{controls:[
      {key:'战技',tag:'战技'},
      lvDrop('队友战技等级','战技等级'),
      {key:'天赋',tag:'天赋'},
      {key:'月兆',mode:1,tag:'队伍月兆·初辉',extra:'绽放可暴击'},
      {key:'月兆',mode:2,tag:'队伍月兆·满辉'},
      {key:'爆发',tag:'爆发'},
      lvDrop('队友爆发等级','爆发等级'),
      {key:'2命',tag:'2命',probeWith:{'爆发':1,'月兆':2}},
      {key:'6命',tag:'6命',fallback:'满辉时月绽放擢升 +25%'}
    ],sliders:[emSlider(1000,anyOn('天赋','爆发','2命'))]},
    120:{controls:[
      {key:'天赋',tag:'天赋'},
      {key:'2命',tag:'2命'},
      {key:'6命',tag:'6命',fallback:'满辉时月感电擢升 +10%'},
      {drop:'月兆',label:'队伍月兆等级',items:[[1,'初辉'],[2,'满辉']],init:1,width:108,showWhen:anyOn('6命')}
    ],sliders:[atkSlider(2000,anyOn('天赋'))]},
    121:{controls:[
      {key:'1命',tag:'1命'},
      {key:'6命',mode:1,tag:'6命'},
      {key:'6命',mode:2,tag:'6命·满辉'}
    ]},
    122:{controls:[
      {key:'天赋',tag:'天赋'},
      {key:'4命',tag:'4命'}
    ],sliders:[emSlider(1000,anyOn('天赋'))]},
    123:{controls:[
      {key:'白焰',tag:'天赋·白焰'},
      {drop:'反应元素 1草 2雷 3风 4岩 5水 6冰',label:'反应元素',init:0,width:76,
        items:[[0,'无'],[1,'草'],[2,'雷'],[3,'风'],[4,'岩'],[5,'水'],[6,'冰']]},
      {key:'魔导·秘仪',tag:'魔导·秘仪',autoOn:'白焰',probeWith:{'白焰':1}},
      {key:'1命',tag:'1命'},
      {key:'2命',tag:'2命'},
      {key:'6命',tag:'6命'}
    ],sliders:[atkSlider(2500,anyOn('1命'))]},
    124:{controls:[
      {key:'天赋',tag:'天赋'},
      {key:'6命',tag:'6命'}
    ]},
    125:{controls:[
      {key:'天赋',tag:'天赋'},
      {key:'爆发',tag:'爆发'},
      lvDrop('队友爆发等级','爆发等级'),
      {key:'1命',tag:'1命'},
      {key:'2命',tag:'2命'},
      {drop:'月曜类型',label:'月曜类型',init:1,width:92,
        items:[[1,'月感电'],[2,'月绽放'],[3,'月结晶']]},
      {key:'3命',tag:'3命'},
      {key:'4命',tag:'4命'},
      {key:'5命',tag:'5命'},
      {key:'6命',tag:'6命'}
    ],sliders:[hpSlider(500,anyOn('天赋','2命'))]},
    126:{controls:[
      {key:'天赋',tag:'天赋'},
      {key:'2命',tag:'2命'}
    ],sliders:[defSlider(2000,anyOn('天赋'))]},
    127:{controls:[
      {key:'战技',tag:'战技·执灯之誓20秒',fallback:'执灯之誓不重复'},
      {key:'爆发',tag:'爆发·执灯之誓20秒和夜莺之歌',fallback:'执灯之誓不重复'},
      lvDrop('队友爆发等级','爆发等级'),
      {drop:'水岩人数（至多3）',label:'水岩人数',min:0,max:3,init:3,width:48},
      {key:'满辉',tag:'天赋·满辉',fallback:'需要执灯之誓'},
      {key:'4命',tag:'4命'},
      {key:'6命',tag:'6命',fallback:'需要执灯之誓'}
    ],sliders:[emSlider(1000,anyOn('爆发'))]},
    128:{controls:[
      {key:'4命',tag:'4命'},
      {drop:'扩散元素 1火 2水 3雷 4冰',label:'扩散元素',init:0,width:76,
        items:[[0,'无'],[1,'火'],[2,'水'],[3,'雷'],[4,'冰']]}
    ]},
    129:{controls:[
      {key:'奇谋状态',tag:'奇谋状态',fallback:'触发冰反应后加攻'},
      {key:'本人触发冰反应',tag:'本人触发冰反应·8秒',fallback:'需要奇谋状态'},
      {key:'2命',tag:'2命',fallback:'追加攻击后加精通'},
      {key:'破邪之刃追加攻击',tag:'破邪之刃追加攻击·8秒',fallback:'需要2命'}
    ]},
    130:{controls:[
      {key:'天赋1',mode:1,tag:'天赋1'},
      {key:'天赋1',mode:2,tag:'天赋1·满辉'},
      {key:'天赋2',tag:'天赋2'},
      {key:'天赋3',tag:'天赋3'},
      {key:'1命',tag:'1命'},
      {drop:'层数',label:'消耗层数',min:0,max:1,init:1,width:48,showWhen:s=>s['1命']&&!s['6命']},
      {drop:'层数',label:'消耗层数',items:[[0,'0'],[2,'2']],init:2,width:48,showWhen:s=>s['1命']&&s['6命']},
      {key:'2命',tag:'2命',fallback:'岩/水暴伤 +40%'},
      {key:'4命',tag:'4命'},
      {key:'6命',tag:'6命',fallback:'满辉时月结晶擢升 +25%'},
      {drop:'月兆',label:'队伍月兆等级',items:[[1,'初辉'],[2,'满辉']],init:1,width:100,showWhen:anyOn('6命')}
    ],sliders:[defSlider(2000,anyOn('天赋2','天赋3','1命'))]},
    131:{controls:[
      {key:'战技',mode:1,tag:'战技·虚己之赐',probeWith:{'6命·全队升变':0}},
      {key:'战技',mode:2,tag:'战技·圣祝之引'},
      lvDrop('队友战技等级','战技等级'),
      {key:'爆发',tag:'爆发'},
      lvDrop('队友爆发等级','爆发等级'),
      {key:'魔导·秘仪',tag:'魔导·秘仪'},
      {key:'1命',tag:'1命'},
      {key:'2命',tag:'2命',fallback:'战技生效时攻击力 +300'},
      {key:'4命',tag:'4命'},
      {key:'6命',tag:'6命',autoOff:'6命·全队升变',fallback:'圣祝之引时无视防御 40%'},
      {key:'6命·全队升变',tag:'6命·全队升变',autoOn:'6命',detail:'将虚己之赐升为圣祝之引'}
    ],sliders:[atkSlider(2500,anyOn('战技','魔导·秘仪','4命'))]},
    132:{controls:[
      {key:'天赋',tag:'振铃鼓舞',fallback:'根据攻击力提供增伤'},
      {key:'魔导·秘仪',tag:'魔导·秘仪·5秒',fallback:'振铃中魔导角色扩散或星扩散后攻击力 +30%'},
      {key:'受益者为魔导角色',tag:'受益者为魔导角色',fallback:'仅魔导角色生效'},
      {drop:'振铃期间的反应',label:'振铃期间的反应',init:0,width:130,
        items:[[0,'无'],[1,'其他反应'],[2,'扩散'],[3,'星扩散']]},
      {key:'6命',tag:'6命'}
    ],sliders:[atkSlider(2500,anyOn('天赋'))]},
    133:{controls:[
      {key:'天赋',tag:'天赋'},
      {key:'1命',tag:'1命'}
    ],sliders:[atkSlider(2000,anyOn('天赋'))]},
    136:{controls:[
      {key:'天赋1',tag:'天赋1'},
      {drop:'信标',label:'信标',min:1,max:5,init:4,width:48},
      {key:'天赋2',tag:'天赋2'},
      {key:'1命',tag:'1命'},
      {key:'2命',mode:1,tag:'2命·稳态'},
      {key:'2命',mode:2,tag:'2命·过载'},
      {key:'2命·辉域',tag:'2命·辉域'},
      {key:'6命',tag:'6命'}
    ],sliders:[emSlider(1000,anyOn('天赋2'))]},
    137:{controls:[
      {key:'攻斥',mode:1,tag:'攻斥·雷伤'},
      {key:'攻斥',mode:2,tag:'攻斥·星超导'},
      lvDrop('队友普攻等级','普攻等级'),
      {key:'2命',tag:'2命'},
      {key:'6命',tag:'6命'}
    ],sliders:[
      atkSlider(2500,anyOn('攻斥')),
      {key:'消耗冲击势能',label:'消耗冲击势能',min:0,max:130,init:100,showWhen:anyOn('攻斥')}
    ]},
    140:{controls:[
      {key:'战技',tag:'战技'},
      lvDrop('队友战技等级','战技等级'),
      {key:'流荡风旋',tag:'风旋存在或引爆后5秒',detail:'领唱和重唱转为星扩散'},
      {key:'风旋·风抗',tag:'风旋创造或引爆后6秒'},
      {key:'领唱或重唱',tag:'天赋2·领唱'},
      {key:'1命',tag:'1命'},
      {key:'2命',tag:'2命'},
      {key:'6命',tag:'6命'}
    ],sliders:[hpSlider(600,anyOn('领唱或重唱','1命'))]},
    143:{controls:[{key:'天赋',tag:'天赋'}],sliders:[atkSlider(2000,anyOn('天赋'))]},
    147:{controls:[
      {key:'天赋1',mode:1,tag:'天赋1'},
      {key:'天赋1',mode:2,tag:'天赋1·辉映'},
      {key:'天赋2',tag:'天赋2'},
      {key:'护持之志',tag:'护持之志',detail:'退出护持后需重新施放爆发'},
      {key:'触发辉映·星超导',tag:'触发辉映·星超导',detail:'护持强化条件'},
      {key:'爆发',tag:'爆发',fallback:'护持且辉映时生效（20秒）'},
      lvDrop('队友爆发等级','爆发等级'),
      {key:'1命',tag:'1命',probeWith:{'爆发':1},fallback:'护持加攻×2'},
      {key:'2命',tag:'2命'},
      {key:'6命',tag:'6命'}
    ],sliders:[atkSlider(2500,anyOn('天赋2','爆发','2命','6命'))]},
    148:{controls:[
      {key:'战技',mode:1,tag:'猎者之准·一层',fallback:'仅前台生效'},
      {key:'战技',mode:2,tag:'6命·两层',fallback:'仅前台生效'},
      lvDrop('队友战技等级','战技等级'),
      {key:'后台',tag:'后台',detail:'保留层数，仅前台生效'},
      {key:'触发辉映·星超导',tag:'触发辉映·星超导',fallback:'前台每层星超导 +20%'}
    ]},
    149:{controls:[
      {key:'天赋1',mode:1,tag:'天赋1'},
      {key:'天赋1',mode:2,tag:'天赋1·封存'},
      {key:'天赋2',tag:'天赋2',extra:'星扩散×1.1'},
      {key:'爆发',tag:'爆发'},
      lvDrop('队友爆发等级','爆发等级'),
      {key:'1命',tag:'1命',autoOn:'天赋1',probeWith:{'天赋1':1}},
      {key:'2命',tag:'2命'},
      {key:'4命',tag:'4命',autoOn:'天赋1',probeWith:{'天赋1':1}},
      {key:'6命',tag:'6命'}
    ],sliders:[atkSlider(2000,anyOn('天赋2'))]},
    150:{controls:[
      {key:'天赋1',tag:'天赋1'},
      {drop:'华彩',label:'华彩',min:1,max:6,init:4,width:48},
      {key:'天赋2',tag:'天赋2'},
      {key:'2命',tag:'2命'},
      {drop:'倒影 1星超导 2星扩散',label:'倒影',init:0,width:88,
        items:[[0,'无'],[1,'星超导'],[2,'星扩散']]},
      {key:'4命',tag:'4命'},
      lvDrop('队友爆发等级','爆发等级'),
      {key:'6命',tag:'6命'}
    ],sliders:[atkSlider(2000,anyOn('天赋2'))]},
    11516:{controls:[{key:'启用',label:'岩峰巡歌'},refDrop],sliders:[defSlider(3200,anyOn('启用'))]},
    11518:{controls:[{key:'模式',mode:1,label:'黑蚀'},{key:'模式',mode:2,label:'黑蚀(魔导)'},refDrop]},
    12517:{controls:[{key:'模式',mode:1,label:'春潮'},{key:'模式',mode:2,label:'春潮(强化)'},refDrop]},
    13514:{controls:[{key:'启用',label:'香韵奏者'},refDrop]},
    13515:{controls:[{key:'启用',label:'支离轮光'},refDrop]},
    14517:{controls:[{key:'启用',label:'祭星者之望'},refDrop]},
    14520:{controls:[{key:'启用',label:'纺夜天镜'},refDrop]},
    14523:{controls:[{key:'模式',mode:1,label:'尘光七谕(前台)'},{key:'模式',mode:2,label:'尘光七谕(魔导后台)'},refDrop],sliders:[atkSlider(2500,anyOn('模式'))]},
    14524:{controls:[{key:'模式',mode:1,label:'漩流颂歌'},{key:'模式',mode:2,label:'漩流颂歌(冻结/星扩散)'},{drop:'层数',label:'层数',min:1,max:3,init:3,width:48},refDrop],sliders:[hpSlider(600,anyOn('模式'))]},
    15437:{controls:[{key:'启用',label:'柔风游弦'},refDrop]},
    15516:{controls:[{key:'启用',label:'霜结的誓金枝'},refDrop]}
  };
  function requirement(key){
    const id=key.replace(/^@|^party:/,'');
    if(id==='polestar')return '';
    const code=id.includes('-')?-Number(id.split('-')[1]):Number(id)-10000000;
    return unlock[code]?' C'+unlock[code]:'';
  }
  return {configure,apply,requirement,gleamBonus,dreamShare,hunter,mentorship,rescue,lampOath,songBonus,songEffects,catalogBonus,nicoleGrant,groups,toId,elements,meta,specs};
})();
