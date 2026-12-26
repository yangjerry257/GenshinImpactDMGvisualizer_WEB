// Buff values use the same units as the Flutter calculator (20 = 20%).
// Refinement coefficients come from the highlighted values of the actual rank.
const GIEquipment = (() => {
  function weapon(id, rank, state, choose, add) {
    const table = GIValues.weapons[id];
    if (!table) return;
    const [a,b,c,d,e] = table[rank-1] || table[0];
    const on = label => choose(label,1);
    const full = () => on('月兆·满辉');
    const secret = () => on('魔导·秘仪') ? 1.75 : 1;
    const hit = () => on('命中');
    const cast = () => on('施放战技');
    const reaction = () => on('触发反应');
    const stacks = max => choose('层数', max);
    let n, m, k;
    switch (+id) {
      case 11430: add('normalFlatAtk', a*on('冲刺后')); break;
      case 11431: case 13431: add('def',a*cast()); break;
      case 11432:
        n=on('护盾庇护'); add('normal charged',n*a); add('normalCR chargedCR',n*b); break;
      case 11433: case 12433: case 15433:
        add(+id===11433?'hp':'em',reaction()*(a+b*full())); break;
      case 11434: add('burst',a+(state.energy<=40?c:state.energy<=60?b:0)); break;
      case 11435: add('atk',[0,a,b][choose('移动 0 / 最低 / 最高',2)]); break;
      case 11436: add('atk',reaction()*a); add('stellar',on('触发星烁')*b); break;
      case 11437:
        n=stacks(3); m=on('辉映·星烁'); add('atk',n*(m?c:a));
        add(m?'stellar':'em',n*(m?d:b)); break;
      case 11438: add('em',stacks(2)*a); break;
      case 11516:
        n=stacks(2); add('def',n*a); add('elemental',n*b);
        if(n===2){ add('defToElement',c); add('defToElementCap',d); } break;
      case 11517: n=cast(); m=on('能量为零'); add('atk',n*(a+b*m)); add('cd',n*m*c); break;
      case 11518: add('burstCD',a); add('atk',b*on('爆发命中')*secret()); break;
      case 11519: add('def',a); add('crystallize',b*cast()); break;
      case 11520: n=stacks(3); add('atk',n*a); if(n===3)add('stellarCD',b); break;
      case 11521: if(state.id.includes('-')){add('atk',a*hit());if(b)add('cd',b*choose('共鸣元素数',7))} break;
      case 11522: n=choose('忠忱 / 叛弃 / 丰获',3); add('cd',a*(n===1)); add('starSwirl',b*(n===2)); break;
      case 12430: add('plungeCR',a); add('normal charged plunge',b*on('下落命中')); break;
      case 12431: add('skill',a*on('火元素反应')); break;
      case 12432: add('em',b*reaction()); break;
      case 12435:
        for(const label of ['谐律乐章','复调']){
          n=choose(label+' 攻击 / 精通 / 星烁',3);
          if(n)add(['','atk','em','stellar'][n],[0,a,b,c][n]);
        } break;
      case 12436: add('em',a*reaction()); add('atk',b*on('触发星烁')); break;
      case 12438: n=on('焕生星火'); add('atk',a*n); add('procAtk',n*b); break;
      case 12513: add('skill burst',stacks(6)*a); break;
      case 12514:
        n=on('焚光')*(1+.75*on('夜魂加持')); add('cd',a*n); add('atk',b*n); break;
      case 12515: n=stacks(4); add('damage',n*a); add('cd',n*b*on('魔导·秘仪')); break;
      case 12516: add('atk',a); add('starSuper starSwirl',b*stacks(3)); break;
      case 12517: n=choose('侍者的律准 / 强化',2); add('atk',a+c*(n===2)); add('starSuper',b*(n>0)+d*(n===2)); break;
      case 13430: add('skill',a+b*on('队友施放战技')); break;
      case 13432: add('atk',a*cast()); break;
      case 13433: case 14433: add(+id===13433?'electroCharged':'bloom',a);
        add(+id===13433?'lunarCharged':'lunarBloom',b+c*full()); break;
      case 13434: n=stacks(3); add('atk',a*n); add('er',b*n); break;
      case 13435: add('atk',a*on('冰或水元素反应')); break;
      case 13436: add('atk',b*on('触发星烁')); break;
      case 13513: add('atk',a); add('damage',b*stacks(2)); break;
      case 13514: add('atk',a+b*on('后台')+c*on('治疗后')); break;
      case 13515: add('atk',a*on('战技或爆发')); add('lunarCharged',b*on('流电圣敕')); break;
      case 13516: add('lunarCharged',a*on('施放爆发')); add('cd',b*on('触发月感电')); break;
      case 13517: k=secret(); add('normal charged',a*on('无赦')*k); add('skill burst',b*on('无愈')*k); break;
      case 14427: case 15432: add('procHP',a); break;
      case 14430: add('hp',cast()*(a+Math.min(c,b*choose('水元素人数',2)))); break;
      case 14431: add('hpToNormal',a*cast()); add('hpToNormalCap',b); break;
      case 14432: add('em',a*cast()); break;
      case 14434: add('em',a*on('重击命中')+b*on('战技命中')); break;
      case 14435: n=cast(); add('atk',a*n); add('em',b*n); break;
      case 14436: add('em',a*reaction()); add('stellar',b*on('触发星烁')); break;
      case 14437:
        n=choose('冰元素人数',4); m=Math.min(4-n,choose('雷元素人数',4));
        if(on('辉映·星烁')) {add('em',c*(n+m));add('stellar',d*(n+m));}
        else {add('em',a*n);add('atk',b*m);} break;
      case 14516: add('hp',a); add('normal',b*stacks(4)); break;
      case 14517: add('em',a); add('damage',b*on('照夜之镜·前台')); break;
      case 14518: add('em',a*on('扩散')+b*on('战技命中')+c*on('爆发命中')); break;
      case 14519: add('atk',a); add('plungeCD',b*on('初霞之彩')+c*on('苍暮之辉')); break;
      case 14520:
        n=on('终北圣言'); m=on('朔月诗篇'); add('em',a*n+b*m);
        add('bloom',n*m*c); add('hyperBloom burgeon',n*m*d); add('lunarBloom',n*m*e); break;
      case 14521:
        n=cast(); m=on('真识之月'); add('cr',a); add('em',n*b*(1+.5*m));add('cd',m*c*(1+.5*n)); break;
      case 14522: n=on('丰饶海的神酒'); add('hp',a+n*c); add('lunarCD',n*d); break;
      case 14523:
        add('atk',a); n=choose('先导之光 1 前台 / 2 魔导后台',2);
        k=[0,1,.5][n]; add('atkToDamage',b*k); add('atkToDamageCap',c*k); break;
      case 14524:
        add('heal',a); n=stacks(3)*(1+.75*on('冻结或星扩散'));
        add('hp',b*n); add('hpToAtk',c*n); add('hpToAtkCap',d*n); break;
      case 14525: add('cd',a); n=cast(); m=stacks(3); add('em',n*(b+m*c)); add('starSuperCD',n*m*d*on('辉映·星超导')); break;
      case 15426: add('em',a*choose('能量减少',2)); break;
      case 15430: add('charged',a*stacks(6)); break;
      case 15431: n=choose('纳塔或异元素人数',4); add('atk',n*a); add('em',b*(n>=3)); break;
      case 15434: add('atk',a*on('后台命中')); break;
      case 15435: n=choose('同元素队友',3); add('em',n*a); add('atk',(3-n)*b); break;
      case 15436: add('em',a*cast()); break;
      case 15437: add('er',a); add('stellar',b*on('蛇信的死毒')); break;
      case 15513: n=choose('疗护',3); add('hp',[0,a,b,c][n]); add('burstCR',d*(n===3)); break;
      case 15514: n=choose('异元素队友',2); add('atk',a*on('扩散')); add('charged',[0,b,c][n]); add('burst',[0,d,e][n]); break;
      case 15515: for(const [type,label] of [['normal','普攻'],['skill','战技'],['burst','爆发']])
        add(type,Math.min(a,choose('渐起的晓风·'+label,6)*b)); break;
      case 15516: add('def',a); n=on('霜妖精的报恩'); add('geo',n*b); add('crystallize',n*c); break;
      case 15517: n=on('白冕的遗礼'); add('atk',n*a); add('stellarCD',n*b); break;
    }
  }

  // The legacy "other" switch and equipped teammates may denote the same
  // Gleaming Moon. Track its kind separately from the Silken EM grant.
  function moonlight(state,id,add,em=0){
    if(!state.moonlights?.[id]){
      state.moonlights={...state.moonlights,[id]:true};
      add('lunar',10);
    }
    if(em&&!state.silkenEM){
      state.silkenEM=em;
      add('em',em);
    }
  }

  function artifact(id, four, choose, add, state={}) {
    const on=label=>choose(label,1);
    const two={15039:'plunge',15040:'cryo',15041:'em',15042:'er',15043:'em',
      15044:'atk',15045:'er',15046:'atk',15047:'atk',15048:'atk',15049:'atk',15050:'er'}[id];
    if(two)add(two,{plunge:25,cryo:15,em:80,er:20,atk:18}[two]);
    if(+id===15038)add('damage',15*on('夜魂加持·前台'));
    if(!four)return;
    let n,m;
    switch(+id){
      case 15037: {
        const b1=on('触发对应元素反应');
        const b2=on('夜魂加持状态')&&b1?1:0;
        const value=12*b1+28*b2;
        const el=state.element;
        if(value&&el&&el!=='physical'&&el!=='diy')add(el,value);
        const second=['','pyro','hydro','electro','cryo','geo','anemo','dendro'][choose('相关元素',7)];
        if(value&&second&&second!==el)add(second,value);
        break;
      }
      case 15045: {
        // Only the wearer's and the other participating element benefit.
        const value=20*choose('天光之引 / 凡世颂歌',2);
        const el=state.element;
        if(el&&el!=='physical'&&el!=='diy')add(el,value);
        if(value===40){
          const second=['','pyro','hydro','electro','cryo','geo','anemo','dendro'][
            choose('相关元素 1火 2水 3雷 4冰 5岩 6风 7草',7)];
          if(second&&second!==el)add(second,value);
        }
        break;
      }
      case 15038: add('cr',40*on('消耗夜魂值'));break;
      case 15039: add('plunge',15*choose('永照的流辉',5));break;
      case 15040: add('normal',60*on('零能量·普攻有效'));add('burst',60*on('零能量·爆发有效'));break;
      case 15041: case 15042:
        n=choose('月辉明光·初辉 / 满辉',2);
        if(+id===15041)add('cr',n*15);
        if(n)moonlight(state,+id,add,+id===15042?n*60:0);
        if(on('另一种月辉明光'))moonlight(state,+id===15041?15042:15041,add);
        break;
      case 15043: add('lunar',[0,20,60][choose('后台 / 后台满辉',2)]);break;
      case 15044: n=on('命中'); add('atk',25*n); add('cr',20*n*on('完成魔女的课业')); break;
      case 15046: add('superconduct',80);add('starSuper',40);add('cr',16*on('超导影响'));break;
      case 15047: n=on('触发星扩散');add('cr',16*n);add('starSwirl',40*n);break;
      case 15048: n=on('触发星烁');add('atk',12*n);add('stellar',50*n);break;
      case 15049: n=on('持有星火');add('cryoCR stellarCryoCR',20*n);break;
      case 15050: add('skill burst',25);break;
    }
  }
  return {weapon,artifact,moonlight};
})();
