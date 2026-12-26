// Executed by browser.py with temporary test hooks in the HTTP response.
// Use the actual Flutter calculator, including its native character lookups,
// level tables, damage function, and buff reset between selections.
() => {
  const {A,B,$,t,m}=window.testApp;
  const check=(cond,detail)=>{if(!cond)throw Error(m.y+' / '+m.ay+' / '+m.z+' / '+detail)};
  const near=(actual,expected,detail)=>check(Math.abs(actual-expected)<1e-5,detail+' '+actual+' vs '+expected);
  const base=()=>[$.bo,$.as,$.cu,$.bs,$.bK,$.cd,$.ap,$.eh,$.FR,$.FQ,$.vv,$.zW,$.ai4,$.ai5,$.Tb];
  const recalc=()=>{
    A.FH();
    check(base().every(Number.isFinite)&&$.bk>0&&$.b9F>0&&$.blB>0,'non-finite stats '+base());
    return window.testApp.v;
  };
  const set=(a,b=a)=>{m.cx=a;m.cy=b;A.SS('A',a);A.SS('B',b)};
  const pick=id=>{$.l=m.y=id;m.ay=A.aD(id).w;A.b4Q()};
  function native(row,mode){
    const params=A.a(row.terms.map(([key,n])=>{const f=new A.f();f.j(n,key);return f}),t.h);
    return A.cD(params,row.bonus?[row.bonus]:[],row.el,row.type,mode,row.cd||0,row.cr||0,'',row.ignore||0,false);
  }
  set('15037','15038');
  check(B.wT.length===47,'artifact menu count '+B.wT.length);
  check(B.wT[0].b==='blizzard'&&B.wT[32].b==='reverie','native artifact order endpoints');
  check(B.wT.slice(33).map(x=>x.b).join(',')==='15037,15038,15039,15040,15041,15042,15043,15044,15045,15046,15047,15048,15049,15050','added artifact order');
  m.z=m.ch=90;m.Q=m.as=m.at=10;m.ax=0;m.CW=1;
  pick('10000037');recalc();
  const initial=base();
  const {choices,characters,weapons}=window.testTables;
  let rows=0,levels=0;
  for(const id in GIValues.energy){
    pick(id);
    check(m.ay===GIUpdate.defaultWeapon(id),'default weapon');
    const ch=characters[id];
    for(const lv of GIUpdate.levels){
      m.ch=Math.min(90,lv);m.z=lv;
      m.ax=lv===90?6:0;
      m.Q=m.as=m.at=lv===90?15:1;
      const v=recalc(),row=ch.leveldata.find(r=>r.level===String(lv));
      near($.bk,Math.trunc(row.base_hp),'base hp');
      near($.b9F,Math.trunc(row.base_attack),'base atk');
      near($.cK,Math.trunc(row.base_defense),'base def');
      if(weapons[m.ay])near($.blB,Math.trunc(weapons[m.ay].leveldata.find(r=>r.level===String(m.ch)).base_attack),'weapon atk');
      near($.ahO,100*(row.charge_efficiency||1),'innate ER');
      near($.b43,100*(row.attack_percent||0),'innate ATK');
      for(let slot=0;slot<3;slot++){
        for(const hit of GICombat.attacks(ch,slot,v,'CN')){
          let numbers;
          if(hit.parts){
            numbers=[0,0,0];
            for(const p of hit.parts){
              const r=p.row, reps=r.count||1, m=p.mult||1;
              const vals=r.reaction?GICombat.reaction(r,v,$).map(n=>n*reps):
                ['nc','exp','c'].map(mode=>native(r,mode)*reps);
              for(let i=0;i<3;i++)numbers[i]+=vals[i]*m;
            }
          }else{
            numbers=hit.utility?[GICombat.base(hit.terms,$)]:
              hit.reaction?GICombat.reaction(hit,v,$):['nc','exp','c'].map(mode=>native(hit,mode));
          }
          check(numbers.every(Number.isFinite),hit.name+' '+numbers);
          rows++;
        }
      }
      levels++;
    }
    // Resolve controls that appear after another control is activated.
    for(let pass=0;pass<3;pass++){
      for(const g of window.testTables.groups)if(!g.source.startsWith('party')){
        for(const o of g.options)o.change(o.max);
      }
      recalc();
    }
    for(const k in choices)delete choices[k];
  }
  m.z=90;m.ax=0;m.Q=m.as=m.at=10;
  for(const id in GIValues.weapons){
    m.ay=id;A.b4Q();
    for(let rank=1;rank<=5;rank++){
      m.CW=rank;
      for(const lv of [1,5,45,85,90]){
        m.ch=lv;recalc();
        const r=weapons[id].leveldata.find(r=>r.level===String(lv));
        near($.blB,Math.trunc(r.base_attack),'weapon base');
        near($.aj3,100*(r.critical||0),'weapon CR');
        near($.TI,100*(r.critical_hurt||0),'weapon CD');
        near($.aj6,100*(r.charge_efficiency||0),'weapon ER');
        near($.b4P,100*(r.attack_percent||0),'weapon ATK');
        near($.baZ,100*(r.hp_percent||0),'weapon HP');
        near($.blC,100*(r.defense_percent||0),'weapon DEF');
        near($.aj5,Math.trunc(r.element_mastery||0),'weapon EM');
      }
    }
  }
  m.CW=1;
  pick('10000106');
  for(const id in GIValues.sets){
    set(id);recalc();
    for(const g of window.testTables.groups)if(g.source===id)for(const o of g.options)o.change(o.max);
    recalc();
    delete choices[id];
  }
  set('15037','15038');
  for(const id in B.bj.b){
    if(id!=='diy'&&!(id in GIValues.energy)){
      pick(id);m.z=90;recalc();
      const baseAtk=$.b9F;
      m.z=95;recalc();check($.b9F>baseAtk,'unchanged atk at 95');
      m.z=100;recalc();check($.b9F>baseAtk,'unchanged atk at 100');
    }
  }
  m.z=90;pick('10000037');recalc();
  base().forEach((x,i)=>near(x,initial[i],'state leaked '+i));
  // An ally's RES reduction is applied once each time, even after re-layout.
  pick('10000106');set('15038');recalc();
  const res=$.zW;
  choices['party:10000107']={'天赋':1};
  recalc();recalc();
  near($.zW,1.05,'Citlali A1');
  check(!window.testTables.groups.some(g=>g.source==='party:10000106'),'self buff');
  choices['party:10000107']={'天赋':1,'2命':1};
  recalc();near($.zW,1.15,'Citlali C2');
  for(const k in choices)delete choices[k];
  recalc();near($.zW,res,'reset');
  // Validate the displayed Mavuika burst independently of the new parser.
  choices[12514]={'焚光':1,'夜魂加持':1};
  choices[15038]={'夜魂加持·前台':1,'消耗夜魂值':1};
  const v=recalc();
  near($.bo,2458.02,'ATK');near($.bK,87.1256,'CR');near($.bs,123.4,'CD');near($.cd,15,'DMG');
  const q=GICombat.attacks(characters[m.y],2,v,'CN')[0];
  const damage=2458.02*(8.0064+.0288*200)*1.15*190/370*.9;
  near(native(q,'nc'),damage,'non-crit');
  near(native(q,'exp'),damage*(1+1.234*.871256),'average');
  near(native(q,'c'),damage*2.234,'crit');
  const build=JSON.parse(B.a9.fn(A.b96(),null));
  check(build.level===90&&build.weapon==='12514'&&build.extraOptions,'save');
  GIUpdate.restore(null);recalc();near($.bo,1920,'empty build');
  GIUpdate.restore(build.extraOptions);recalc();near($.bo,2458.02,'load');
  // Verify 90% DEF shred cap and row.factor scaling terms before GIUpdate.flat.
  const savedEi=$.ei;$.ei=120;
  const f1=new A.f();f1.j(100,'allatk');
  const f2=new A.f();f2.j(200,'allatk');
  const capped=A.cD(A.a([f1],t.h),[],'pyro','normal','nc',0,0,'',0,!1);
  $.ei=90;
  near(capped,A.cD(A.a([f1],t.h),[],'pyro','normal','nc',0,0,'',0,!1),'def shred capped at 90');
  $.ei=savedEi;
  // Reset buffs (A.aTH) clears extra options via GIUpdate.restore(null).
  new A.aTH({d:m,U:()=>{}}).$0();recalc();near($.bo,1920,'reset buffs cleared extraOptions');
  GIUpdate.restore(null);
  pick('10000037');set('blizzard');m.q();
  return {levels,rows,damage};
}
