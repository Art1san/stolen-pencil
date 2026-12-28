/* The fights to record. Each starts at a wave with some cards and powers, and leans the bot towards something.
   do: how likely the bot is to try a thing, or which shapes and inks it picks from. */
const save=(o={})=>({'stolen-pencil-progress':{pts:500,hp:5,ink:5,stam:5,n:{split:25,mirror:30,boom:5,gift:25,finish:10,double:40,coil:15,pin:20,light:20,master:1,tool:1},buy:['free','recycle','frame','jump','again','living','carbon'],top:3,pow:['perfect','spare','eraser','hands','bookmark','undo'],...o}});
const diff=d=>({'stolen-pencil-settings':{vol:100,shake:true,lefty:false,diff:d}}),all=l=>Object.fromEntries('split pierce mirror boom bulk form jump gift finish living again tool wind legs heavy lines knuck double coil pin light master free recycle frame carbon'.split(' ').map(k=>[k,l]).concat([['bottle',2],['paper',4],['blot',2],['breath',2]]));
const strong={paper:9,again:3,blot:3,breath:3,bottle:3};
export const FIGHTS={
  /* a first run on a fresh save, through the hints, the cards and being beaten */
  'fresh-start':{seed:1,frames:6000,after:'again'},
  'wave-2':{seed:2,frames:3600,store:diff(0),start:{wave:2,up:{paper:3}},after:'start',do:{focus:.1}},
  'wave-3':{seed:3,frames:4200,store:diff(1),start:{wave:3,up:{...strong,knuck:3,finish:2}},after:'start',do:{draw:.01}},
  'wave-5-boss':{seed:4,frames:4800,store:save(),start:{wave:5,up:strong},after:'start'},
  'wave-7-hard':{seed:5,frames:4200,store:{...save({pow:['undo','spare']}),...diff(3)},start:{wave:7,up:{}},after:'start'},
  'wave-7-very-hard':{seed:37,frames:4200,store:{...save({pow:['undo','spare']}),...diff(4)},start:{wave:7,up:{paper:3}},after:'start'},
  'wave-8-cards':{seed:6,frames:4800,store:save(),start:{wave:8,up:all(1)},after:'start'},
  'wave-9-cards':{seed:7,frames:4200,store:{...save(),...diff(0)},start:{wave:9,up:all(3)},after:'start',do:{guard:.25}},
  'wave-10-boss':{seed:8,frames:4800,store:save(),start:{wave:10,up:{...strong,heavy:3}},after:'start',do:{pours:['water','ice'],pour:.08}},
  'wave-13':{seed:9,frames:4200,store:save(),start:{wave:13,up:{...strong,...all(2)}},after:'start'},
  'wave-17':{seed:10,frames:4200,store:{...save(),...diff(2)},start:{wave:17,up:strong},after:'start'},
  'wave-18':{seed:11,frames:4200,store:save(),start:{wave:18,up:{...strong,...all(3)}},after:'start'},
  'wave-20-boss':{seed:12,frames:4800,store:save(),start:{wave:20,up:{...strong,...all(2)}},after:'start'},
  'wave-26':{seed:13,frames:4200,store:save(),start:{wave:26,up:{...strong,...all(3)}},after:'start'},
  'wave-30-boss':{seed:14,frames:6000,store:save({pow:['hands']}),start:{wave:30,up:{...strong,...all(3),paper:30}},after:'start'},
  'prestige-2':{seed:15,frames:4200,store:save(),start:{wave:5,prestige:2,up:{...strong,...all(3)}},after:'start'},
  /* the drawings, the inks poured loose, and every form with its special move */
  'drawings':{seed:16,frames:4800,store:save(),start:{wave:4,up:{...strong,bottle:9}},after:'start',do:{draw:.5,grab:.16,drop:.03,pour:0,morph:0,slot:.05}},
  'bows':{seed:17,frames:3600,store:save(),start:{wave:6,up:{...strong,double:2,bottle:9}},after:'start',do:{shapes:['bow'],inks:['solid','boom','bounce'],grab:.01,draw:.6,morph:0}},
  'blades-return':{seed:18,frames:3600,store:save(),start:{wave:6,up:{...strong,pierce:3,split:3,bottle:9,mirror:3}},after:'start',do:{shapes:['blade','boomerang','shield'],grab:.3,draw:.5,morph:0}},
  'loose-inks':{seed:19,frames:4800,store:save(),start:{wave:8,up:{...strong,bulk:3,bottle:9}},after:'start',do:{pour:.4,draw:.03,morph:.004}},
  'form-objects':{seed:20,frames:4200,store:save(),start:{wave:6,up:{...strong,form:3,bottle:9}},after:'start',do:{forms:['solid','boom','bounce'],morph:.3,grab:.2,draw:0,pour:0}},
  'form-sand-water':{seed:21,frames:4200,store:save(),start:{wave:6,up:{...strong,form:3,bottle:9}},after:'start',do:{forms:['sand','water'],morph:.3,grab:.2,draw:0,down:.2}},
  'form-fire-lava':{seed:22,frames:4200,store:save(),start:{wave:6,up:{...strong,form:3,bottle:9}},after:'start',do:{forms:['fire','lava'],morph:.3,grab:.2,draw:0}},
  'form-oil-powder':{seed:23,frames:4200,store:save(),start:{wave:6,up:{...strong,form:3,bottle:9}},after:'start',do:{forms:['oil','powder'],morph:.3,grab:.2,draw:0,pours:['fire','oil'],pour:.03}},
  'form-acid-ice':{seed:24,frames:4200,store:save(),start:{wave:7,up:{...strong,form:3,bottle:9}},after:'start',do:{forms:['acid','ice'],morph:.3,grab:.2,draw:0}},
  'machines':{seed:25,frames:3600,store:save(),start:{wave:8,up:{...strong,tool:3,living:3,bottle:9}},after:'start',do:{shapes:['fan','gun','blade'],draw:.3,morph:0}},
  'panels':{seed:26,frames:3600,store:save(),start:{wave:6,up:{...strong,jump:3}},after:'start',do:{stomp:1,jump:.5,wheel:.2,draw:.02}},
  'test-mode':{seed:27,frames:4800,store:save(),test:1},
  'test-mode-bosses':{seed:28,frames:3600,store:save(),test:1,do:{free:0,clear:.0005,add:.2,fight:0}},
  /* special moves with ink to spare, which the fights above run short of */
  'tricks-magnet':{seed:31,frames:3600,fill:1,store:save(),start:{wave:13,up:{...strong,form:3,mirror:3}},after:'start',do:{forms:['solid'],morph:.6,grab:.4,draw:.05,pour:0,drop:0,guard:.3}},
  'tricks-ice-acid':{seed:32,frames:3600,fill:1,store:save(),start:{wave:7,up:{...strong,form:3}},after:'start',do:{forms:['ice','acid'],morph:.6,grab:.4,draw:0,pour:0,drop:0}},
  'tricks-ice-gunmen':{seed:33,frames:3600,fill:1,store:save(),start:{wave:17,up:strong},after:'start',do:{forms:['ice','sand','boom'],morph:.6,grab:.5,draw:0,pour:0,drop:0}},
  'late-panels':{seed:34,frames:4200,fill:1,store:save(),start:{wave:23,up:{...strong,jump:3,mirror:3}},after:'start',do:{stomp:1,jump:.6,wheel:.2,draw:.02,morph:0}},
  /* beating the last boss brings a prestige and a power */
  'wave-30-won':{seed:35,frames:4200,store:save({pow:['hands']}),start:{wave:30,up:{...strong,...all(2),paper:30}},after:'start',poke:Object.fromEntries(Array.from({length:20},(_,i)=>[600+i*20,'stolenPencil.E.forEach(e=>{if(e.boss)e.hp=min1(e.hp);function min1(h){return Math.min(h,1)}})']))},
  'phone-tricks':{seed:36,frames:3600,fill:1,store:save(),phone:{w:390,h:844},start:{wave:6,up:{...strong,form:3}},after:'start',do:{forms:['fire','sand','water','solid','oil','powder'],morph:.6,grab:.4,alt:.3,draw:0,pour:0}},
  'phone-upright':{seed:29,frames:4200,store:save(),phone:{w:390,h:844},start:{wave:4,up:strong},after:'start',do:{alt:.3,morph:.05}},
  'phone-sideways':{seed:30,frames:4200,store:save(),phone:{w:844,h:390},start:{wave:9,up:{...strong,...all(2)}},after:'start',do:{morph:.05}}
};
