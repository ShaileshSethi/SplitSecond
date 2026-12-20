import {readFileSync,writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';
export const root=fileURLToPath(new URL('../',import.meta.url));
export function text(file){return readFileSync(resolve(root,file),'utf8').replace(/\r\n/g,'\n')}
// Only these browser-safe, named exports and static imports are linked into file mode.
function bundle(){
 const modules=['catalog','suites','analysis','ledger','evidence','review','advice','recorded','report','workflow','records'];
 return modules.map(name=>{
  const code=text((['workflow','records'].includes(name)?'src/':'runner/')+name+'.mjs');
  const exports=[...code.matchAll(/^export (?:async )?(?:function|const) (\w+)/gm)].map(m=>m[1]);
  const js=code.replace(/^import (\{[^}]+\}) from '[^']*\/(\w+)\.mjs';/gm,'const $1=modules.$2;').replace(/^export /gm,'');
  if(/^import /m.test(js))throw Error('Unexpected import in '+name);
  return 'modules.'+name+'=(()=>{\n'+js+'\nreturn {'+exports.join(',')+'};})();';
 }).join('\n');
}
export function render({web=false,tutorial=false}={}){
 const font=name=>readFileSync(resolve(root,'assets/fonts',name+'.ttf')).toString('base64');
 const json=f=>JSON.parse(text(f));
 const files={team:json('examples/team-pair.json'),example:json('examples/example.json'),exampleRetest:json('examples/example-retest.json'),mark:text('assets/brand/mark.svg'),
  scenarios:['two-same','three-same','two-separate','three-mixed'].map(n=>json('fixtures/valid/'+n+'.json')),
  downloads:Object.fromEntries(['agent.mjs','agent.py','csv/records.csv','csv/review.csv','turn.json','reply.json','decisions.json'].map(f=>[f.split('/').at(-1),text('examples/'+f)]))};
 if(web)Object.assign(files,{web:true,tutorial});
 const scripts=['app','studio','insights','workbench','compare','results','connect','labs','collision'].map(x=>text('src/'+x+'.js'));
 if(web)scripts.push(text('src/home.js'));
 const handlers=new Set();
 for(const code of scripts)for(const [,name] of code.matchAll(/\b((?:on|change)\.\w+)\s*=(?!=)/g)){
  if(handlers.has(name))throw Error('Duplicate UI action '+name);
  handlers.add(name);
 }
 const parts={CSS:text('src/dashboard.css')+'\n'+text('src/workbench.css')+'\n'+text('src/collision.css')+(web?'\n'+text('src/home.css'):''),FONT1:font('SpaceGrotesk-Bold'),FONT2:font('DMMono-Regular'),
  UI:['const modules={},assets='+JSON.stringify(files).replaceAll('<','\\u003c')+';',bundle(),...scripts,'startWorkspace();'].join('\n'),
  OFL:['space-grotesk','dm-mono'].map(f=>text('assets/fonts/'+f+'-OFL.txt')).join('\n')};
 let page=text('src/dashboard.html');
 if(web)page=page.replace('<title>', '<meta name="description" content="Test AI support agents on simulated claims. Replay a double refund, review the fix and check the same cases offline.">\n<title>');
 if(web&&tutorial)page=page.replace("default-src 'none';","default-src 'none'; media-src 'self';");
 for(const [name,content] of Object.entries(parts)){
  const key='__'+name+'__';
  if(page.split(key).length!==2)throw Error('Expected one '+key+' marker');
  page=page.replace(key,()=>content);
 }
 return page;
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 writeFileSync(resolve(root,'index.html'),render());
 console.log('Regenerated index.html from src and assets.');
}
