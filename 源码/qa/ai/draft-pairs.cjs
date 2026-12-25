'use strict';
const assert=require('node:assert/strict');
// Distinct deterministic substreams for the two drafts, the game and role assignment.
function mix(k){
 let x=k>>>0;
 x=Math.imul(x^(x>>>16),0x7feb352d);
 x=Math.imul(x^(x>>>15),0x846ca68b);
 return (x^(x>>>16))>>>0;
}
function roles(E,i){
 // Every block of 44 games per agent covers each job and style once on
 // the play and once with the coin. Shuffle the matchup for each block.
 const block=Math.floor(i/44),slots=Array.from({length:44},(_,i)=>i);
 let seed=mix(0x40000000+block);
 for(let j=43;j>=1;j--){
   seed=(Math.imul(seed,1664525)+1013904223)>>>0;
   const t=Math.floor(seed/4294967296*(j+1));
   [slots[j],slots[t]]=[slots[t],slots[j]];
 }
 const index=i%44,first=mix(i*4+3)%2;
 const role=first?[slots[index],index]:[index,slots[index]];
 return {jobs:role.map(r=>E.jobs[r%11]),styles:role.map(r=>r%4),first,draftSeeds:[mix(i*4),mix(i*4+1)],battleSeed:mix(i*4+2)};
}
function draft(ref,E,useNew,style,job,seed){
 const r={seed},fn=useNew?ref.E.rivalDeck:ref.E.deck;
 assert.equal(typeof fn,'function','Missing rivalDeck for candidate');
 const {deck,calls}=ref.observe(()=>fn(style,r,job));
 const built=[];
 assert.equal(deck.length,30);
 for(const c of calls){
   assert.deepEqual(c.deck,built);assert.equal(c.job,job);
   // Validate the observed offers against an independent execution of the original rules.
   const rand={seed:c.seed};
   assert.deepEqual(c.ids,E.offer(built,rand,job));assert.equal(rand.seed,c.after);
   assert.equal(new Set(c.ids).size,3);
   const chosen=deck[built.length];
   assert(c.ids.includes(chosen),'Picked a card outside the offer');
   if(!built.length)built.push(...E.bundle(chosen,job));else built.push(chosen);
 }
 assert.equal(calls[0].seed,seed);assert.deepEqual(built,deck);
 assert(E.runes(deck).reduce((a,b)=>a+b,0)<=3);
 for(const id of deck)assert(E.card(id).playable);
 return {deck,calls};
}
function fullPair(refs,i,same){
 const E=refs[0].E,config=roles(E,i),{styles,jobs,first,battleSeed,draftSeeds}=config;
 const seats=[0,1].map(k=>{
  const [base,newer]=refs.map((ref,v)=>draft(ref,E,!same&&v,styles[k],jobs[k],draftSeeds[k]));
  if(same)assert.deepEqual(base,newer);
  assert.deepEqual(base.calls[0],newer.calls[0]);
  const shared=base.calls.filter((r,j)=>JSON.stringify(r.ids)===JSON.stringify(newer.calls[j]?.ids)).length;
  return {decks:[base.deck,newer.deck],picks:[base.calls.length,newer.calls.length],shared};
 });
 const hands=[];
 const setups=[0,1].map(modelSide=>{
  const decks=seats.map((seat,k)=>seat.decks[+(k===modelSide)]);
  const state=E.create(...decks,{job:jobs[0],enemyJob:jobs[1],style:styles[1],seed:battleSeed,first});
  assert.equal(state.first,first);
  for(const k of [0,1]){
   const p=state.p[k];
   assert.equal(p.job,jobs[k]);assert.equal(p.hand.length,k===first?3:4);
   assert.deepEqual(E.opening(p),refs[+(k===modelSide)].E.opening(p));
  }
  hands.push(state.p.map(p=>p.hand.length));
  assert(E.mulligan(state,E.opening(state.p[0])));
  return {state,styles,jobs};
 });
 assert.deepEqual(hands[0],hands[1]);
 if(same)assert.deepEqual(setups[0],setups[1]);
 return {jobs,styles,setups,draft:{first,battleSeed,draftSeeds,seats,hands:hands[0]}};
}
module.exports={fullPair};
