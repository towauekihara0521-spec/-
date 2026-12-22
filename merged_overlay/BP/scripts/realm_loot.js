// Seeded loot of the eight realms (八界の戦利品・豪華版 v2.4.1).
//
// 自動生成される樽（浮き小島・封印・名所・大遺構・番人・野良の樽）の中身を豪華化。
// エンチャント本（ENCHANT_BOOKS）、エンチャントされた金のリンゴ、金のリンゴ、
// ダイヤ・ネザライト素材・不死のトーテムを充実させた。
import {catalog} from './data.js';

export const REALM_ATTRS=Object.freeze([[0,3,18],[10,13,16],[2,12],[1,11,19],[4,17],[6,14],[5,8,15],[7,9]].map(a=>Object.freeze(a)));

// [weight, id, min, max, maxStack]
const COMMON=Object.freeze([
 [5,'minecraft:golden_carrot',4,10,64],[4,'minecraft:cooked_beef',4,10,64],[3,'minecraft:bread',6,14,64],
 [4,'minecraft:torch',12,32,64],[4,'minecraft:arrow',16,40,64],[6,'minecraft:iron_ingot',6,16,64],
 [6,'minecraft:gold_ingot',4,12,64],[4,'minecraft:copper_ingot',8,20,64],[3,'minecraft:coal',8,20,64],
 [4,'minecraft:redstone',8,24,64],[4,'minecraft:lapis_lazuli',8,20,64],[6,'minecraft:emerald',4,12,64],
 [6,'minecraft:experience_bottle',6,16,64],[2,'minecraft:leather',4,10,64],
 [4,'minecraft:amethyst_shard',6,16,64],[3,'hakkai:trail_ration',3,6,64],[2,'hakkai:bandage',2,5,64],
 [3,'hakkai:camp_stew',2,4,64],[3,'hakkai:chronicle_fragment',1,3,64]
]);
const FLAVOUR=Object.freeze([
 [[4,'minecraft:honey_bottle',2,4,16],[3,'minecraft:oak_sapling',3,6,64],[3,'minecraft:golden_apple',1,2,64]],
 [[4,'minecraft:book',4,10,64],[3,'minecraft:moss_block',6,14,64],[3,'minecraft:golden_apple',1,2,64]],
 [[4,'minecraft:gold_block',1,2,64],[3,'minecraft:rabbit_foot',1,3,64],[3,'minecraft:blaze_powder',2,6,64]],
 [[4,'minecraft:blue_ice',4,10,64],[4,'minecraft:cooked_salmon',4,10,64],[2,'minecraft:prismarine_crystals',4,10,64]],
 [[4,'minecraft:copper_block',2,5,64],[3,'minecraft:lightning_rod',1,3,64],[3,'minecraft:iron_block',1,2,64]],
 [[4,'minecraft:glow_ink_sac',4,10,64],[4,'minecraft:glow_berries',6,16,64],[2,'minecraft:amethyst_block',2,5,64]],
 [[4,'minecraft:feather',8,18,64],[3,'minecraft:phantom_membrane',2,5,64],[3,'minecraft:wind_charge',4,12,64]],
 [[4,'minecraft:clock',1,2,64],[3,'minecraft:amethyst_block',3,6,64],[3,'minecraft:gold_block',1,2,64]]
]);
const RARE=Object.freeze([
 [8,'minecraft:diamond',2,6,64],[6,'minecraft:golden_apple',2,4,64],[4,'minecraft:ender_pearl',3,8,16],
 [3,'minecraft:name_tag',1,2,64],[2,'minecraft:saddle',1,1,1],[5,'minecraft:netherite_scrap',1,3,64],
 [4,'minecraft:emerald_block',1,3,64],[3,'minecraft:diamond_block',1,1,64],[4,'minecraft:experience_bottle',8,20,64]
]);
const EPIC=Object.freeze([
 [5,'minecraft:netherite_scrap',2,4,64],
 [3,'minecraft:netherite_ingot',1,2,64],
 [6,'minecraft:enchanted_golden_apple',1,2,64],
 [4,'minecraft:totem_of_undying',1,1,1],
 [5,'minecraft:diamond',5,10,64],
 [3,'minecraft:diamond_block',1,2,64],
 [2,'minecraft:nether_star',1,1,64]
]);

// エンチャント本プール：[重み, エンチャントID, 最小Lv, 最大Lv]
export const ENCHANT_BOOK_POOL=Object.freeze([
 [6,'sharpness',3,5],[5,'protection',3,4],[5,'unbreaking',2,3],[5,'efficiency',3,5],
 [4,'fortune',2,3],[4,'looting',2,3],[5,'mending',1,1],[4,'feather_falling',3,4],
 [4,'power',3,5],[3,'infinity',1,1],[3,'fire_aspect',1,2],[3,'respiration',2,3],
 [3,'depth_strider',2,3],[3,'silk_touch',1,1],[3,'smite',3,5],[3,'bane_of_arthropods',3,5],[3,'knockback',1,2],
 [3,'flame',1,1],[3,'punch',1,2],[3,'thorns',2,3],[2,'frost_walker',1,2]
]);

// 各等級の豪華設定
// books: [最小冊数, 最大冊数]（実エンチャント本として seeded_worlds.js が樽へ入れる）
export const LOOT_GRADES=Object.freeze({
 cache:Object.freeze({rolls:[6,9],rare:.22,epic:.04,gear:.04,crystal:.06,apple:[.65,1,3],gapple:.18,books:[1,1],name:'浮き小島の物資'}),
 seal:Object.freeze({rolls:[6,8],rare:.26,epic:.05,gear:.05,crystal:.08,apple:[.70,2,3],gapple:.25,books:[1,2],name:'封印の報酬'}),
 landmark:Object.freeze({rolls:[9,13],rare:.32,epic:.08,gear:.08,crystal:.12,apple:[.80,2,4],gapple:.35,books:[1,2],name:'名所の物資'}),
 relic:Object.freeze({rolls:[14,19],rare:.40,epic:.14,gear:.12,crystal:.16,apple:[.95,3,6],gapple:.65,books:[2,3],name:'大遺構の宝物庫'}),
 guardian:Object.freeze({rolls:[8,12],rare:.35,epic:.10,gear:.10,crystal:.16,apple:[.85,2,5],gapple:.50,books:[1,3],name:'番人の宝物'})
});
export const BARREL_SLOTS=27;

// 野良の樽も豪華にする：半分以上が名所級・大遺構級。
export function wildBarrelGrade(u){
 if(!(u>=0&&u<1))return 'landmark';
 return u<.30?'relic':u<.80?'landmark':'cache';
}

const realmGear=Object.freeze(REALM_ATTRS.map(a=>Object.freeze({
 low:Object.freeze(catalog.filter(g=>g.rank===1&&a.includes(g.a)).map(g=>`hakkai:${g.id}`)),
 high:Object.freeze(catalog.filter(g=>g.rank===2&&a.includes(g.a)).map(g=>`hakkai:${g.id}`))
})));
export const gearPool=(r,high=false)=>realmGear[r]?.[high?'high':'low']??[];

function pick(pool,u){
 const total=pool.reduce((s,e)=>s+e[0],0);let x=u*total;
 for(const e of pool){x-=e[0];if(x<0)return e;}
 return pool[pool.length-1];
}

// エンチャント本を抽選して [{id, level}, ...] を返す
export function rollEnchantedBooks(grade,rand){
 const G=LOOT_GRADES[grade]??LOOT_GRADES.landmark;
 const [bMin,bMax]=G.books??[1,2];
 let k=500;
 const u=()=>{const v=rand(k++);return Number.isFinite(v)?Math.min(.999999,Math.max(0,v)):0;};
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
 add(`hakkai:shard_${attrs[Math.floor(u()*attrs.length)]}`,span(4,10),64);
 for(let i=0;i<draws;i++){
  const roll=u();
  if(roll<G.epic){const e=pick(EPIC,u());add(e[1],span(e[2],e[3]),e[4]);continue;}
  if(roll<G.epic+G.gear){const pool=gearPool(r,grade==='relic'&&u()<.45);if(pool.length){add(pool[Math.floor(u()*pool.length)],1,1);continue;}}
  if(roll<G.epic+G.gear+G.crystal){add(`hakkai:crystal_${attrs[Math.floor(u()*attrs.length)]}`,span(1,2),64);continue;}
  if(roll<G.epic+G.gear+G.crystal+G.rare){const e=pick(RARE,u());add(e[1],span(e[2],e[3]),e[4]);continue;}
  if(u()<.3){const e=pick(FLAVOUR[r],u());add(e[1],span(e[2],e[3]),e[4]);continue;}
  if(u()<.15){add(`hakkai:drop_element_${attrs[Math.floor(u()*attrs.length)]}`,span(2,4),64);continue;}
  const e=pick(COMMON,u());add(e[1],span(e[2],e[3]),e[4]);
 }
 if(u()<G.apple[0])add('minecraft:golden_apple',span(G.apple[1],G.apple[2]),64);
 if(u()<G.gapple)add('minecraft:enchanted_golden_apple',grade==='relic'?span(1,2):1,64);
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
 for(const pool of [COMMON,RARE,EPIC,...FLAVOUR])for(const e of pool)ids.add(e[1]);
 for(let r=0;r<8;r++){for(const a of REALM_ATTRS[r]){ids.add(`hakkai:shard_${a}`);ids.add(`hakkai:crystal_${a}`);ids.add(`hakkai:drop_element_${a}`);}for(const id of [...gearPool(r),...gearPool(r,true)])ids.add(id);}
 return [...ids].sort();
}
