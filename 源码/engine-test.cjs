// Season 37.2.2. Optional arguments are game count and seed offset.
const {execFileSync}=require('node:child_process');
for(const name of ['exp-units','exp-units-rules','exp-casts','exp-casts-rules','exp-features','exp-assembly','exp-targets','exp-highlight','exp-token-faces','exp-active-text','exp-matches']){
 console.log('Running',name);
 execFileSync(process.execPath,['qa/'+name+'.cjs',...(name==='exp-matches'?process.argv.slice(2):[])],{stdio:'inherit',cwd:__dirname});
}
