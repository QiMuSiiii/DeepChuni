// Base songs per rank, measured on the SUN PLUS and later experience scale.
// From RANK 10 the cost changes in five-rank blocks.
const CHARACTER_RANK_CAP=200;
const CHARACTER_TICKET_MULTIPLIERS=[1,3,6,9,12];
const CHARACTER_RANK_COSTS=[
 10,15,20,30,40,50,60,70,90,110,130,150,170,190,210,230,250,270,
 300,330,360,390,420,450,480,510,540,570,610,650,690,730,770,810,850,890,930,970
];
const CHARACTER_XP_SCALE=10000;
const CHARACTER_RANK_XP=[0,0];
for(let rank=1;rank<CHARACTER_RANK_CAP;rank++){
 const perRank=rank<10?2:CHARACTER_RANK_COSTS[Math.floor((rank-10)/5)];
 CHARACTER_RANK_XP[rank+1]=CHARACTER_RANK_XP[rank]+perRank*CHARACTER_XP_SCALE;
}

function isCharacterRank(value){
 return Number.isSafeInteger(value)&&value>=1&&value<=CHARACTER_RANK_CAP;
}

function currentCharacterXP(rank,progress){
 const start=CHARACTER_RANK_XP[rank];
 if(rank===CHARACTER_RANK_CAP)return start;
 const perRank=(CHARACTER_RANK_XP[rank+1]-start)/CHARACTER_XP_SCALE;
 return start+perRank*Math.round(progress*100);
}

function characterSongsToRank(rank,progress,target,multiplier){
 const remaining=CHARACTER_RANK_XP[target]-currentCharacterXP(rank,progress);
 return Math.max(0,Math.ceil(remaining/(CHARACTER_XP_SCALE*multiplier)));
}

function characterRankAfterSongs(rank,progress,songs,multiplier){
 const xp=currentCharacterXP(rank,progress)+songs*multiplier*CHARACTER_XP_SCALE;
 while(rank<CHARACTER_RANK_CAP&&xp>=CHARACTER_RANK_XP[rank+1])rank++;
 if(rank===CHARACTER_RANK_CAP)return {rank,progress:null};
 const start=CHARACTER_RANK_XP[rank],cost=CHARACTER_RANK_XP[rank+1]-start;
 return {rank,progress:Math.floor((xp-start)*10000/cost)/100};
}

// CHUNITHM character limit-break Penguin Statue costs (RANK 15 -> 200, every 5 ranks).
// Milestones at 50/100/150 require Rainbow Limit-Break Statues (虹限スタチュウ: 1, 1, 2).
function characterLimitBreakCost120(cap){
 if(cap===50||cap===100)return {regular:0,rainbow:1};
 if(cap===150)return {regular:0,rainbow:2};
 if(cap>=15&&cap<=20)return {regular:1,rainbow:0};
 if(cap>=25&&cap<=45)return {regular:2,rainbow:0};
 if(cap>=55&&cap<=70)return {regular:3,rainbow:0};
 if(cap>=75&&cap<=95)return {regular:4,rainbow:0};
 if(cap>=105&&cap<=120)return {regular:5,rainbow:0};
 if(cap>=125&&cap<=145)return {regular:6,rainbow:0};
 if(cap>=155&&cap<=170)return {regular:7,rainbow:0};
 if(cap>=175&&cap<=195)return {regular:8,rainbow:0};
 return {regular:0,rainbow:0};
}

function characterStatuesToRank120(rank,target){
 if(!isCharacterRank(rank)||!isCharacterRank(target)||target<=rank){
  return {regular:0,normal:0,rainbow:0,mini:0,soul:0,breaks:0,steps:[],currentCap:Math.max(15,Math.ceil(Math.max(1,rank)/5)*5),targetCap:Math.max(15,Math.ceil(Math.max(1,target)/5)*5)};
 }
 const currentCap=Math.max(15,Math.ceil(rank/5)*5);
 const targetCap=Math.max(15,Math.ceil(target/5)*5);
 let regular=0,rainbow=0;
 const steps=[];
 for(let cap=currentCap;cap<targetCap&&cap<CHARACTER_RANK_CAP;cap+=5){
  const cost=characterLimitBreakCost120(cap);
  regular+=cost.regular;
  rainbow+=cost.rainbow;
  steps.push({from:cap,to:cap+5,...cost});
 }
 return {regular,normal:regular,rainbow,mini:regular*5,soul:regular*100,breaks:steps.length,steps,currentCap,targetCap};
}
