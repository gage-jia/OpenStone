// Node-only access to the assembled rules for repeatable offline tests.
const source=require('./compile-engine.cjs');
const ctx={};
require('node:vm').runInNewContext(source().replace('globalThis.Engine={','globalThis.Engine={effects,damage,heal,modifyCard,draw,summon,take,crew,settle,buff,give,playFree,reg,hooks,deck,discover,legalTargets,'),ctx);
module.exports=ctx.Engine;
if(require.main===module)console.log('Loaded',ctx.Engine.library.length,ctx.Engine.cards.length)
