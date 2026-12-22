// Seeded loot of the eight realms (八界の戦利品・幅広い等級差 v2.4.2).
//
// 樽ごとの当たりハズレの幅を大きく設計：
// ・最低ランク（cache）：パン・鉄・銅・レッドストーン・松明・石炭などの素朴な生活物資。
// ・中ランク（seal / landmark）：金・ダイヤ少量・結晶・たまに金リンゴやエンチャント本。
// ・最高ランク（guardian / relic）：不死のトーテム・エンチャント本・各鉱石ブロック・
//   エンチャント金リンゴ・ネザライト素材・アドオン追加装備（高確率＆上位装備）。
import {catalog} from './data.js';

export const REALM_ATTRS=Object.freeze([[0,3,18],[10,13,16],[2,12],[1,11,19],[4,17],[6,14],[5,8,15],[7,9]].map(a=>Object.freeze(a)));

// [weight, id, min, max, maxStack]
// 最低〜低ランク用：素朴な冒険物資
const COMMON=Object.freeze([
 [7,'minecraft:bread',2,6,64],[5,'minecraft:cooked_beef',2,4,64],[4,'minecraft:carrot',3,7,64],
 [6,'minecraft:torch',6,16,64],[5,'minecraft:arrow',6,14,64],[6,'minecraft:iron_ingot',2,5,64],
 [6,'minecraft:copper_ingot',3,8,64],[5,'minecraft:coal',4,10,64],[5,'minecraft:redstone',4,10,64],
 [3,'minecraft:lapis_lazuli',2,6,64],[3,'minecraft:string',2,6,64],[3,'minecraft:leather',2,5,64],
 [2,'minecraft:stick',4,10,64],[2,'minecraft:gold_ingot',1,3,64],[2,'minecraft:emerald',1,2,64],
 [2,'minecraft:experience_bottle',1,3,64],[2,'hakkai:trail_ration',1,2,64],[2,'hakkai:bandage',1,2,64]
]);

const FLAVOUR=Object.freeze([
 [[4,'minecraft:wheat_seeds',4,10,64],[3,'minecraft:oak_sapling',1,3,64],[3,'minecraft:honey_bottle',1,2,16]],
 [[4,'minecraft:spruce_log',4,10,64],[3,'minecraft:moss_block',3,8,64],[3,'minecraft:book',1,3,64]],
 [[4,'minecraft:gold_nugget',6,14,64],[3,'minecraft:cactus',2,6,64],[2,'minecraft:bone',3,8,64]],
 [[4,'minecraft:cooked_salmon',2,5,64],[3,'minecraft:packed_ice',4,10,64],[2,'minecraft:blue_ice',1,3,64]],
 [[4,'minecraft:raw_copper',4,10,64],[3,'minecraft:raw_iron',2,6,64],[2,'minecraft:lightning_rod',1,2,64]],
 [[4,'minecraft:glow_berries',3,8,64],[3,'minecraft:glow_ink_sac',1,4,64],[2,'minecraft:glow_lichen',2,6,64]],
 [[4,'minecraft:feather',4,10,64],[3,'minecraft:white_wool',3,8,64],[2,'minecraft:phantom_membrane',1,2,64]],
 [[4,'minecraft:copper_ingot',4,10,64],[3,'minecraft:amethyst_shard',3,8,64],[2,'minecraft:clock',1,1,64]]
]);

// 中ランク用レア枠
const RARE=Object.freeze([
 [6,'minecraft:diamond',1,3,64],[5,'minecraft:golden_apple',1,2,64],[4,'minecraft:gold_ingot',4,10,64],
 [4,'minecraft:emerald',3,8,64],[4,'minecraft:ender_pearl',2,4,16],[3,'minecraft:experience_bottle',4,8,64],
 [3,'minecraft:name_tag',1,1,64],[2,'minecraft:saddle',1,1,1],[2,'minecraft:netherite_scrap',1,1,64],
 [2,'hakkai:chronicle_fragment',1,2,64],[2,'hakkai:camp_stew',1,2,64]
]);

// 最高ランク用：各鉱石ブロック
const ORE_BLOCKS=Object.freeze([
 [5,'minecraft:iron_block',1,2,64],
 [5,'minecraft:copper_block',2,4,64],
 [4,'minecraft:gold_block',1,2,64],
 [4,'minecraft:redstone_block',1,3,64],
 [4,'minecraft:lapis_block',1,3,64],
 [4,'minecraft:emerald_block',1,2,64],
 [3,'minecraft:diamond_block',1,2,64]
]);

// 最高ランク用：特上枠（不死のトーテム・鉱石ブロック・ネザライト・エンチャント金リンゴ）
const EPIC=Object.freeze([
 [6,'minecraft:totem_of_undying',1,1,1],
 [5,'minecraft:enchanted_golden_apple',1,2,64],
 [5,'minecraft:netherite_scrap',2,4,64],
 [4,'minecraft:netherite_ingot',1,2,64],
 [5,'minecraft:diamond_block',1,2,64],
 [4,'minecraft:emerald_block',1,3,64],
 [4,'minecraft:gold_block',1,3,64],
 [4,'minecraft:iron_block',2,4,64],
 [3,'minecraft:copper_block',2,5,64],
 [3,'minecraft:redstone_block',2,4,64],
 [3,'minecraft:lapis_block',2,4,64],
 [2,'minecraft:nether_star',1,1,64]
]);

// Bedrock 対応のエンチャント本プール（Java限定の sweeping_edge 等は含めない）
export const ENCHANT_BOOK_POOL=Object.freeze([
 [6,'sharpness',3,5],[5,'protection',3,4],[5,'unbreaking',2,3],[5,'efficiency',3,5],
 [4,'fortune',2,3],[4,'looting',2,3],[5,'mending',1,1],[4,'feather_falling',3,4],
 [4,'power',3,5],[3,'infinity',1,1],[3,'fire_aspect',1,2],[3,'respiration',2,3],
 [3,'depth_strider',2,3],[3,'silk_touch',1,1],[3,'smite',3,5],[3,'bane_of_arthropods',3,5],
 [3,'knockback',1,2],[3,'flame',1,1],[3,'punch',1,2],[3,'thorns',2,3],[2,'frost_walker',1,2]
]);

// 等級テーブル（ショボいもの ⇔ 超豪華ものの落差を最大化）
export const LOOT_GRADES=Object.freeze({
 // 最低ランク：パン・鉄・銅・レッドストーン等のみ。本・金リンゴ(E)・トーテム・装備・鉱石ブロックなし。
 cache:Object.freeze({
  rolls:[3,5],rare:0,epic:0,gear:0,crystal:0,
  apple:[.12,1,1],gapple:0,totem:0,oreBlocks:0,guaranteedGear:0,
  bookChance:0,books:[0,0],name:'素朴な物資'
 }),
 // 低〜中ランク：基本物資＋少しだけエメラルド・金・たまに本
 seal:Object.freeze({
  rolls:[4,6],rare:.15,epic:0,gear:.05,crystal:.04,
  apple:[.30,1,2],gapple:.02,totem:0,oreBlocks:0,guaranteedGear:0,
  bookChance:.30,books:[1,1],name:'封印の報酬'
 }),
 // 中ランク：そこそこ嬉しい宝箱（ダイヤ少量・結晶・本・たまに装備）
 landmark:Object.freeze({
  rolls:[6,9],rare:.28,epic:.04,gear:.14,crystal:.10,
  apple:[.55,1,3],gapple:.10,totem:.05,oreBlocks:.15,guaranteedGear:0,
  bookChance:.65,books:[1,1],name:'名所の物資'
 }),
 // 高ランク：番人の宝物（上位装備・エンチャント本・鉱石ブロック・トーテム候補）
 guardian:Object.freeze({
  rolls:[7,10],rare:.34,epic:.14,gear:.22,crystal:.16,
  apple:[.75,2,4],gapple:.28,totem:.35,oreBlocks:.70,guaranteedGear:1,
  bookChance:1.0,books:[1,2],name:'番人の宝物'
 }),
 // 最高ランク：大遺構の宝物庫（超豪華大当たり！）
 relic:Object.freeze({
  rolls:[10,14],rare:.36,epic:.28,gear:.28,crystal:.20,
  apple:[.90,2,5],gapple:.55,totem:.65,oreBlocks:1.0,guaranteedGear:1,
  bookChance:1.0,books:[2,3],name:'大遺構の宝物庫'
 })
});
export const BARREL_SLOTS=27;

// 野良の樽の分布：
//   50% = 最低ランク（cache：パン・鉄・銅・レッドストーンなど）
//   18% = 低〜中ランク（seal）
//   22% = 中ランク（landmark）
//   10% = 最高ランク大当たり（relic：トーテム・鉱石ブロック・本・追加装備！）
export function wildBarrelGrade(u){
 if(!(u>=0&&u<1))return 'cache';
 if(u<.10)return 'relic';
 if(u<.32)return 'landmark';
 if(u<.50)return 'seal';
 return 'cache';
}

const realmGear=Object.freeze(REALM_ATTRS.map(a=>Object.freeze({
 low:Object.freeze(catalog.filter(g=>g.rank===1&&a.includes(g.a)).map(g=>`hakkai:${g.id}`)),
 high:Object.freeze(catalog.filter(g=>g.rank>=2&&a.includes(g.a)).map(g=>`hakkai:${g.id}`))
})));
export const gearPool=(r,high=false)=>realmGear[r]?.[high?'high':'low']??[];

function pick(pool,u){
 const total=pool.reduce((s,e)=>s+e[0],0);let x=u*total;
 for(const e of pool){x-=e[0];if(x<0)return e;}
 return pool[pool.length-1];
}

// エンチャント本を抽選（cache は常に 0 冊、relic は 2〜3 冊）
export function rollEnchantedBooks(grade,rand){
 const G=LOOT_GRADES[grade]??LOOT_GRADES.cache;
 const [bMin,bMax]=G.books??[0,0];
 if(bMax<=0||!(G.bookChance>0))return [];
 let k=500;
 const u=()=>{const v=rand(k++);return Number.isFinite(v)?Math.min(.999999,Math.max(0,v)):0;};
 if(G.bookChance<1&&u()>=G.bookChance)return [];
 const span=(a,b)=>a+Math.floor(u()*(b-a+1));
 const count=span(bMin,bMax),out=[];
 for(let i=0;i<count;i++){
  const e=pick(ENCHANT_BOOK_POOL,u());
  out.push({id:e[1],level:span(e[2],e[3])});
 }
 return out;
}

export function rollLoot(r,grade,rand,bonus=0){
 const G=LOOT_GRADES[grade];if(!G||!Number.isInteger(r)||r<0||r>7)throw Error('invalid loot');
 const attrs=REALM_ATTRS[r],stacks=new Map(),order=[];let k=0;const u=()=>{const v=rand(k++);return Number.isFinite(v)?Math.min(.999999,Math.max(0,v)):0;};
 const add=(id,n,max)=>{if(!stacks.has(id)){stacks.set(id,{n:0,max});order.push(id);}const s=stacks.get(id);s.n=Math.min(s.max*3,s.n+n);};
 const span=(a,b)=>a+Math.floor(u()*(b-a+1));
 const draws=span(G.rolls[0],G.rolls[1])+Math.max(0,Math.floor(bonus));

 // 最低ランクでもその界の欠片を少しだけ入れる（探索の風味）
 add(`hakkai:shard_${attrs[Math.floor(u()*attrs.length)]}`,grade==='cache'?span(1,3):span(3,8),64);

 for(let i=0;i<draws;i++){
  const roll=u();
  if(roll<G.epic){const e=pick(EPIC,u());add(e[1],span(e[2],e[3]),e[4]);continue;}
  if(roll<G.epic+G.gear){
   const useHigh=(grade==='relic'&&u()<.75)||(grade==='guardian'&&u()<.55);
   const pool=gearPool(r,useHigh);
   const fallback=pool.length?pool:gearPool(r,!useHigh);
   if(fallback.length){add(fallback[Math.floor(u()*fallback.length)],1,1);continue;}
  }
  if(roll<G.epic+G.gear+G.crystal){add(`hakkai:crystal_${attrs[Math.floor(u()*attrs.length)]}`,grade==='relic'?span(1,3):1,64);continue;}
  if(roll<G.epic+G.gear+G.crystal+G.rare){const e=pick(RARE,u());add(e[1],span(e[2],e[3]),e[4]);continue;}
  if(u()<.3){const e=pick(FLAVOUR[r],u());add(e[1],span(e[2],e[3]),e[4]);continue;}
  if(grade!=='cache'&&u()<.15){add(`hakkai:drop_element_${attrs[Math.floor(u()*attrs.length)]}`,span(1,3),64);continue;}
  const e=pick(COMMON,u());add(e[1],span(e[2],e[3]),e[4]);
 }

 // 最高・高ランク専用の確定・高確率ボーナス
 if(G.oreBlocks>0&&u()<G.oreBlocks){
  const nBlocks=grade==='relic'?span(2,3):span(1,2);
  for(let i=0;i<nBlocks;i++){const ob=pick(ORE_BLOCKS,u());add(ob[1],span(ob[2],ob[3]),ob[4]);}
 }
 if(G.guaranteedGear>0){
  for(let i=0;i<G.guaranteedGear;i++){
   const high=grade==='relic'?u()<.85:u()<.5;
   const pool=gearPool(r,high);
   const fallback=pool.length?pool:gearPool(r,!high);
   if(fallback.length)add(fallback[Math.floor(u()*fallback.length)],1,1);
  }
 }
 if(G.totem>0&&u()<G.totem)add('minecraft:totem_of_undying',1,1);
 if(G.apple[0]>0&&u()<G.apple[0])add('minecraft:golden_apple',span(G.apple[1],G.apple[2]),64);
 if(G.gapple>0&&u()<G.gapple)add('minecraft:enchanted_golden_apple',grade==='relic'?span(1,2):1,64);

 const out=[];
 for(const id of order){let {n,max}=stacks.get(id);while(n>0&&out.length<BARREL_SLOTS){const c=Math.min(n,max);out.push([id,c]);n-=c;}}
 return out;
}

export function barrelSlots(items,rand){
 const slots=Array.from({length:BARREL_SLOTS},(_,i)=>i);
 for(let i=slots.length-1;i>0;i--){const j=Math.floor(Math.min(.999999,Math.max(0,rand(1000+i)))*(i+1));[slots[i],slots[j]]=[slots[j],slots[i]];}
 return items.slice(0,BARREL_SLOTS).map((it,i)=>[slots[i],it[0],it[1]]);
}

export function lootIds(){
 const ids=new Set();
 for(const pool of [COMMON,RARE,ORE_BLOCKS,EPIC,...FLAVOUR])for(const e of pool)ids.add(e[1]);
 for(let r=0;r<8;r++){for(const a of REALM_ATTRS[r]){ids.add(`hakkai:shard_${a}`);ids.add(`hakkai:crystal_${a}`);ids.add(`hakkai:drop_element_${a}`);}for(const id of [...gearPool(r),...gearPool(r,true)])ids.add(id);}
 return [...ids].sort();
}
