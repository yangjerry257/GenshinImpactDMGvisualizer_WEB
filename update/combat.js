// Talent param numbers in the game data start at 1. All normal hit coefficients
// passed to the original damage routine are percentages; raw "fix" is flat.
const GICombat = (() => {
  const elements={grass:'dendro',fire:'pyro',ice:'cryo',water:'hydro',electric:'electro',
    wind:'anemo',rock:'geo',physical:'physical'};
  const HIDE_NA_CODES=new Set([101,102,104,106,107,109,112,114,116,120,122,123,126,128,129,130,131,140,147,149,150]);
  function hideNA(id){
    const code=typeof id==='number'?id:(String(id).includes('-')?-Number(String(id).split('-')[1]):Number(id)-10000000);
    return HIDE_NA_CODES.has(code);
  }
  const infusions=['anemo','pyro','hydro','electro','cryo'];
  const labels={allatk:'ATK',allHP:'HP',alldef:'DEF',allEM:'EM',fix:''};
  const statKeys={allatk:'bo',allHP:'as',alldef:'cu',allEM:'ap'};
  const round=n=>Number(n.toFixed(3));
  const round2=n=>Number(n.toFixed(2));
  const formula=terms=>terms.length===1&&terms[0][0]==='allatk'?round2(terms[0][1])+'%':
    terms.map(([k,n])=>round2(n)+(k==='fix'?'':'%'+labels[k])).join('+').replaceAll('+-','-');
  const base=(terms,$)=>terms.reduce((sum,[k,n])=>sum+(k==='fix'?n:n*$[statKeys[k]]/100),0);
  const level=(ch,s,i)=>ch.talentdata[i].levelmultiplier[s.levels[i]-1];
  function talentSlot(ch,cons){
    const text=ch.constellation[cons-1]?.DescriptionCN||'';
    return text.includes('元素爆发')||text.includes(ch.talentdata[2].CNname)?2:
      text.includes('元素战技')||text.includes(ch.talentdata[1].CNname)?1:0;
  }
  // The element determines which reactions can be previewed. Radiance is personal.
  const superCodes=new Set([-2,133,136,137,147,149,150]);
  const swirlCodes=new Set([-2,109,133,143,149,150]);
  const codeOf=id=>id.includes('-')?-Number(id.split('-')[1]):Number(id)-10000000;
  const eligible=(s,codes)=>s.element==='diy'||codes.has(s.code??codeOf(String(s.id)));
  function polestar(s,choose,add){
    if(s.polarConfigured)return;
    s.polarConfigured=true;
    const trigger=choose('触发辉映·星超导',1);
    s.canSuper=eligible(s,superCodes);
    s.polarActive=s.canSuper&&!!trigger;
    // The old switch also put the enemy in the field. An explicit zero overrides it.
    s.enemyInField=!!choose('极星辉域内',1,trigger);
    const layers=choose('极星辉域层数',12);
    s.polar=s.enemyInField||s.polarActive?layers:0;
    if(s.enemyInField)add('physicalShred',40);
    if(s.polarActive)add('cryo electro',s.polar?28+s.polar:20);
  }
  function stellarSwirl(s,choose){
    if(s.radianceSwirlConfigured)return;
    s.radianceSwirlConfigured=true;
    s.canSwirl=eligible(s,swirlCodes);
    const trigger=choose('触发辉映·星扩散',1);
    s.radianceSwirl=s.canSwirl&&!!trigger&&!s.polarActive;
  }
  function configure(ch,s,choose,add){
    const id=s.code=codeOf(ch.id);
    const on=name=>choose(name,1);
    const a1=s.a1=s.level>20, a4=s.a4=s.level>60;
    const cons=s.cons;
    if(id===114)GIParty.mentorship(s,on('水冰队·战技等级 +1'),on('已手动加级'),add);
    if(id===129&&on('乘兴·战技等级 +1'))s.levels[1]=Math.min(15,s.levels[1]+1);
    const skill=level(ch,s,1).params, burst=level(ch,s,2).params;
    const night=()=>on('夜魂迸发');
    const conversion=()=>infusions[choose('转化元素',4)];
    const full=()=>on('月兆·满辉');
    if(superCodes.has(id)||ch.id in GIValues.energy&&['ice','electric'].includes(ch.element))polestar(s,choose,add);
    if(swirlCodes.has(id))stellarSwirl(s,choose);
    switch(id){
      case -1: {
        s.fireBite=on('圣火之刃·火噬');
        const c1=choose('命座1',2);
        if(c1)add('damage',c1===2?15:6);
        if(on('命座4'))add('pyro',20);
        s.infused=on('命座6');
        break;
      }
      case -2:
        if(a1)s.infused=!!on('栗烈寒星存在')&&!!s.polarActive;
        s.iceBlades=choose('凝冰之刃',3);
        s.iceCharge=s.iceBlades===3&&!on('冰凝冷却中');
        // Model one charged pair, not two separate blade or Chill transactions.
        s.cold=Math.min(8,choose('寒辉',8)+(s.iceCharge?2:0));
        if(a4)add('atkToEM',.08);
        add('em',60*choose('命座2',2));
        break;
      case 95:
        s.bubble=choose('激愈水球·长按',2);
        if(a1)add('hydro',8*on('半强制静养'));
        if(a4)add('heal',3*choose('全队生命之契 / 1000',10));
        s.c1=on('命之座1');
        s.c2=on('命之座2');
        if(s.c2)add('hydroShred',35);
        s.care=on('命之座6');
        break;
      case 97:
        if(a4)s.sand=on('热砂炫影');
        if(cons>=2)add('electro',15*choose('命座2·雷伤',2));
        if(cons>=4)add('em',80*on('命中多个敌人'));
        break;
      case 99:
        if(a4)s.burning=on('燃烧目标');
        s.c1=on('命座1');
        if(s.c1)add('skill',20);
        if(on('命座2'))add('dendroShred',30);
        s.scent=on('命座6');
        break;
      case 100:
        if(a1)add('geo',night()*20);
        if(cons>=4)add('def', [0,8,12,16,20][choose('命座4·敌人数',4)]);
        break;
      case 101:
        s.c1=on('命座1');
        if(on('命座2·草抗'))add('dendroShred',30);
        s.first=on('命座2·首次贯鳞炮');
        if(on('命座4'))add('burst',70);
        s.c6=on('命座6');
        if(a4)s.hunter=choose('猎人心得',2);
        break;
      case 102:
        s.wave=choose('浪势充能',3,3);
        s.targets=choose('额外目标',5);
        if(a4)s.surf=choose('逐浪心得',3);
        s.first=on('命座1');
        if(on('命座4'))add('burst',75);
        break;
      case 103:
        add('geoShred',100*skill[1]*on('岩源音采样'));
        s.skate=on('刃轮巡猎');
        if(a1)add('normal plunge',30*on('转化采样少于2'));
        if(a4)add('def',20*night());
        if(on('命座2'))add('damage',50);
        s.blessing=on('命座4');
        s.nightBlessing=on('命座6');
        break;
      case 104:
        s.convert=conversion();
        s.bullets=[0,15,35,65][a1?choose('焕影之灵',3):0];
        s.c2=on('命座2');
        s.c4=on('命座4');
        s.chase=on('命座6');
        break;
      case 105:
        if(cons>=1)s.night=on('夜暝');
        if(cons>=2)add('electro',8*choose('灵式超感',5));
        if(cons>=6)add('atk',10*choose('显象超感·前台',3));
        break;
      case 106:
        s.c4=on('命座4');
        s.c6=on('命座6');
        s.spirit=choose('战意（100起可施放）',200,200);
        if(s.spirit<100)s.spirit=0;
        if(a1)add('atk',30*night());
        if(a4&&s.spirit)add('damage',(s.spirit*.2+(s.c4?10:0))*on('战意增伤·初始'));
        if(on('命座1'))add('atk',40);
        s.mode=choose('命座2·夜魂形态',2);
        if(s.mode)add('baseAtk',200);
        if(s.mode===1||s.c6)add('defShred',20);
        break;
      case 107: {
        s.c1=on('命座1');
        s.c2=on('命座2');
        if(s.c2)add('em',125);
        s.c4=on('命座4');
        if(a1)add('hydroShred pyroShred',(s.c2?40:20)*on('冻结或融化'));
        const n=choose('命座6·秘律之数',40);
        if(n){add('damage',2.5*n);add('pyro hydro',1.5*n);}
        break;
      }
      case 108:
        if(a1)s.convert=conversion();
        if(cons>=4)add('em',60*on('施放爆发'));
        break;
      case 109:
        if(a4)add('em',100*on('梦浮·队友命中'));
        s.dream=on('梦浮');
        if(s.dream){
          s.swirl=skill[1];s.starSwirl=skill[5];
          s.dreamExcluded=choose('不可转化精通',3000);
          s.dreamHit=on('廓然梦生·下次周期命中');
        }
        s.snackSelf=on('点心·本人拾取');
        s.swirlMark=on('命座1');
        if(on('命座6')){s.swirlCrit=true;add('starSwirlCR',10);add('starSwirlCD',20);}
        break;
      case 110:
        if(a1)add('atk',20*on('标准动作'));
        s.nightsoul=choose('夜魂值（42起高档）',54,54);break;
      case 111:
        s.c1=on('命座1');
        if(a1)s.plunge=on('虹色坠击');
        if(a4)add('atk',35*choose('夜魂迸发',2));
        s.vigor=choose('命座4',2);
        if(on('命座6')){add('plungeCR burstCR',10);add('plungeCD burstCD',100);}
        break;
      case 112:
        if(a4){
          const n=choose('水冰人数·命中',4);
          add('hydroShred cryoShred',[0,5,10,15,55][n]);
        }
        if(on('命座1'))add('cryoCD',60);
        s.c6=on('命座6');
        break;
      case 113:
        s.convert=conversion();
        if(a1)GIParty.rescue(choose('全队夜魂值',150),cons>=2,add);
        if(a4)add('em',80*night());
        if(cons>=4)add('em',100*on('施放爆发'));
        break;
      case 114:
        s.c1=on('命座1');
        s.c2=on('命座2');
        s.flash=on('七相一闪');
        s.flashBoost=s.c2&&s.flash&&on('极恶技·尽后12.5秒');
        if(s.flashBoost)add('atk',70);
        s.c4=on('命座4');
        s.c6=on('命座6');
        s.severStacks=s.c6?choose('命座6·爆发消耗层数',3,1):0;
        s.extra=choose('蛇之狡谋·超过50',s.c2?22:12);
        s.rifts=choose('凋尽 1至4档',4);
        s.river=a4?choose('死河渡断',3):0;
        if(s.c4)add('atk',[0,10,20,40][s.river]);
        break;
      case 115:
        if(cons>=2)s.shieldBuff=on('圣眷护盾');
        break;
      case 116:
        if(a4)add('atkToEM',on('参数重构')*.06);
        s.conduction=on('命座1');
        s.c2=on('命座2');
        s.c6=on('命座6');
        break;
      case 119:
        s.c1=on('命座1');
        s.bloomHeal=s.c1&&choose('命座1·本次月绽放治疗',1,1);
        s.c2=on('命座2');
        s.c6=on('命座6');
        s.dew=choose('草露',3,1);
        add('dendroShred hydroShred',100*skill[7]*on('霜林圣域命中'));
        s.hymn=on('苍色祷歌');
        s.hymnBloom=burst[2]+(s.c2?5:0);
        s.hymnLunar=burst[3]+(s.c2?4:0);
        s.moon=a1?choose('月兆·初辉 / 满辉',2):0;
        if(s.moon===2){
          add('lunarBloomCR',10);add('lunarBloomCD',20);
          if(s.c2)add('lunarBloom',40);
          if(s.c6)add('lunarBloomElevation',25);
        }
        break;
      case 120:
        s.c2=on('命座2');
        s.c4=on('命座4');
        s.c6=on('命座6');
        s.full=full();
        if(a1)add('lunarCharged',20*s.full);
        if(a4)add('atkToEM',s.c4?.10:.08);
        if(s.c2&&s.full)add('electroShred',25);
        if(s.c4)add('atk',20);
        if(s.c6)add('lunarChargedElevation',35+s.full*10);
        break;
      case 121:
        if(cons>=1)add('em',80*on('施放战技或爆发'));
        if(cons>=6)add('electroCharged bloom lunar',on('施放爆发')*(15+20*full()));
        break;
      case 122:
        s.c1=on('命座1');
        s.c2=on('命座2');
        s.veils=a1?choose('伪秘之帷',s.c2?5:3):0;
        if(a1&&s.veils>=(s.c2?5:3))add('em',s.c2?200:100);
        if(on('命座4'))add('dendroShred',20);
        s.c6=on('命座6');
        s.moon=choose('月兆·初辉 / 满辉',2,1,1);
        if(s.c6&&s.moon===2)add('lunarBloomElevation',15);
        break;
      case 123:
        s.hex=on('魔导·秘仪');
        if(a1){
          s.dragon=choose('白焰减抗 / 黑蚀增幅',2);
          const bonus=s.hex?1.75:1;
          if(s.dragon===1)add('pyroShred',20*bonus);
          if(s.dragon===2)add('vapeMelt',40*bonus);
        }
        if(a4)s.sublimation=on('肇象熔炼');
        s.eclipse=on('命座1');
        if(on('命座2'))add('pyro',50);
        if(on('命座4'))add('burst',40);
        s.c6=on('命座6');
        if(s.c6&&s.dragon===1)add('defShred',30);
        break;
      case 124:
        s.convert=conversion();
        if(a1)s.cat=choose('协调器 1火增伤 2水治疗',2);
        if(a4)add('em',100*on('前台受治疗·生命值高于70%'));
        break;
      case 125: {
        if(a1)add('cr',5*choose('月诱',3));
        add('lunar',100*burst[1]*on('月之领域'));
        s.c1=on('命座1');
        if(s.c1)add('lunarElevation',1.5);
        s.gleam=on('命座2');
        const mb=choose('命座2·月曜类型',3);
        s.moonBuff=s.gleam?mb:0;
        if(s.gleam){add('hp',40);add('lunarElevation',7);}
        if(on('命座3'))add('lunarElevation',1.5);
        s.interference=on('命座4');
        if(s.interference)add('lunarElevation',1.5);
        if(on('命座5'))add('lunarElevation',1.5);
        const c6=choose('命座6',3);
        if(c6){
          add('lunarElevation',7);
          const el=['','electro','dendro','geo'][c6];
          add('hydroCD '+el+'CD',80);
        }
        break;
      }
      case 126: {
        if(a1)s.moon=on('太阴降');
        if(a4){const geo=choose('岩队友',3); add('def',15*geo);add('em',60*Math.min(3-geo,choose('水队友',3)))}
        s.first=on('命座1');
        const c2=choose('命座2',2);
        if(c2)add('crystallize',30);
        s.full=c2===2;
        s.beam=on('命座4');
        add('crystallizeElevation',1.6*choose('命座6·时隙浮光',30));
        break;
      }
      case 127:{
        s.members=a4?choose('水岩人数（至多3）',3,1):0;
        const skillOath=on('战技'), song=on('夜莺之歌');
        GIParty.lampOath(skillOath||song,full(),cons>=6,add);
        if(song){
          s.songGeo=burst[2]+[0,.07,.14,.24][s.members];
          if(cons>=4)add('flatDef',200);
        }
        break;
      }
      case 128: {
        s.convert=conversion();
        if(a1)s.team=choose('双风 / 双同色 / 两者',2);
        const oath=a4?choose('苍牙之誓',4):0;
        s.oath=7.5*oath;
        s.c1=on('命座1');
        s.c2=on('命座2');
        if(on('命座4'))add(s.convert!=='anemo'?'anemo '+s.convert:'anemo',20);
        if(on('命座6'))add('cd',20*oath);
        break;
      }
      case 129:
        s.c1=on('命座1');
        s.c2=on('命座2');
        s.c4=on('命座4');
        s.c6=on('命座6');
        s.rivalryCap=s.c1?300:100;
        s.rivalry=choose('争胜',s.rivalryCap);
        s.stratagem=choose('奇谋状态',1,1);
        s.fullBurst=s.c4&&s.stratagem;
        if(a4&&on('队友触发冰反应')&&s.stratagem)add('atk',15);
        if(on('魔导·秘仪')&&s.rivalry>=s.rivalryCap/2)add('normal charged',40);
        break;
      case 130:
        s.c6=on('命座6');
        if(a1)add('geoShred',15*choose('露米 / 露米满辉',2));
        if(a4)add('defToEM',.05*on('精通加成'));
        s.catalog=choose('命座1·历览编录',s.c6?10:5);
        if(s.c6&&s.catalog%2)s.catalog=null; // Do not infer odd leftovers in old saves.
        s.c2=on('命座2');
        if(s.c2)add('cd',40);
        add('def',25*choose('命座4',2));
        s.moon=choose('月兆·初辉 / 满辉',2,1,1);
        if(s.c6&&s.moon===2)add('crystallizeElevation',25);
        break;
      case 131:
        s.gift=choose('虚己之赐 / 圣祝之引',a4?2:1);
        s.c6=on('命座6');
        if(s.c6&&on('命座6·全队升变')&&s.gift)s.gift=2;
        s.giftScale=skill[4];s.giftCap=skill[5];
        s.hexProjection=on('魔导·秘仪');
        if(on('命座1'))add('unison',600);
        s.c2=on('命座2');
        if(s.c2&&s.gift===2)add('pyroShred',25);
        s.guidance=on('命座4');
        if(s.c6&&s.gift===2)add('ignoreDef',40);
        break;
      case 132:
        if(a1)s.convert=conversion();
        // The owner receives the separate 60% effect, never the ally's 30%.
        if(on('魔导·秘仪')&&on('振铃鼓舞下魔导队友触发反应'))add('atk',60);
        if(cons>=2&&on('寻猎魔女'))add('atk',10+5*choose('寻猎命中',6));
        if(cons>=6)add('flatAtk',350*on('命座6·触发反应'));
        break;
      case 133: {
        if(a4)add('atkToEM',.08);
        if(a1){
          s.power=on('解算功率超过50');
          s.tactics=choose('改进战术',10);
        }
        if(on('命座1'))add('stellar',30);
        const ray=choose('命座2·冷凝射线',4);
        if(ray)s.rayCD=20+20*ray;
        s.c4=on('命座4');
        s.c6=on('命座6');
        if(s.c6)add('stellarElevation',20);
        break;
      }
      case 136: {
        s.c1=on('命座1');
        s.c4=on('命座4');
        s.c6=on('命座6');
        const cap=s.c1?5:4;
        const stable=a1?choose('稳态·信标',cap):0;
        if(a1)add('em',30*stable);
        // Old builds only stored the EM count. A separate choice can override it, including zero.
        s.beaconsSpent=choose('末次引爆·消耗信标',cap,stable);
        if(a4)add('cr',5*choose('创造信标',4));
        if(s.c1)add('cd',40);
        const core=choose('命座2',2);
        add('em',[0,123,234][core]);
        if(core&&s.enemyInField)add('cryoShred electroShred',20);
        if(s.c6)add('starSuperElevation',20);
        break;
      }
      case 137:
        s.impact=a4?choose('消耗冲击势能',cons>=4?130:100,40):0;
        if(on('攻斥指令')){
          if(s.polarActive)s.commandStarSuper=level(ch,s,0).params[7]+.009*s.impact;
          else s.command=level(ch,s,0).params[6]+.003*s.impact;
        }
        if(cons>=6)add('electroCR',10*on('命座6·雷霰重弹命中'));
        if(cons>=2){
          add('em',100*on('施放战技'));
          s.overflow=choose('溢出冲击势能',20);
        }
        break;
      case 140:
        add('hydroShred cryoShred',100*skill[7]*on('战技命中'));
        s.vortex=a1&&on('流荡风旋');
        if(a1&&on('风旋·风抗'))add('anemoShred',35);
        s.song=on('遥久之歌');
        if(a4)s.chorus=on('领唱或重唱');
        s.songHeal=on('命座1');
        if(on('命座2')){
          if(s.vortex)add('starSwirlCD',60);
          else add('hydroCD cryoCD',50);
        }
        add('hp',20*choose('命座4·生命不低于40%',3));
        s.lowHeal=on('命座4·生命低于40%');
        if(on('命座6')){
          add('starSwirlElevation',25);
          add('hydro cryo',60);
        }
        break;
      case 143:
        s.c4=on('命座4');
        s.c6=on('命座6');
        s.infused=on('巡风列装');
        if(a1)s.order=choose('整肃',6);
        if(a4){
          const n=Math.max(1,choose('冰风人数',4,1)),f=s.c4?3:1;
          if(s.radianceSwirl){add('atk',6*n*f);add('em',25*(4-n)*f);}
        }
        if(on('命座1'))add('starSwirl',20);
        if(on('命座2'))add('atk',40);
        if(s.c6)add('starSwirlElevation',20);
        break;
      case 147: {
        s.c1=on('命座1');
        s.c6=on('命座6');
        const anchor=a1?choose('准雷定锚 / 辉映',2):0;
        add('electroShred',15*anchor);add('cryoShred',anchor===2?30:0);
        s.service=choose('护持之志 / 荡除之志',2);
        if(a4&&s.service===1)add('atk',20);
        s.c2Order=on('命座2·清扫御令');
        const castQ=on('施放爆发');
        if(s.service&&castQ&&s.polarActive&&!s.c2Order){
          if(s.service===1){s.gift=1;s.giftScale=burst[5]*(s.c1?2:1);s.giftCap=burst[6]*(s.c1?2:1);}
          else s.purge=burst[7]*(s.c1?2.2:1);
        }
        if(on('命座2·祝歌'))s.chorusDanica=s.service===2?5:.8;
        if(s.c6)add('starSuperElevation',15);
        break;
      }
      case 148:
        GIParty.hunter(s,choose('猎者之准·前台',cons>=6?2:1),skill[4],choose,add);
        break;
      case 149: {
        s.c1=on('命座1');
        s.c4=on('命座4');
        const honors=a1?choose('荣勋份数',4):0;
        const hMult=s.c4?1.3:1;
        if(honors){
          add('cd',12*honors*hMult);
          if(s.c1)add('atk',15*honors*hMult);
        }
        add('stellar',100*burst[1]*on('致新世界'));
        s.grace=choose('命座2',2);
        if(s.grace===1)add('stellarCD',50);
        if(s.grace)add('stellarElevation',5);
        const c6=choose('命座6',2);
        if(c6===1){add('stellarElevation',10);s.c6Triumph=1;}
        else if(c6===2){add('stellarElevation',20);s.c6Doom=1;}
        break;
      }
      case 150: {
        s.c1=on('命座1');
        s.c2=on('命座2');
        s.c4=on('命座4');
        s.c6=on('命座6');
        const stacks=a1?choose('华彩',s.c1?6:4):0;
        add('stellar',stacks*15);
        if(s.c2)add('atk',7*stacks);
        const c2Type=choose('命座2·倒影',2);
        if(s.c2&&c2Type)add(c2Type===1?'cryoShred electroShred':'cryoShred anemoShred',20);
        if(s.c6)add('stellarElevation',20+(stacks?25:0));
        add('stellar',100*burst[2]*on('雪鹄之梦'));
        break;
      }
    }
  }

  function category(name,slot,id){
    if(id===106&&slot===1&&name.includes('驰轮车冲刺'))return 'skill';
    if(slot===0||slot===1&&(
      [114,120,126,128,129].includes(id)&&/段伤害|重击|坠地|下坠|苍噬/.test(name)&&!/灵驹|额外/.test(name)||
      id===106&&name.includes('驰轮车')||id===104&&/追影弹|多重瞄准/.test(name)||
      id===102||id===113||id===122&&name.includes('幻戏')||
      id===147&&name.includes('普通攻击')||id===149&&/^[一二三四五]段/.test(name)
    )){
      if(/重击|瞄准射击|追影弹|幻戏|苍噬|月露涤荡|唤灵之祷|贯影箭|小小关心气泡|功率过载|递变聚爆|臼炮直射/.test(name))return 'charged';
      if(/下坠|坠地|下落/.test(name))return 'plunge';
      return 'normal';
    }
    if(id===111&&name.includes('大火山'))return 'plunge';
    if(id===149&&slot===2&&/裁灭|凯旋/.test(name))return 'skill';
    return slot===1?'skill':'burst';
  }
  function stat(str){
    if(str.includes('生命值'))return 'allHP';
    if(str.includes('防御力'))return 'alldef';
    if(str.includes('精通'))return 'allEM';
    if(str.includes('攻击力'))return 'allatk';
  }
  function parts(expr,params){
    // Distinguish "ATK + EM" from two independent hits. In "x+y DEF" both
    // hits scale on DEF, and the untyped flat part of a shield stays flat.
    const defaultKey=stat(expr)||'allatk';
    return expr.split('+').flatMap(piece=>{
      const match=piece.match(/\{param(\d+):([^}]+)\}/);
      if(!match)return [];
      const number=+match[1], value=params[number-1], pct=match[2].includes('P');
      const key=pct?(stat(piece)||defaultKey):'fix';
      const count=+(piece.match(/[*×](\d+)/)?.[1]||1);
      return [{key,value:value*(pct?100:1),count,number}];
    });
  }
  const lunarElement={lunarCharged:'electro',lunarBloom:'dendro',crystallize:'geo'};
  function special(id,slot,name,n,variant){
    if(/星超导|星扩散/.test(name)){
      if(name.includes('星超导/星扩散'))return variant?'starSwirl':'starSuper';
      if(/雷元素[^/]*\/星超导/.test(name)&&!variant)return;
      return name.includes('星超导')?'starSuper':'starSwirl';
    }
    if(id===136&&slot===1&&[4,5].includes(n))return 'starSuper';
    if(id===119&&slot===1&&n===3||id===122&&slot===1&&n>=9||id===125&&slot===0&&n===6)return 'lunarBloom';
    if(id===120&&slot===2&&[2,3,6,7].includes(n))return 'lunarCharged';
    if(id===125&&slot===1)return ({3:'lunarCharged',4:'lunarBloom',5:'crystallize'})[n];
    if(id===126&&((slot===1&&[2,3].includes(n))||(slot===2&&n===2))||id===130&&slot===1&&n>=2)return 'crystallize';
  }

  function splitSlashTitle(title,j){
    return title
      .replace(/星超导\/星扩散/g,j?'星扩散':'星超导')
      .replace(/Stellar-Conduct\/Stellar Swirl/g,j?'Stellar Swirl':'Stellar-Conduct')
      .replace(/星電導\/星拡散/g,j?'星拡散':'星電導')
      .replace(/雷元素伤害\/星超导伤害/g,j?'星超导伤害':'雷元素伤害')
      .replace(/Electro DMG\/Stellar-Conduct DMG/g,j?'Stellar-Conduct DMG':'Electro DMG')
      .replace(/雷元素ダメージ\/星電導ダメージ/g,j?'星電導ダメージ':'雷元素ダメージ')
      .replace(/低空\/高空/g,j?'高空':'低空')
      .replace(/Low\/High/g,j?'High':'Low');
  }
  function wholeName(base,lang){
    const stem=base.replace(/伤害$/,'').replace(/\s*(?:DMG|Damage)$/i,'').replace(/の?ダメージ$/,'').trim();
    return stem+(lang==='CN'?'全部伤害':lang==='JP'?'全部ダメージ':' Whole DMG');
  }
  function attacks(ch,slot,v,lang){
    const s=v.state,id=s.code,c=s.cons,el=s.element||elements[ch.element],result=[];
    const rank=level(ch,s,slot), burst=level(ch,s,2).params;
    const text=rank['Description'+lang]||rank.DescriptionCN;
    const wantSuper=Boolean(s.polarActive), wantSwirl=!wantSuper&&Boolean(s.radianceSwirl);
    const hasRadiance=wantSuper||wantSwirl;
    const allowConvert=rx=>rx==='starSuper'?wantSuper:rx==='starSwirl'?wantSwirl:true;
    const allowInherent=rx=>rx==='starSuper'?(wantSuper||!wantSwirl):rx==='starSwirl'?wantSwirl:true;
    const tName=ch.talentdata[slot][lang==='JP'?'JAname':lang+'name'];
    const append=(name,terms,type='other',extra={})=>result.push({name,terms,type,el,...extra});
    const makeTotal=(name,tel,type,entries)=>{
      const partsList=entries.filter(Boolean).map(e=>e.row?e:{row:e,mult:1}).filter(e=>e.row&&e.mult>0);
      if(partsList.length<2&&!(partsList.length===1&&partsList[0].mult>1))return null;
      return {name,el:tel,type,parts:partsList};
    };
    const normalCombo=[];
    let lastNormalIdx=-1;
    if(slot===0&&hideNA(id))return [];
    rank.DescriptionCN.forEach((line,i)=>{
      const [name,expr]=line.split('|');
      if(id===95&&slot===0&&!name.includes('小小关心气泡'))return;
      if(id===103&&slot===0&&!/刃轮巡猎|下坠|坠地/.test(name))return;
      if(id===111&&slot===0&&!/重击|下坠|坠地/.test(name))return;
      if(id===125&&slot===0&&!name.includes('月露涤荡'))return;
      if(id===133&&slot===0&&!/重击扫射|重击冷凝射线|功率过载/.test(name))return;
      if(id===136&&slot===0&&!name.includes('递变聚爆'))return;
      if(!expr||!/伤害|瞄准射击|幻戏虚影|治疗量|吸收量|回复生命值/.test(name)||
        /提升|增加|加成|冷却|间隔/.test(name))return;
      const title=(text[i]||line).split('|')[0];
      const utility=/治疗量|回复生命值/.test(name)?'heal':name.includes('吸收量')?'shield':null;
      const isNormalSeq=slot===0&&!utility&&(/^[一二三四五六]段伤害/.test(name)||id===103&&/^刃轮巡猎[一二三四]段伤害/.test(name));
      // Slash-separated coefficients represent alternatives (low/high plunge,
      // elemental vs. stellar hits), not a sum. "per point" text may contain /.
      const variants=expr.split('/').filter(p=>p.includes('{param'));
      variants.forEach((part,j)=>{
        const items=parts(part,rank.params);
        if(!items.length)return;
        const mixed=utility||new Set(items.map(x=>x.key)).size>1;
        const hits=mixed?[items]:items.map(x=>[x]);
        const icePair=id===-2&&slot===0&&s.iceCharge&&name==='重击伤害';
        const iceReaction=icePair&&(wantSuper?'starSuper':wantSwirl?'starSwirl':undefined);
        const cleanTitle=icePair?translate('重击·冰凝',lang)+
          (iceReaction?' · '+translate(iceReaction==='starSuper'?'星超导':'星扩散',lang):''):
          variants.length>1?splitSlashTitle(title,j):title;
        const variantSuffix=variants.length>1&&cleanTitle===title?' ['+(j+1)+']':'';
        const subRows=[];
        hits.forEach((hit,k)=>{
          const n=hit[0].number;
          const type=category(name,slot,id);
          const reaction=special(id,slot,name,n,j);
          // Stellar Radiance switching and mixed-damage filtering.
          if(id===-2&&slot===2){
            if(!reaction&&hasRadiance)return;
            if(reaction&&!allowConvert(reaction))return;
          }
          if(id===133){
            if(slot===0&&name.includes('冷凝射线')){
              if(!reaction&&hasRadiance)return;
              if(reaction&&!allowConvert(reaction))return;
            }
            if(slot===1&&name.includes('棱晶弹')&&reaction&&!allowConvert(reaction))return;
            if(slot===2&&name.includes('聚能光束')){
              if(!reaction&&hasRadiance)return;
              if(reaction&&!allowConvert(reaction))return;
            }
          }
          if(id===143&&name.includes('灵剑')){
            if(!reaction&&wantSwirl)return;
            if(reaction==='starSwirl'&&!wantSwirl)return;
          }
          if(id===147&&slot===2&&reaction==='starSuper'&&!wantSuper)return;
          if(id===149){
            if(slot===1){
              if(reaction&&!allowConvert(reaction))return;
              if(!reaction&&/^[一三]段冰元素伤害/.test(name)&&hasRadiance)return;
            }
            if(slot===2&&reaction&&!allowInherent(reaction))return;
          }
          if(id===150&&slot===1){
            if(name.includes('破晓终奏')&&reaction&&!allowInherent(reaction))return;
            if(/(?:拂羽|旋翼)舞步/.test(name)){
              if(!reaction&&hasRadiance)return;
              if(reaction&&!allowConvert(reaction))return;
            }
          }
          const suffix=variantSuffix+(hits.length>1?' ['+(k+1)+']':'');
          const row={type,el,terms:hit.map(x=>[x.key,x.value]),count:hit[0].count,utility,reaction,name:cleanTitle+suffix,_cn:name,_n:n};
          const plus=(key,value)=>{if(value)row.terms.push([key,value])};
          if(slot===0&&ch.weapon!=='catalyst'&&!/蓄力瞄准|刃轮巡猎|雷霆飞缒|臼炮直射|贯影箭|小小关心气泡/.test(name)&&!s.infused)
            row.el='physical';
          if(reaction)row.el=lunarElement[reaction]||el;
          if(id===-1&&slot===0){
            if(s.infused)row.cd=40;
            if(s.fireBite&&type==='charged'){row.el='pyro';plus('allatk',200)}
          }
          if(id===-2){
            if(icePair){
              row.el='cryo';row.reaction=iceReaction;
              plus('allatk',140);
            }else if(slot===0&&s.infused)plus('allatk',80);
            if(slot===2)plus('allatk',burst[n]*100*s.cold);
          }
          if(id===95&&slot===1&&n<=2)row.factor=1+.05*s.bubble;
          if(id===97&&slot===0&&n===7){
            if(s.sand)plus('allEM',700);
            if(c>=1)row.cr=15;
          }
          if(id===99&&s.scent&&slot===0){row.el='dendro';plus('allatk',300)}
          if(id===100&&slot===1&&s.a4)plus('alldef',20);
          if(id===101&&slot===1&&n===2){
            plus('allatk',320*(s.hunter||0));
            if(s.c1)row.cd=100;
            if(s.first)row.bonus=100;
          }
          if(id===102&&slot===1){
            plus('allHP',rank.params[1]*100*s.wave);
            if(s.wave===3)plus('allHP',rank.params[2]*100+(s.first?66:0));
            row.factor=[1,.86,.72,.72,.72,.72][s.targets]||.72;
          }
          if(id===102&&slot===2)plus('allHP',15*(s.surf||0));
          if(id===103&&slot===0){
            if(s.skate&&type==='plunge')row.el='geo';
            if(s.blessing)plus('alldef',65);
            if(s.nightBlessing&&type!=='charged')plus('alldef',300);
          }
          if(id===104&&/焕光追影弹|溢光索魂弹/.test(name)){
            if(s.convert==='anemo')return;
            row.el=s.convert;
            if(slot===1)row.bonus=s.bullets;
          }
          if(id===104&&s.chase&&slot===1&&n>=3)row.cd=120;
          if(id===106){
            if(slot===2&&!s.spirit)return;
            if(slot===2)plus('allatk',burst[2]*100*s.spirit+(s.mode===2?120:0));
            if(slot===1&&type==='normal'&&n!==9)plus('allatk',burst[3]*100*s.spirit+(s.mode===2?60:0));
            if(slot===1&&type==='charged')plus('allatk',burst[4]*100*s.spirit+(s.mode===2?90:0));
          }
          if(id===107&&s.a4&&slot===1&&n===5)plus('allEM',90);
          if(id===107&&s.a4&&slot===2&&n===1)plus('allEM',1200);
          if(id===109&&slot===1&&n===1&&s.dreamHit)plus('allEM',1000);
          if(id===109&&slot===2&&utility==='heal'&&n===3){
            row.name=translate(s.snackSelf?'点心·本人治疗 +100%':'点心·其他角色治疗',lang);
            if(s.snackSelf)row.factor=2;
          }
          if(id===108&&slot&&s.a4&&!utility)plus('allEM',slot===1?309:774);
          if(id===113&&slot===2&&n===2){
            if(s.convert==='anemo')return;
            row.el=s.convert;
          }
          if(id===111){
            if(s.plunge&&name.includes('坠地'))plus('allatk',name.includes('激情')||s.c1?180:50);
            if(s.vigor===1&&name.includes('坠地'))plus('fix',Math.min(20000,5*(s.atk||0)));
            if(s.vigor===2&&slot===2)row.bonus=100;
          }
          if(id===114){
            if(slot===1&&type==='normal'){
              row.factor=[1,1.1,1.2,1.7][s.river];
              if(s.rifts)row.bonus=burst[2+s.rifts]*100;
            }
            if(slot===2){plus('allatk',burst[2]*100*s.extra);row.factor=[1,1.05,1.15,1.6][s.river]}
          }
          if(id===119&&reaction){if(!s.dew)return;row.terms[0][1]*=s.dew}
          if(id===121&&slot===2&&s.a4)plus('allEM',50);
          if(id===122&&slot===1&&n===7&&s.c6){
            row.reaction='lunarBloom';row.terms=[['allEM',85]];
          }
          if(id===122&&row.reaction){
            if(s.c1)plus('allEM',60);
            row.factor=1+.08*s.veils;
          }
          if(id===122&&slot===2)row.bonus=100*burst[4]*s.veils;
          if(id===123&&slot===2){
            if(s.sublimation&&n>=7){
              const a4=1+Math.min(.75,(s.atk||0)*.0003);
              // The dark tick's C1 is added after A4 in both single rows and totals.
              if(n===8&&s.eclipse)row.terms[0][1]*=a4;
              else row.factor=a4;
            }
            if(s.eclipse&&[4,5,6,8].includes(n))plus('allatk',150);
            if(s.c6)row.ignore=([4,5,6,8].includes(n)?70:30);
          }
          if(id===124){
            if(slot===1&&n===5||slot===2&&n===2){
              if(s.convert==='anemo')return;
              row.el=s.convert;
            }
            if(slot===2&&n===2&&s.cat===1)row.factor=1.3;
            if(slot===2&&utility&&s.cat===2)row.factor=1.2;
          }
          // These flat reaction bonuses do not receive the EM or base DMG multipliers.
          if(id===125&&s.interference&&slot===1&&reaction)row.extra=[['allHP',n===4?2.5:12.5]];
          if(id===126&&slot===1&&n===2){
            if(s.moon)row.extra=[['alldef',s.full?550:60]];
            if(s.first)row.bonus=220;
          }
          if(id===126&&slot===1&&n===3&&s.beam)row.factor=2.5;
          if(id===115&&slot===2&&utility==='shield'&&s.shieldBuff)row.factor=1.25;
          if(id===128&&slot){
            if(slot===1&&n!==1)row.factor=[1,1.4,2.2][s.team||0]*(s.c1&&n>=14?2:1);
            if(slot===1&&n!==1)row.bonus=s.oath||0;
            if(slot===1&&[3,4,6,8,10,12,14,16].includes(n)||slot===2&&n===1)row.el=s.convert;
          }
          if(id===129){
            if(slot===1&&n===17)row.factor=1+rank.params[17]*s.rivalry;
            if(slot===2)row.factor=1+rank.params[1]*(s.fullBurst?s.rivalryCap:s.rivalry);
            if(s.c6&&((slot===1&&n===17)||slot===2))row.cd=175;
          }
          if(id===130&&reaction&&n===3){
            row.hammer=true;
            if(s.c2)row.cd=150;
          }
          if(id===131&&slot===2&&n===2){row.type='other';if(s.hexProjection)plus('allatk',300);}
          if(id===132&&slot===1&&n===2)row.el=s.convert||'anemo';
          if(id===133){
            if(slot===0&&type==='charged')row.el='cryo';
            if(slot===0&&reaction&&s.rayCD)row.cd=s.rayCD;
            if(slot===1&&s.power&&reaction)row.factor=4;
            if(slot===2&&reaction&&s.tactics)row.factor=1+.1*s.tactics;
          }
          if(id===136&&slot===1){
            if(n===4)row.name=translate('信标溢出·每枚',lang);
            if(n===5){
              if(!s.beaconsSpent)return;
              // One detonation: only its EM coefficient scales with the number spent.
              row.terms[0][1]*=s.beaconsSpent;
              row.name=translate('末次引爆·单次',lang)+' ('+s.beaconsSpent+')';
            }
            if(s.c6&&n>=3)row.factor=1.15;
          }
          if(id===137&&c>=6&&(slot===0&&n===5||slot===2&&n===2))row.bonus=100;
          if(id===137&&slot===1&&utility&&s.overflow)plus('allatk',s.overflow*8);
          if(id===140&&slot===1&&s.lowHeal&&utility==='heal')row.factor=1.5;
          if(id===140&&slot===2&&s.song)row.factor=1+burst[1];
          if(id===143&&name.includes('灵剑'))row.factor=1+.1*(s.order||0);
          if(id===147){
            if(slot===2&&n===3)row.count=3;
            if(slot===1&&n===3){
              const f=s.c2Order?1.5:1+(s.purge||0);
              if(f!==1)row.factor=f;
              if(s.c6&&s.service===2){
                row.cr=Math.min(10,(s.atk||0)*.005);row.cd=row.cr*10;
              }
            }
          }
          if(id===149){
            if(slot===1&&!reaction&&hasRadiance&&/^(?:苍星圣冕|二段|四段|五段)冰元素伤害/.test(name)&&row.count>1)
              row.count=row.count-1;
            if(s.grace===2&&(type==='normal'||/永夜将明|裁灭/.test(name)))row.factor=1.3;
            if(s.c6Triumph&&name.includes('凯旋'))row.factor=(row.factor||1)*2;
            if(s.c6Doom&&name.includes('裁灭三段'))row.factor=(row.factor||1)*2.5;
          }
          result.push(row);
          if(!utility)subRows.push(row);
          if(isNormalSeq){normalCombo.push(row);lastNormalIdx=result.length-1;}
          if(id===108&&slot===1&&!utility&&s.convert&&s.convert!=='anemo')
            result.push({...row,el:s.convert,name:title+' · '+s.convert,factor:.5});
        });
        if(hits.length>1&&subRows.length>1){
          const totalEl=id===128&&slot===1?'anemo':subRows[0].el;
          const total=makeTotal(wholeName(cleanTitle,lang),totalEl,subRows[0].type,subRows);
          if(total){
            result.push(total);
            if(isNormalSeq)lastNormalIdx=result.length-1;
          }
        }
      });
    });
    if(slot===1){
      if(id===102&&s.targets>0&&result[0]){
        const bite=result[0];
        const missile={...bite,name:translate('鲨鲨飞弹伤害',lang),terms:bite.terms.map(t=>[...t]),_cn:'鲨鲨飞弹伤害'};
        result.push(missile);
        if(s.targets>1){
          const total=makeTotal(wholeName(missile.name,lang),'hydro','normal',[{row:missile,mult:s.targets}]);
          if(total)result.push(total);
        }
      }
      const passive=ch.talentdata[3][lang==='JP'?'JAname':lang+'name'];
      if(id===95&&s.a1)append(passive,[['allHP',s.c1?10:8],['fix',s.c1?-3000:-2400]],'other',
        {utility:'buff',floor:0,cap:s.c1?3500:2800});
      if(id===95&&s.c2)append(translate('水球护盾',lang),[['allHP',30]],'other',{utility:'shield'});
      if(id===99&&s.a1)append(translate('「清露香氛」攻击伤害',lang),[['allatk',600]],'other',{bonus:s.c1?20:0});
      if(id===100&&c>=6)append('C6',[['alldef',200]]);
      if(id===101&&s.c6)append('C6',[['allatk',700+320*(s.hunter||0)]],'skill',{cd:s.c1?100:0,bonus:s.first?100:0});
      if(id===103&&s.nightBlessing)append('C6',[['alldef',120]],'other',{utility:'heal'});
      if(id===104){
        if(s.a4)append(translate('流焰追影弹',lang),[['allatk',150*rank.params[s.convert==='anemo'?2:3]]],
          'charged',{el:s.convert});
        if(s.c2&&s.convert!=='anemo')append('C2',[['allatk',400]],'charged',{el:s.convert});
      }
      if(id===105&&s.a1)append(translate('显象超感',lang),[['allatk',160]],'other',{bonus:s.night?50:0});
      if(id===106&&s.c6)append('C6',[['allatk',s.mode===1?200:500]],'skill');
      if(id===107&&s.c1)append('C1',[['allEM',200]],'other',{utility:'buff'});
      if(id===107&&s.c4)append('C4',[['allEM',1800]],'skill');
      if(id===109&&s.dreamHit&&wantSwirl)
        append(translate('廓然梦生·直伤星扩散',lang),[['allEM',1000]],'other',{reaction:'starSwirl'});
      if(id===112&&s.c6)append('C6',[['allatk',500]],'skill');
      if(id===113&&c>=6)append('C6',[['allatk',120]],'normal');
      if(id===114&&s.c1)append(translate('晶刃',lang),[['allatk',500]],'charged');
      if(id===114&&s.c6)for(const type of ['normal','charged'])
        append('C6 · '+translate(type==='normal'?'普攻':'重击',lang),[['allatk',180]],type,{count:3});
      if(id===120&&s.c2)append('C2',[['allatk',50]],'other',{reaction:'lunarCharged'});
      if(id===116&&s.a1)append(passive,[['allatk',65]],'other',{reaction:'lunarCharged'});
      if(id===116&&s.c6)append('C6',[['allatk',135]],'other',{reaction:'lunarCharged'});
      if(id===119&&s.c6)append('C6',[['allEM',185]],'other',{
        reaction:'lunarBloom',receivesHymn:true,consumesHymn:false
      });
      if(id===122&&s.c6)append('C6',[['allEM',s.c1?180:120]],'other',{reaction:'lunarBloom',factor:1+.08*s.veils});
      if(id===125&&s.c1)append('C1',[['allHP',12]],'other',{utility:'shield'});
      if(id===128&&s.c2)append('C2',[['allatk',800]]);
      if(id===129&&s.c2)append('C2',[['allatk',500]]);
      if(id===131){
        const paid=s.giftPaid||GIParty.nicoleGrant(s.gift,s.c2,s.atk||0,s.giftScale,s.giftCap);
        const terms=[['fix',paid.scaled]];
        if(paid.sharing)terms.push(['fix',paid.sharing]);
        if(paid.constellation)terms.push(['fix',paid.constellation]);
        append(translate(s.gift===2?'圣祝之引·攻击力':'虚己之赐·攻击力',lang),terms,'other',{utility:'buff'});
      }
      if(id===132&&s.a4)append(translate('振铃鼓舞·增伤%',lang),[['allatk',2.5],['fix',-50]],'other',{utility:'buff',floor:0,cap:50});
      if(id===136&&s.c4)append('C4',[['allEM',300]],'other',{reaction:'starSuper'});
      if(id===143&&s.c6){
        append('C6',[['allatk',150]],'skill');
        const blade=translate('灵剑',lang)+(wantSwirl?' · '+translate('星扩散',lang):'');
        append('C6 · '+blade,[['allatk',200]],'skill',{
          reaction:wantSwirl?'starSwirl':undefined,factor:1+.1*(s.order||0)
        });
      }
      if(id===133){
        if(s.c4&&hasRadiance){
          if(wantSuper)append('C4 · '+translate('星超导',lang),[['allatk',125]],'other',{reaction:'starSuper'});
          if(wantSwirl)append('C4 · '+translate('星扩散',lang),[['allatk',187.5]],'other',{reaction:'starSwirl'});
        }
        if(s.c6){
          if(!hasRadiance)append('C6',[['allatk',100]],'charged',{count:4});
          else{
            if(wantSuper)append('C6 · '+translate('星超导',lang),[['allatk',80]],'other',{reaction:'starSuper',count:4,cd:s.rayCD||0});
            if(wantSwirl)append('C6 · '+translate('星扩散',lang),[['allatk',120]],'other',{reaction:'starSwirl',count:4,cd:s.rayCD||0});
          }
        }
      }
      if(id===150){
        const emitInherent=(lbl,mult)=>{
          if(allowInherent('starSuper'))append(lbl+' · '+translate('星超导',lang),[['allatk',mult]],'other',{reaction:'starSuper'});
          if(allowInherent('starSwirl'))append(lbl+' · '+translate('星扩散',lang),[['allatk',mult*1.5]],'other',{reaction:'starSwirl'});
        };
        if(s.c1)emitInherent('C1',300);
        if(s.c4)emitInherent('C4',66);
      }
    }
    if(slot===0&&id===137){
      append(translate('攻斥指令·雷伤',lang),[['allatk',100*rank.params[6]+.3*s.impact]],'other',{utility:'buff'});
      append(translate('攻斥指令·星超导',lang),[['allatk',100*rank.params[7]+.9*s.impact]],'other',{utility:'buff'});
    }
    if(slot===0&&id===119&&s.c6){
      const terms=[['allEM',150]];
      const conversion={reaction:'lunarBloom',requiresHymn:true,consumesHymn:!!s.hymn};
      // The per-hit preview stays outside the fold. Each active hit replaces
      // its original Dendro hit in the loop, using the same availability flag.
      append('C6',terms,'other',conversion);
      if(s.hymn)for(const hit of normalCombo)
        Object.assign(hit,conversion,{terms,convertedNormal:true});
    }
    if(slot===2){
      if(id===97){
        // Dusk Bolts inherit each normal hit, but use charged DMG modifiers.
        const normal=level(ch,s,0);
        for(let i=0;i<3;i++)for(const item of parts(normal.DescriptionCN[i].split('|')[1],normal.params))
          append(translate('瞑弦矢',lang)+' '+(i+1),[['allatk',item.value],['allEM',100*burst[0]]],'charged');
      }
      if(id===104&&s.c4&&s.convert!=='anemo')append('C4',[['allatk',400]],'charged',{el:s.convert});
      if(id===105&&c>=6)append('C6',[['allatk',320]],'other',{bonus:s.night?50:0});
      if(id===110)append(translate('动能标示·攻击力',lang),
        [['allatk',100*(s.nightsoul>=42?burst[1]:burst[2]*s.nightsoul)]],'other',{utility:'buff',cap:burst[3]});
      if(id===110&&s.a4)append(translate('热身效应',lang),[['allatk',60]],'other',{utility:'heal'});
      if(id===112&&s.a1)append(translate('康复食疗',lang),[['allatk',138.24]],'other',{utility:'heal'});
      if(id===114&&s.severStacks)
        append(translate('C6 · 爆发协同',lang)+' '+750*s.severStacks+'%',[['allatk',750]],'burst',
          {count:s.severStacks,sever:true});
      if(id===115&&s.a4)append(translate('西风之眷·攻速%',lang),[['allHP',.05]],'other',{utility:'buff',cap:20});
      if(id===115&&c>=6)append('C6 · '+translate('西风之眷·攻速%',lang),[['fix',10]],'other',{utility:'buff'});
      if(id===116&&s.c2)append('C2',[['allatk',300]],'other',{reaction:'lunarCharged'});
      if(id===119){
        append(translate('苍色祷歌·绽放',lang),[['allEM',100*s.hymnBloom]],'other',{utility:'buff'});
        append(translate('苍色祷歌·月绽放',lang),[['allEM',100*s.hymnLunar]],'other',{utility:'buff'});
        // E and Q share the same healing window. Preview the trigger once, in the Burst panel.
        if(s.bloomHeal)append(translate('C1 · 月绽放前台治疗',lang),[['allEM',500]],'other',{utility:'heal'});
      }
      if(id===121&&c>=2)append('C2',[['allatk',25],['allEM',s.a4?150:100]],'burst');
      if(id===127){
        if(c>=2)append('C2',[['allEM',400],['alldef',200]],'burst');
        const n=s.members;
        append(translate('夜莺之歌·岩伤',lang),[['allEM',100*burst[2]+[0,7,14,24][n]]],'other',{utility:'buff'});
        append(translate('夜莺之歌·月结晶',lang),[['allEM',100*burst[3]+[0,48,96,160][n]]],'other',{utility:'buff'});
      }
      if(id===132&&s.a1&&s.convert&&s.convert!=='anemo')append(translate('狩灾誓锤',lang),[['allatk',150]],'burst',{el:s.convert});
      if(id===132&&c>=4&&s.convert&&s.convert!=='anemo')append('C4 · '+translate('狩灾誓锤',lang),[['allatk',80]],'burst',{el:s.convert});
      if(id===148&&s.a1)append(translate('图加林·治疗',lang),[['allatk',120]],'other',{utility:'heal'});
    }
    // Layer C: Normal Attack combo total right after the last N-Hit row.
    if(slot===0&&normalCombo.length>=2&&lastNormalIdx>=0){
      const baseLbl=id===103?'刃轮巡猎':'普通攻击';
      const comboTotal=makeTotal(wholeName(translate(baseLbl,lang),lang),normalCombo[0].el,'normal',normalCombo);
      if(comboTotal)result.splice(lastNormalIdx+1,0,comboTotal);
    }
    if(id===103&&slot===0){
      const skate=result.filter(r=>r.name.includes('刃轮巡猎'));
      const rest=result.filter(r=>!r.name.includes('刃轮巡猎'));
      result.length=0;result.push(...skate,...rest);
    }
    // Anastasya Slot 1: group each step so Cryo and Stellar hits stay adjacent in 1-2-3-4-5 order.
    if(id===149&&slot===1){
      const keys=['点按','长按','苍星圣冕','一段','二段','三段','四段','五段'];
      const ordered=[];
      for(const k of keys){
        const grp=result.filter(r=>r._cn&&r._cn.startsWith(k));
        ordered.push(...grp);
        if(hasRadiance&&['苍星圣冕','二段','四段','五段'].includes(k)&&grp.length===2){
          const tot=makeTotal(wholeName(translate(k,lang),lang),'cryo',grp[0].type,grp);
          if(tot)ordered.push(tot);
        }
      }
      for(const r of result)if(!ordered.includes(r))ordered.push(r);
      result.length=0;result.push(...ordered);
    }
    // Layer B: Multi-stage skills dealt together in one cast/attack.
    const insertAfter=(pred,total)=>{
      if(!total)return;
      let idx=-1;
      for(let i=0;i<result.length;i++)if(pred(result[i]))idx=i;
      if(idx>=0)result.splice(idx+1,0,total);
      else result.push(total);
    };
    if(id===-2&&slot===2){
      const jav=result.find(r=>r._cn&&r._cn.includes('投矛单段'));
      if(jav){
        const count=Math.round(burst[2])+(s.cold>=8?Math.round(burst[3]):0);
        insertAfter(r=>r===jav,makeTotal(wholeName(tName,lang),jav.el,'burst',[{row:jav,mult:count}]));
      }
    }
    if(id===114&&slot===2){
      // Ruin is outside Seven-Phase Flash. Remove only the C2 ATK grant
      // from each ATK term, before the stance-independent damage factor.
      if(s.flashPaid)for(const row of result){
        if(row.parts||row.utility)continue;
        const ratio=row.terms.reduce((n,[k,v])=>n+(k==='allatk'?v/100:0),0);
        if(ratio){
          row.terms.push(['fix',-s.flashPaid*ratio]);
          row.exitsFlash=true;
          row.name+=' · '+translate('退出七相一闪',lang);
        }
      }
      const slash=result.find(r=>r._cn==='斩击伤害');
      const finalHit=result.find(r=>r._cn==='斩击最终段伤害');
      if(slash&&finalHit){
        const sever=result.find(r=>r.sever);
        const main=s.c6?tName+' · '+translate('主爆发合计',lang):wholeName(tName,lang);
        insertAfter(r=>r===finalHit,makeTotal(main,'cryo','burst',[slash,finalHit]));
        if(sever)insertAfter(r=>r===sever,
          makeTotal(tName+' · '+translate('含C6协同合计',lang),'cryo','burst',[slash,finalHit,sever]));
      }
    }
    if(id===136&&slot===1){
      const overflow=result.find(r=>r._n===4);
      if(overflow)insertAfter(r=>r===overflow,
        makeTotal(translate('溢出2枚·两次合计',lang),el,'skill',[{row:overflow,mult:2}]));
    }
    if(id===119&&slot===1&&s.dew>0){
      const h1=result.find(r=>r._cn==='长按一段伤害');
      const h2=result.find(r=>r._cn==='长按二段伤害');
      if(h1&&h2)insertAfter(r=>r===h2,makeTotal(wholeName(translate('长按',lang),lang),'dendro','skill',[h1,h2]));
    }
    if(id===120&&slot===2){
      const init=result.find(r=>r._cn==='技能初始伤害');
      const mid=result.find(r=>r._cn==='中间段月感电伤害');
      const fin=result.find(r=>r._cn==='最终段月感电伤害');
      if(init&&mid&&fin)insertAfter(r=>r===fin,makeTotal(wholeName(tName,lang),'electro','burst',[init,{row:mid,mult:s.full?4:2},fin]));
      const sym1=result.find(r=>r._cn==='雷霆交响伤害');
      const sym2=result.find(r=>r._cn==='雷霆交响额外伤害');
      if(s.full&&sym1&&sym2)insertAfter(r=>r===sym2,makeTotal(wholeName(translate('雷霆交响',lang),lang),'electro','burst',[sym1,sym2]));
    }
    if(id===122&&slot===1){
      const self1=result.find(r=>r._cn==='幻戏自身一段伤害');
      const self2=result.find(r=>r._cn==='幻戏自身二段伤害');
      const sh1=result.find(r=>r._cn==='幻戏虚影一段');
      const sh2=result.find(r=>r._cn==='幻戏虚影二段');
      const sh3=result.find(r=>r._cn==='幻戏虚影三段');
      const c6Row=result.find(r=>r.name==='C6');
      const endRow=c6Row||sh3;
      if(self1&&self2&&sh1&&sh2&&sh3)
        insertAfter(r=>r===endRow,makeTotal(wholeName(translate('幻戏',lang),lang),'dendro','charged',[self1,self2,sh1,sh2,sh3,c6Row]));
    }
    if(id===122&&slot===2){
      const h1=result.find(r=>r._cn==='一段伤害');
      const h2=result.find(r=>r._cn==='二段伤害');
      if(h1&&h2)insertAfter(r=>r===h2,makeTotal(wholeName(tName,lang),'dendro','burst',[h1,h2]));
    }
    if(id===126&&slot===1){
      const s1=result.find(r=>r._cn==='灵驹飞踏第一段伤害');
      const s2=result.find(r=>r._cn==='灵驹飞踏第二段伤害');
      if(s1&&s2)insertAfter(r=>r===s2,makeTotal(wholeName(translate('灵驹飞踏',lang),lang),'geo','skill',[s1,s2]));
    }
    if(id===126&&slot===2){
      const h1=result.find(r=>r._cn==='技能第一段伤害');
      const h2=result.find(r=>r._cn==='技能第二段伤害');
      if(h1&&h2)insertAfter(r=>r===h2,makeTotal(wholeName(tName,lang),'geo','burst',[h1,h2]));
    }
    if(id===128&&slot===2){
      const h1=result.find(r=>r._cn==='技能第一段伤害');
      const h2=result.find(r=>r._cn==='技能第二段伤害');
      if(h1&&h2)insertAfter(r=>r===h2,makeTotal(wholeName(tName,lang),'anemo','burst',[h1,h2]));
    }
    if(id===133&&slot===1){
      const shot1=result.find(r=>r._cn==='棱晶弹伤害');
      const shot2=result.find(r=>r._cn&&r._cn.startsWith('棱晶弹')&&r.reaction);
      if(shot1&&!hasRadiance)
        insertAfter(r=>r===shot1,makeTotal(wholeName(translate('棱晶弹',lang),lang),'cryo','skill',[{row:shot1,mult:2}]));
      else if(shot1&&hasRadiance&&shot2)
        insertAfter(r=>r===shot2,makeTotal(wholeName(translate('棱晶弹',lang),lang),'cryo','skill',[shot1,shot2]));
    }
    if(id===133&&slot===2){
      const bomb=result.find(r=>r._cn==='轰炸伤害');
      const beam=result.find(r=>r._cn&&r._cn.includes('聚能光束'));
      if(bomb&&beam)insertAfter(r=>r===beam,makeTotal(wholeName(tName,lang),'cryo','burst',[bomb,beam]));
    }
    if(id===143&&slot===1){
      const lv3=result.find(r=>r._cn&&r._cn.includes('翔风剑三阶灵剑')&&!r._cn.includes('最终段'));
      const lv3F=result.find(r=>r._cn&&r._cn.includes('翔风剑三阶灵剑最终段'));
      if(lv3&&lv3F)insertAfter(r=>r===lv3F,makeTotal(wholeName(translate('翔风剑三阶灵剑',lang),lang),'anemo','skill',[lv3,lv3F]));
    }
    if(id===147&&slot===2){
      const burstParts=result.filter(r=>r._cn);
      const lastBurst=result.findLast?result.findLast(r=>r._cn):result[result.length-1];
      if(burstParts.length>=2&&lastBurst)
        insertAfter(r=>r===lastBurst,makeTotal(wholeName(tName,lang),'electro','burst',burstParts));
    }
    if(id===149&&slot===2){
      const d1c=result.find(r=>r._cn==='裁灭一段冰元素伤害');
      const d1s=result.find(r=>r._cn&&r._cn.startsWith('裁灭一段')&&r.reaction);
      const d2s=result.find(r=>r._cn&&r._cn.startsWith('裁灭二段')&&r.reaction);
      const d3s=result.find(r=>r._cn&&r._cn.startsWith('裁灭三段')&&r.reaction);
      if(d1c&&d1s)insertAfter(r=>r===d1s,makeTotal(wholeName(translate('裁灭一段',lang),lang),'cryo','skill',[d1c,d1s]));
      if(d1c&&d1s&&d2s&&d3s)insertAfter(r=>r===d3s,makeTotal(wholeName(translate('裁灭',lang),lang),'cryo','skill',[d1c,d1s,d2s,d3s]));
    }
    if(id===150&&slot===2){
      const slash=result.find(r=>r._cn==='斩击伤害');
      const fin=result.find(r=>r._cn==='斩击最终段伤害');
      if(slash&&fin)insertAfter(r=>r===fin,makeTotal(wholeName(tName,lang),'cryo','burst',[slash,fin]));
    }
    for(const r of result){delete r._cn;delete r._n;}
    return result;
  }

  function reaction(row,v,$,applySelected=true){
    const s=v.state,id=s.code,key=row.reaction;
    const group=lunarElement[key]?'lunar':'stellar';
    const mult={lunarCharged:3,lunarBloom:1,crystallize:1.6,
      starSuper:s.polarActive&&s.polar?1.4+.05*s.polar:1,starSwirl:s.enhancedSwirl||id===149&&s.a4?1.1:1}[key];
    const resistance=$[{electro:'FR',cryo:'FQ',anemo:'ai4',geo:'ai5',dendro:'vv'}[row.el]];
    const em=$.ap;
    let uplift=0, extra=0, elevation=0;
    if(group==='lunar'){
      if(id===125)uplift=Math.min(.07,$.as*.000002);
      if(key==='lunarBloom'&&(id===119||id===122))uplift=Math.min(.14,em*.000175);
      if(key==='crystallize'&&(id===126||id===130))uplift=Math.min(.14,$.cu*.00007);
      if(key==='lunarCharged'&&(id===116||id===120))uplift=Math.min(.14,$.bo*.00007);
    }else{
      if(id===-2)uplift=Math.min(.07,$.bo*.000035);
      if(id===136&&key==='starSuper')uplift=Math.min(.14,em*.00028);
      if([133,149,150].includes(id)||id===143&&key==='starSwirl'||id===147&&key==='starSuper')
        uplift=Math.min(.14,$.bo*.00007);
    }
    uplift+=((v[group+'Base']||0)+(v[key+'Base']||0))/100;
    extra=(v[key+'Flat']||0)+(row.extra?base(row.extra,$):0);
    if(key==='crystallize'&&!row.indirect)extra+=v.directCrystallizeFlat||0;
    if(key==='crystallize'&&id===130&&s.catalog)
      extra+=GIParty.catalogBonus($.cu,s.c6?6:0,s.catalog,row.hammer);
    if(key==='starSwirl'&&row.indirect&&row.el==='anemo')extra+=v.anemoReactionSwirlFlat||0;
    if(key==='starSuper'&&row.el==='electro')extra+=v.starSuperElectroFlat||0;
    if(key==='lunarBloom'&&id===119){
      if(row.requiresHymn&&!s.hymn)return [0,0,0];
      if(row.receivesHymn||s.hymn)extra+=s.hymnLunar*em;
    }
    const odetteA4=group==='stellar'&&id===150&&s.a4&&!row.indirect?1+Math.min(.30,Math.max(0,$.bo-1000)*.00015):1;
    elevation+=((v[group+'Elevation']||0)+(v[key+'Elevation']||0))/100;
    const bonus=1+6*em/(em+2000)+((v[group]||0)+(v[key]||0)+(row.bonus||0))/100;
    const baseMult=row.indirect?row.indirect*(key==='starSwirl'?mult:1):mult;
    let raw=(base(row.terms,$)*baseMult*(1+uplift)*bonus*(row.factor||1)*odetteA4+extra)*(1+elevation)*resistance;
    if(applySelected&&row.indirect&&key==='starSwirl'&&row.el==='cryo'&&s.amplify===2)
      raw*=amplify(row.el,v,$);
    const crit=stat=>((v[group+stat]||0)+(v[key+stat]||0)+(v[row.el+stat]||0))/100;
    const cr=Math.min(1,Math.max(0,($.bK+(row.cr||0)+
      (group==='stellar'&&row.el==='cryo'?v.stellarCryoCR||0:0))/100+crit('CR')));
    const cd=($.bs+(row.cd||0)+(key==='starSuper'&&row.el==='electro'?v.starSuperElectroCD||0:0))/100+crit('CD');
    return [raw,raw*(1+cr*cd),raw*(1+cd)];
  }
  // Reaction-triggered damage uses the level curve instead of talent
  // coefficients. These are individual contributions before party weighting.
  function contributions(v,levelBase){
    const rows=[],el=v.state.element;
    function push(name,reaction,element,multiplier){
      rows.push({name,el:element,reaction,terms:[['fix',levelBase]],indirect:multiplier});
    }
    if(['hydro','electro','diy'].includes(el))push('月感电','lunarCharged','electro',3);
    if(['hydro','geo','diy'].includes(el))push('月结晶','crystallize','geo',1.6);
    if(['cryo','anemo','diy'].includes(el)){
      push('星扩散','starSwirl','anemo',.75);
      push('星辉风旋·一级','starSwirl','cryo',2);
      push('星辉风旋·二级','starSwirl','cryo',3);
    }
    return rows;
  }
  function amplify(el,v,$){
    const selected=v.state.amplify;
    const mult=selected===1?(el==='pyro'?1.5:el==='hydro'?2:0):
      selected===2?(el==='pyro'?2:el==='cryo'?1.5:0):0;
    // Legacy single-field callers supply one shared percentage. A full panel has both.
    const pct=selected===1?$.a7:$.bG;
    return mult?mult*(pct??$.a7??$.bG??100)/100:1;
  }
  // A suffix denotes the part of the formula being modified. An additive
  // damage term is a flat amount, while e.g. a CRIT modifier is a percentage.
  const stats={
    atk:['攻击力','ATK','攻撃力'], hp:['生命值','HP','HP'], def:['防御力','DEF','防御力'],
    em:['元素精通','EM','元素熟知'], er:['充能效率','ER','元素チャージ効率'],
    cr:['暴击率','CR','会心率'], cd:['暴击伤害','CD','会心ダメージ'],
    heal:['治疗','Heal','与える治療効果'], stellarCryo:['冰星烁','Cryo Stellar','氷星反応'], damage:['增伤','DMG','与えるダメージ'],
    elemental:['元素伤害','Elemental DMG','元素ダメージ'], normal:['普攻','NA','通常攻撃'],
    charged:['重击','CA','重撃'], plunge:['下落','Plunge','落下攻撃'],
    skillLevel:['战技等级','Skill Lv.','スキルLv.'], skill:['战技','Skill','スキル'], burst:['爆发','Burst','爆発'],
    ignoreDef:['无视防御','DEF ignore','防御力無視'], baseAtk:['基础攻击力','Base ATK','基礎攻撃力'], flatAtk:['攻击力','ATK','攻撃力'],
    flatDef:['防御力','DEF','防御力'], defShred:['减防','DEF reduction','防御力ダウン'],
    hit:['命中','Hit','命中'], basic:['普攻/重击/下落','NA/CA/Plunge','通常・重撃・落下'],
    unison:['奥迹造影·合一','Unison','投影・合一'],
    normalFlatAtk:['普攻附加攻击力倍率','NA scaling on ATK','通常攻撃の攻撃力倍率'],
    pyro:['火伤','Pyro','炎'], cryo:['冰伤','Cryo','氷'], electro:['雷伤','Electro','雷'],
    hydro:['水伤','Hydro','水'], geo:['岩伤','Geo','岩'], anemo:['风伤','Anemo','風'],
    dendro:['草伤','Dendro','草'], physical:['物理','Physical','物理'], vapeMelt:['蒸发/融化','Vaporize/Melt','蒸発・溶解'],
    superconduct:['超导','Superconduct','超電導'], swirl:['扩散','Swirl','拡散'],
    electroCharged:['感电','Electro-Charged','感電'], bloom:['绽放','Bloom','開花'],
    hyperBloom:['超绽放','Hyperbloom','超開花'], burgeon:['烈绽放','Burgeon','烈開花'],
    lunar:['月曜','Lunar','月反応'], lunarCharged:['月感电','Lunar-Charged','月感電'],
    lunarBloom:['月绽放','Lunar-Bloom','月開花'], crystallize:['月结晶','Lunar-Crystallize','月結晶'],
    directCrystallize:['直伤月结晶','Direct Lunar-Crystallize','月結晶の直接ダメージ'],
    stellar:['星烁','Stellar','星の反応'], starSuper:['星超导','Stellarconduct','星超電導'],
    starSuperElectro:['雷星超导','Electro Stellarconduct','雷の星超電導'],
    anemoReactionSwirl:['反应星扩散·风','Stellar Swirl reaction (Anemo)','星拡散反応・風'],
    starSwirl:['星扩散','Stellar Swirl','星拡散'], projection:['奥迹造影','Arcane projection','奥義の投影']
  };
  const suffixes={
    CR:['暴击率',' CR','会心率'], CD:['暴伤',' CD','会心ダメージ'], Shred:['抗性',' RES','耐性'],
    Flat:['附加值',' flat bonus','加算'], Base:['基础提升',' base bonus','基礎アップ'],
    Elevation:['擢升',' elevation','引き上げ']
  };
  function summary(gains,lang){
    const i=lang==='CN'?0:lang==='JP'?2:1,arr=[];
    for(const [k,n] of Object.entries(gains)){
      if(!n)continue;
      if(k==='defShred'){
        const lbl=['防御力','DEF','防御力'][i];
        arr.push(lbl+' '+round(-n)+'%');
        continue;
      }
      const suffix=k.match(/(CR|CD|Shred|Flat|Base|Elevation)$/)?.[1]||'';
      const key=k.slice(0,k.length-suffix.length);
      if(!stats[key])continue;
      let name=stats[key][i];
      if(suffix==='Shred'){
        if(i===0)name=name.replace(/伤$/,'')+'抗性';
        else if(i===2)name+=key==='physical'?'耐性':'元素耐性';
        else name+=' RES';
        const val=-n;
        arr.push(name+(val>0?' +':' ')+round(val)+'%');
        continue;
      }
      if(suffix)name+=suffixes[suffix][i];
      const pct=suffix!=='Flat'&&!['em','flatAtk','baseAtk','flatDef','skillLevel'].includes(k);
      arr.push(name+(n>0?' +':' ')+round(n)+(pct?'%':''));
    }
    return arr.join(' · ');
  }
  const translate=(s,lang)=>lang==='CN'?s:(GIText[s]?.[lang==='JP'?1:0]||s);
  return {polestar,stellarSwirl,hideNA,configure,talentSlot,attacks,formula,base,reaction,contributions,amplify,translate,summary};
})();
