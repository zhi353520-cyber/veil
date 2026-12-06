const photo=(sample,x,y,size,window,props={})=>({type:'photo',sample,x,y,size,window,...props});
const art=(artwork,x,y,size,props={})=>({type:'artwork',artwork,x,y,size,...props});
const text=(text,x,y,size,props={})=>({type:'text',text,x,y,size,ink:'#282429',font:'杂志衬线',fontSize:.13,...props});
const component=(component,x,y,size,window,props={})=>({type:'component',component,x,y,size,window,ink:'#f8f6f0',...props});
const palette=(variant='glass',x=.5,y=.79,size=.82,window=[2.7,1])=>({type:'palette',variant,x,y,size,window,glassBlur:.62,glassOpacity:.55,count:6});
const player=(player,x,y,size,window=[1.1,1])=>({type:'player',player,x,y,size,window});
const full=(sample,props={})=>photo(sample,.5,.5,1.27,[4,5],props);
const link=props=>({linked:true,...props});
const mono={font:'复古数码',tracking:.12};
const hand={font:'手写'};
const white={ink:'#f7f3ef'};
const dark={ink:'#322d30'};
export const COMPONENTS={
  frames:'错位白线框',frame:'单层线框',dotHeart:'圆点心形轨迹',dotCircle:'圆点圆形轨迹',dotCurve:'圆点曲线',
  dotFree:'自由圆点路径',lights:'悬浮光点',flourish:'巴洛克花纹',staff:'五线谱',animal:'波点剪影',
  annotation:'物件标注线',bubble:'思想气泡',profile:'影像主页卡',ticket:'票据卡',menu:'悬浮菜单',
  lock:'锁屏卡片',calendar:'日历组件',eye:'隐藏内容卡',message:'留言组件',viewfinder:'取景框',
  weather:'天气卡',glass:'磨砂玻璃块',window:'档案窗口',index:'编号标签'
};
export const STUDIO_SCENES={
  'sense-floating':['4:5','#dbd9d4',[
    full('sense-portrait',{blur:.51,coverWash:'#dbd9d43b',crop:.19}),
    photo('sense-bag',.23,.26,.34,[1,1],link({})),component('frame',.22,.25,.36,[1,1]),
    photo('sense-portrait',.60,.60,.70,[4,5],link({crop:.07})),
    component('frames',.61,.60,.74,[4,5]),component('lights',.45,.51,1.02,[4,5]),
    text('An ordinary afternoon',.35,.80,.55,{...white,...hand,fontSize:.16,angle:-3})]],
  'sense-angel':['4:5','#c8c6c7',[
    full('sense-portrait',{blur:.67,coverWash:'#dedade88',crop:.28}),
    art('atelier-1',.50,.49,1.40,{opacity:.51}),
    art('studio-wings',.31,.28,.53,{pixel:true,tint:'#f6f2f2'}),
    photo('sense-portrait',.61,.56,.75,[4,5],link({crop:.04})),
    component('frames',.62,.56,.79,[4,5]),component('lights',.46,.58,.91,[4,5]),
    component('animal',.21,.79,.23,[1,1],dark),component('staff',.69,.88,.54,[4,1],dark),
    text('music for a still room',.32,.73,.43,{...white,...hand})]],
  'sense-dream':['4:5','#d4cdca',[
    photo('sense-bag',.50,.50,1.05,[5,4],{blur:.31,crop:.42}),
    photo('sense-bag',.50,.49,.51,[5,4],link({crop:.10})),
    component('dotHeart',.52,.51,.76,[1,1]),component('flourish',.15,.50,.73,[1,2]),
    component('flourish',.86,.50,.74,[1,2],{flipX:true}),
    art('studio-bow',.55,.75,.24,{pixel:true}),text('irreplaceable',.55,.62,.58,{...white,fontSize:.135}),
    text('VERSO / 03',.50,.88,.46,{...mono,fontSize:.087})]],
  'sense-object':['4:5','#efede7',[
    photo('sense-coffee',.50,.50,.995,[5,4],{}),
    component('frame',.34,.43,.23,[2,1]),component('frames',.84,.35,.23,[4,3]),
    component('frame',.56,.65,.23,[3,2]),component('frames',.12,.60,.22,[3,2]),
    component('annotation',.62,.61,.45,[2,1],{caption:'iced coffee'}),
    component('annotation',.31,.62,.35,[3,2],{caption:'leisure study',angle:180}),
    component('lights',.45,.54,.79,[5,4],{opacity:.72}),
    text('Object Study',.32,.20,.53,{fontSize:.18,align:'left'}),
    text('NO. 04 / CAFÉ LIGHT',.50,.85,.71,{...mono,fontSize:.067,align:'left'})]],
  'sense-social':['1:1','#cfcdca',[
    ...[
      ['sense-portrait',.17,.17],['sense-bag',.50,.17],['sense-coffee',.83,.17],
      ['sense-bag',.17,.50],['sense-coffee',.50,.50],['sense-portrait',.83,.50],
      ['sense-rain',.17,.83],['sense-bag',.50,.83],['sense-rain',.83,.83]
    ].map(([sample,x,y],i)=>photo(sample,x,y,.324,[1,1],i?link({blur:[1,3,4].includes(i)?.30:0,crop:i%3*.16}):{})),
    component('menu',.54,.21,.21,[3,4],dark),component('bubble',.88,.15,.18,[1,1]),
    component('profile',.17,.49,.31,[5,4],dark),component('ticket',.50,.51,.28,[4,5],dark),
    component('message',.83,.53,.27,[4,3],dark),component('lock',.53,.77,.19,[3,4]),
    player('mini',.24,.80,.23,[4,2]),text('today, softly',.78,.90,.30,{...white,...hand,fontSize:.17})]],
  'ins-palette':['4:5','#cdb49e',[
    photo('sense-portrait',.5,.544,.90,[4,5],{rounding:.041}),
    text('Glass Palette',.50,.105,.88,{ink:'#fcf6eb',font:'简洁无衬线',fontSize:.128,align:'left'}),
    text('CHROMATIC STUDY',.50,.160,.86,{ink:'#fcf6eb',font:'复古数码',tracking:.16,fontSize:.055,align:'left'}),
    palette('glass',.5,.805,.83,[2.25,1])]],
  'ins-colors':['4:5','#e5dcd4',[
    photo('sense-coffee',.32,.47,.58,[3,4]),palette('editorial',.78,.53,.38,[2,5]),
    text('Color Archive',.49,.17,.85,{fontSize:.23,align:'left'}),text('Archive  /  Chromatic notes',.5,.88,.72,mono)]],
  'ins-hidden':['4:5','#d9d4d9',[
    photo('sense-rain',.50,.48,.88,[4,5],{blur:.22,rounding:.02}),photo('sense-rain',.5,.5,.37,[1,1],link({rounding:.06})),
    component('eye',.50,.80,.62,[3,1],{caption:'a small private moment'})]],
  'ins-music':['4:5','#1f1d25',[
    full('sense-rain',{blur:.50,coverWash:'#23202b9f'}),
    player('native',.50,.49,1.02,[3,4])]],
  'ins-roll':['4:5','#e7e3dd',[
    ...['sense-coffee','sense-bag','sense-rain','sense-portrait'].map((sample,i)=>photo(sample,(i%2)*.44+.28,(i>>1)*.32+.34,.418,[1,1],i?link({}):{})),
    text('Camera roll',.40,.105,.69,{fontSize:.20,align:'left'}),component('index',.79,.88,.26,[3,1],{...dark,caption:'4 EXPOSURES'})]],
  'ins-calendar':['4:5','#cec8c4',[
    full('sense-bag',{blur:.34}),photo('sense-bag',.36,.40,.64,[3,4],link({rounding:.026})),
    component('calendar',.65,.68,.59,[5,4],{caption:'December · 06'})]],
  'ins-contact':['4:5','#2a2529',[
    ...['sense-rain','sense-portrait','sense-coffee'].map((sample,i)=>photo(sample,.52,.27+i*.222,.74,[16,7],{material:'胶片边框',linked:i>0,crop:i*.14})),
    text('CONTACT / 009',.5,.10,.73,{...mono,...white}),text('1     2     3',.51,.89,.60,{...mono,...white})]],
  'ins-cover':['4:5','#e5ddd1',[
    photo('sense-portrait',.56,.54,.88,[3,4]),text('V É I L',.49,.16,.97,{fontSize:.24,ink:'#f8f2e9'}),
    text('INDEPENDENT IMAGE JOURNAL',.49,.91,.71,{...mono,fontSize:.09})]],
  'ins-message':['4:5','#ebdfd9',[
    photo('sense-rain',.55,.42,.72,[4,3],{rounding:.07}),
    component('message',.38,.64,.56,[3,2],{...dark,caption:'Walked home in the rain.'}),
    component('message',.65,.81,.48,[3,2],{...dark,caption:'Keep this one.',opacity:.83})]],
  'ins-view':['4:5','#232126',[
    photo('sense-portrait',.5,.51,.90,[4,5]),component('viewfinder',.5,.51,.86,[4,5],{caption:'ISO 320      1/125'}),
    text('FIELD CAMERA',.40,.095,.65,{...white,...mono,fontSize:.11,align:'left'})]],
  'ins-dump':['4:5','#d9d1c4',[
    photo('sense-rain',.39,.30,.55,[4,3],{angle:-8,frame:.045}),photo('sense-coffee',.64,.69,.56,[4,5],link({angle:9,frame:.05})),
    art('studio-bow',.21,.61,.33),art('paper-3',.55,.23,.32,{angle:10}),
    text('things I kept',.50,.90,.77,{...hand,fontSize:.20})]],
  'ins-journal':['4:5','#efe9df',[
    text('06',.27,.20,.44,{fontSize:.36}),text('DECEMBER  /  SUNDAY',.61,.20,.55,{...mono,fontSize:.085}),
    photo('sense-coffee',.49,.53,.72,[5,3]),text('A short note on slowing down.',.51,.83,.68,{...hand,fontSize:.17})]],
  'ins-weather':['9:16','#687684',[
    full('sense-rain',{window:[9,16],scale:1.0,blur:.31,coverWash:'#62718439'}),
    component('weather',.49,.36,.80,[4,3],{caption:'12°  /  Light rain'}),
    photo('sense-rain',.50,.72,.73,[4,3],link({rounding:.09}))]],
  'ins-widgets':['4:5','#c1b0b9',[
    full('sense-bag',{blur:.42}),component('glass',.28,.30,.40,[1,1],{caption:'FOCUS'}),
    component('calendar',.73,.33,.41,[1,1],{caption:'07 / SUN'}),
    photo('sense-bag',.50,.69,.84,[4,2],link({rounding:.07})),component('glass',.65,.80,.44,[3,1],{caption:'quiet hours'})]],
  'ins-statement':['4:5','#eee7e1',[
    photo('sense-portrait',.57,.44,.68,[3,4]),text('Still.\nQuite still.',.44,.77,.77,{fontSize:.22,align:'left'}),
    component('index',.79,.21,.29,[3,1],{...dark,caption:'FIG. 01'})]],
  'ins-board':['4:5','#d5c9bc',[
    photo('sense-bag',.40,.42,.58,[3,4]),art('atelier-0',.72,.43,.42),
    art('studio-feather',.24,.77,.35),palette('ribbon',.65,.71,.57,[3,1]),text('Material notes',.50,.14,.80,{fontSize:.20})]],
  'ins-booth':['4:5','#322a30',[
    component('slab',.41,.50,.83,[2,5],{ink:'#eae1d4'}),...['sense-portrait','sense-bag','sense-coffee'].map((sample,i)=>photo(sample,.41,.30+i*.19,.295,[4,3],{linked:i>0})),
    photo('sense-rain',.70,.64,.38,[3,4],link({angle:10,frame:.07})),text('PORTRAIT\nBOOTH',.74,.24,.46,{...mono,...white,fontSize:.16})]],
  'ins-desktop':['4:5','#8e91a0',[
    component('window',.42,.37,.77,[5,4],{...dark,caption:'Local Archive'}),photo('sense-rain',.42,.39,.61,[5,3]),
    component('window',.65,.69,.54,[4,3],{...dark,caption:'Image / 002'}),photo('sense-bag',.65,.71,.41,[5,3],link({})),
    text('offline since 1999',.37,.91,.58,{...white,...mono,fontSize:.12})]]
};
export const STUDIO_FAMILIES=[
  {id:'sense',label:'SENSE',designs:[
    ['floating','Floating Frame'],['angel','Digital Angel'],['dream','Dream Archive'],['object','Object Study'],['social','Social Diary']
  ].map(([key,title])=>({id:'sense-'+key,title}))},
  {id:'ins',label:'INS AESTHETICS',designs:[
    ['palette','Glass Palette'],['colors','Color Archive'],['hidden','Hidden Content'],['music','Now Playing'],['roll','Camera Roll'],
    ['calendar','Glass Calendar'],['contact','Contact Sheet'],['cover','Editorial Cover'],['message','Message Diary'],['view','Digital Viewfinder'],
    ['dump','Photo Dump'],['journal','Daily Journal'],['weather','Weather Diary'],['widgets','Glass Widgets'],['statement','Minimal Statement'],
    ['board','Moodboard'],['booth','Photo Booth'],['desktop','Desktop Archive']
  ].map(([key,title])=>({id:'ins-'+key,title}))}
];
