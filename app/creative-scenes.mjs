// Back-to-front layers. Coordinates are relative to each composition, sizes to its short edge.
const p=(sample,x,y,size,w,h,angle=0,style={})=>({type:'photo',sample,x,y,size,window:[w,h],angle,...style});
const a=(artwork,x,y,size,angle=0,tint,style={})=>({type:'artwork',artwork,x,y,size,angle,tint,...style});
const t=(text,x,y,size,font='杂志衬线',ink,style={})=>({type:'text',text,x,y,size,font,ink,...style});
const m=(player,x,y,size,angle=0,sample='metal')=>({type:'player',player,x,y,size,angle,sample});
const panel=(motif,x,y,size,w,h,ink,tint,style={})=>({type:'motif',motif,x,y,size,window:[w,h],ink,tint,...style});
const torn={shape:'torn',material:'撕纸'};
const film={material:'胶片边框'};
const white='#f0ede6',black='#262423',silver='#bec1c6';

export const SCENES={
  'swag-1':['4:5','#171719',[
    a('studio-zebra',.14,.67,.76,-18,'#7d7b80',{opacity:.57}),
    p('stairs',.44,.45,.94,3,4,-8,torn),p('metal',.81,.70,.40,1,1,9,{frame:.035}),
    a('studio-chain',.64,.84,.72,-14),a('studio-cross',.83,.22,.18,12),
    t('Silver after\ndark',.52,.22,.91,'哥特',white,{fontSize:.23,angle:-5,echo:.075}),
    t('CHROME STUDIES',.31,.91,.48,'复古数码',white,{fontSize:.105,tracking:.16})]],
  'swag-2':['4:5','#27282b',[
    a('studio-zebra',.49,.42,1.20,14,'#d1ced0',{opacity:.84}),
    panel('slab',.43,.52,.91,3,4,white,'#1a1a1c',{angle:8}),
    p('metal',.43,.51,.84,3,4,8,{shape:'ellipse',stroke:.025,strokeColor:silver}),
    a('studio-chain',.49,.88,.82,2),a('studio-diamond',.72,.26,.29,-25),
    t('CHROME',.50,.16,.88,'简洁无衬线',white,{fontSize:.26,stretchY:1.40,finish:'metal'}),
    t('OBJECT / 02',.79,.94,.30,'复古数码',white,{fontSize:.125})]],
  'grunge-1':['4:5','#d5d0c2',[
    a('paper-0',.48,.53,1.20,4,'#e3dcd0'),a('studio-xerox',.77,.45,.74,22,'#2e292a'),
    p('rain',.42,.47,.96,3,4,-11,torn),p('stairs',.81,.30,.36,1,1,12,film),
    a('paper-3',.48,.83,.51,-13),a('symbol-1',.14,.70,.48,-14,white),
    t('OUT OF\nREGISTER',.63,.74,.79,'简洁无衬线',white,{fontSize:.20,finish:'scan',angle:-10,echo:.11}),
    t('xerox / reverse side',.27,.12,.43,'手写',black,{fontSize:.19,angle:8})]],
  'grunge-2':['4:5','#1f1d1d',[
    p('stairs',.47,.29,.93,21,10,3,film),p('rain',.43,.64,.84,17,10,-8,torn),
    a('paper-2',.72,.83,.45,-8,'#dfd6c7'),a('print-5',.79,.83,.24,-8,black),
    t('NO SIGNAL',.52,.50,1.01,'复古数码',white,{fontSize:.20,stretchY:1.62,tracking:.14,finish:'scan'}),
    a('symbol-5',.20,.79,.28,15,white)]],
  'y2k-1':['4:5','#c3cbd4',[
    a('disc-4',.76,.72,.69,-22),panel('window',.43,.40,.86,4,3,'#515764','#e7eaf2',{angle:-5}),
    p('stairs',.43,.42,.69,4,3,-5,{shape:'rect'}),a('studio-camera',.66,.74,.57,13),
    t('SELECT / FILE',.37,.17,.64,'复古数码','#192c3a',{fontSize:.16,tracking:.11}),
    t('saved to disc',.24,.86,.33,'手写','#27303d',{fontSize:.22,angle:-13})]],
  'y2k-2':['1:1','#b5b1c3',[
    a('studio-disc',.54,.46,.91,25),p('metal',.53,.46,.52,1,1,0,{shape:'ellipse',stroke:.012,strokeColor:white}),
    a('studio-headphones',.28,.65,.48,-25),a('gem-4',.81,.71,.22,11),
    t('Optical memory',.50,.15,.78,'手写','#343043',{fontSize:.23,angle:-7}),
    t('SIDE B  /  00:48',.65,.89,.61,'复古数码','#2e2b38',{fontSize:.11,tracking:.11})]],
  'angelcore-1':['4:5','#e9e6e3',[
    a('studio-wings',.50,.43,1.03,0,'#a6a0a7'),p('stairs',.52,.48,.65,3,4,0,{shape:'ellipse',stroke:.012,strokeColor:white}),
    a('studio-lily',.76,.74,.42,19),a('gem-4',.31,.68,.14,-18),
    t('A quiet ascent',.50,.16,.75,'哥特','#534750',{fontSize:.19}),
    t('letters from the air',.50,.90,.65,'手写','#534750',{fontSize:.19})]],
  'angelcore-2':['4:5','#262629',[
    a('studio-feather',.67,.43,1.14,14,'#c3c3ce'),p('lily',.34,.60,.62,4,5,-6,{frame:.042}),
    a('symbol-3',.70,.75,.29,5,'#d4c5bf'),a('pearl-2',.77,.78,.36,31),
    t('Vespers',.44,.15,.75,'哥特',white,{fontSize:.29,angle:-3}),
    t('a botanical letter',.66,.89,.58,'杂志衬线',white,{fontSize:.14})]],
  'ethereal-1':['4:5','#ede9ec',[
    panel('vellum',.35,.52,.82,3,4,'#fffaf9','#d0cbd5',{angle:-12}),
    p('lily',.41,.43,.67,3,4,-8,{frame:.032,shadow:.027}),a('studio-lily',.70,.56,.60,27,'#dfcddc'),
    a('studio-pearls',.62,.73,.60,-22),a('gem-4',.80,.77,.18,18),
    t('Between breaths',.47,.12,.87,'杂志衬线','#50434f',{fontSize:.17}),
    t('pearl study',.31,.90,.52,'手写','#695c6f',{fontSize:.20,angle:-8})]],
  'ethereal-2':['4:5','#d0cad4',[
    p('rain',.48,.47,.96,4,5,0,{shape:'ellipse',stroke:.02,strokeColor:'#eee8ef'}),
    panel('vellum',.52,.66,.88,3,1,'#f9f4f7','#f1e6ee',{opacity:.86,angle:-5}),
    a('pearl-1',.49,.41,.99,13),t('Dissolve',.50,.67,.82,'杂志衬线','#453347',{fontSize:.25,angle:-5}),
    t('after the rain',.50,.91,.64,'手写','#50465c',{fontSize:.23})]],
  'archive-1':['4:5','#e8e1d7',[
    a('lace-2',.19,.66,.89,10,'#736564'),a('paper-1',.67,.53,.78,-8,'#d4c5ba'),
    p('rain',.36,.35,.65,4,3,-7,{frame:.040}),p('lily',.68,.65,.54,1,1,5,{frame:.037}),
    a('studio-lace',.16,.31,.49,-12,'#f6f0df'),a('paper-3',.65,.42,.30,-17),
    t('kept in a drawer',.50,.12,.88,'手写','#4b3d3b',{fontSize:.24,angle:-3}),
    t('ARCHIVE   /   12',.31,.88,.52,'复古数码','#63524b',{fontSize:.12,tracking:.12})]],
  'archive-2':['4:5','#d9cbca',[
    a('studio-lace',.62,.41,.91,24,'#eee7e4'),p('lily',.61,.36,.68,3,4,9,torn),
    p('rain',.27,.64,.47,3,4,-15,{frame:.055}),a('paper-2',.69,.73,.55,8),
    t('Small Hours\nnotes in the margin',.70,.73,.54,'手写','#514144',{fontSize:.19,angle:8}),
    a('pearl-2',.38,.82,.47,14)]],
  'editorial-1':['4:5','#ebe8df',[
    panel('folio',.50,.50,.96,4,5,'#4a4340','#aa9987'),p('stairs',.40,.55,.81,3,4,0),
    t('S T I L L',.47,.16,.87,'杂志衬线','#252322',{fontSize:.27,align:'left'}),
    t('FORM\nSTUDIES',.87,.54,.29,'复古数码','#282523',{fontSize:.18,align:'left'}),
    t('A STUDY IN SILHOUETTE',.43,.91,.73,'简洁无衬线','#463e35',{fontSize:.09,tracking:.17,align:'left'})]],
  'editorial-2':['4:5','#252525',[
    p('lily',.35,.42,.71,3,4,0),p('metal',.78,.66,.37,4,5,0),
    t('Quiet\nObjects',.74,.27,.45,'杂志衬线',white,{fontSize:.25,align:'left',stretchY:1.15}),
    t('MATERIAL NOTES',.34,.82,.50,'简洁无衬线',silver,{fontSize:.13,tracking:.12,align:'left'}),
    panel('rule',.38,.90,.62,6,1,silver,silver)]],
  'dump-1':['4:5','#d6c9b4',[
    a('paper-0',.42,.48,1.10,-17,'#d6c3a3'),p('rain',.37,.34,.55,1,1,-13,{frame:.070}),
    p('metal',.67,.48,.51,4,5,13,{frame:.068}),p('lily',.38,.74,.40,4,3,1,{frame:.063}),
    a('paper-3',.39,.19,.42,-11),a('device-1',.77,.74,.31,-12),
    t('Bits of Thursday',.56,.91,.82,'手写','#4d3a28',{fontSize:.20,angle:-4})]],
  'dump-2':['4:5','#2d2b28',[
    p('rain',.31,.36,.49,1,1,0,film),p('metal',.73,.36,.39,1,1,0,film),
    p('lily',.31,.68,.49,1,1,0,film),p('stairs',.73,.68,.39,1,1,0,film),
    t('Contact sheet',.48,.12,.80,'杂志衬线',white,{fontSize:.21}),
    t('01 / 02 / 03 / 04',.52,.90,.65,'复古数码',silver,{fontSize:.11})]],
  'playing-1':['1:1','#222124',[
    a('disc-2',.73,.43,.62,14),p('metal',.40,.43,.59,1,1,-7,{frame:.015}),
    m('vinyl',.52,.72,.88,0,'metal'),
    t('Late night pressing',.53,.11,.78,'杂志衬线',white,{fontSize:.17})]],
  'playing-2':['4:5','#c2c6cc',[
    p('rain',.51,.44,1.04,4,5,0),panel('vellum',.51,.75,.96,5,2,'#f1f4f7','#bbc4cf'),
    m('glass',.51,.78,.86,0,'rain'),t('Under glass',.47,.17,.79,'杂志衬线',white,{fontSize:.22,align:'left'}),
    t('night transmission',.48,.27,.75,'复古数码',white,{fontSize:.095,align:'left'})]],
  'diary-1':['4:5','#dddccf',[
    a('paper-1',.50,.55,1.14,0,'#d9d0b5'),
    t('22:48',.45,.18,.82,'复古数码','#3c4945',{fontSize:.31,align:'left'}),
    p('rain',.52,.48,.78,4,3,-2,{frame:.046}),a('paper-3',.50,.30,.38,1),
    t('I left the window open.',.48,.76,.79,'手写','#475348',{fontSize:.20,angle:-4}),
    t('LOCAL LOG  /  DECEMBER',.47,.88,.78,'复古数码','#48554b',{fontSize:.095,tracking:.13})]],
  'diary-2':['4:5','#b2b6ab',[
    p('stairs',.66,.31,.53,1,1,5,{frame:.035}),p('lily',.29,.64,.43,4,5,-9,torn),
    panel('window',.68,.67,.54,4,3,'#4b5450','#e1ded0',{angle:3}),
    t('NOTES\n18 DEC',.69,.68,.43,'复古数码','#3b4841',{fontSize:.22,angle:3}),
    t('Fragments',.42,.14,.67,'手写','#3f4b46',{fontSize:.26,angle:-7})]],
  'cyber-1':['4:5','#20252d',[
    panel('window',.41,.36,.77,4,3,'#969eae','#3d4859',{angle:-5}),
    p('rain',.41,.38,.64,4,3,-5),panel('window',.63,.65,.66,4,3,'#abb1bf','#cbd2df',{angle:7}),
    p('metal',.63,.67,.54,4,3,7),
    t('Draft / outbox',.45,.12,.76,'复古数码',white,{fontSize:.16,align:'left'}),
    t('typing...',.39,.87,.60,'复古数码','#d0d6e1',{fontSize:.12,tracking:.13,align:'left'})]],
  'cyber-2':['4:5','#b4bac7',[
    panel('window',.50,.43,.92,4,4,'#373c53','#e3e6ef'),
    p('stairs',.33,.40,.43,4,5,0),p('metal',.69,.40,.39,1,1,0),
    panel('window',.69,.71,.54,4,2,'#4f5470','#c8cade',{angle:6}),
    t('BUFFER / 64%',.69,.71,.45,'复古数码','#30364a',{fontSize:.17,angle:6}),
    t('Index of windows',.48,.12,.86,'杂志衬线','#252c3d',{fontSize:.19})]],
  'cinema-1':['4:5','#201f1d',[
    p('rain',.50,.31,.81,21,9,0,film),p('stairs',.50,.52,.81,21,9,0,film),p('metal',.50,.73,.81,21,9,0,film),
    t('Night, in three cuts',.52,.12,.91,'杂志衬线',white,{fontSize:.18}),
    t('16 MM   /   PRINT 009',.51,.91,.73,'复古数码',silver,{fontSize:.11,tracking:.14})]],
  'cinema-2':['16:9','#161716',[
    p('rain',.50,.49,1.62,21,9),panel('rule',.50,.13,1.59,12,1,'#c8c2b6','#c8c2b6'),
    t('Across the street, the room was still lit.',.50,.82,1.40,'杂志衬线','#fcf5d8',{fontSize:.065}),
    t('NIGHT INTERIOR',.50,.91,.91,'复古数码',silver,{fontSize:.07,tracking:.18})]],
  'minimal-1':['4:5','#f2eee6',[
    p('lily',.50,.46,.66,4,5),t('White lily',.50,.82,.62,'杂志衬线','#38332e',{fontSize:.17}),
    panel('rule',.50,.88,.19,6,1,'#aaa093','#aaa093')]],
  'minimal-2':['4:5','#ddd9d0',[
    p('metal',.65,.63,.55,4,5),t('An object\nleft behind',.37,.30,.56,'杂志衬线','#4c4238',{fontSize:.22,align:'left'}),
    t('SILVER / STONE',.36,.84,.55,'简洁无衬线','#514b43',{fontSize:.095,tracking:.13,align:'left'})]],
  'social-1':['1:1','#211f21',[
    p('stairs',.17,.17,.320,1,1),p('lily',.50,.50,.320,1,1),p('rain',.17,.83,.320,1,1),
    p('metal',.50,.83,.320,1,1),p('stairs',.83,.83,.320,1,1),
    a('wing-2',.78,.31,.73,19,'#c4c1cb'),a('symbol-5',.20,.51,.24,13,'#d3c9d0'),
    t('Silver\nkeepsakes',.48,.18,.30,'杂志衬线',white,{fontSize:.24}),
    t('Nothing is ever quite still',.49,.73,.78,'手写',white,{fontSize:.16,angle:-13})]],
  'social-2':['1:1','#ddcdbb',[
    p('metal',.17,.17,.315,1,1,0,{frame:.022}),p('rain',.83,.17,.315,1,1,0,{frame:.022}),
    p('lily',.17,.50,.315,1,1,0,{frame:.022}),p('stairs',.50,.83,.315,1,1,0,{frame:.022}),
    m('minimal',.50,.17,.31,0,'metal'),a('flower-4',.50,.5,.28,13),a('disc-2',.83,.83,.25,-15),
    t('Objects\nfrom the week',.83,.51,.29,'杂志衬线','#42372e',{fontSize:.19}),
    t('Everyday\narchive',.17,.83,.28,'手写','#44352d',{fontSize:.21})]]
};
