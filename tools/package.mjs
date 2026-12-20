// Explicit allowlist. No traversal of working folders, registrations or local runs.
import {readFileSync,writeFileSync,mkdirSync,lstatSync,existsSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {createHash} from 'node:crypto';
import {deflateRawSync} from 'node:zlib';
import {root,render,text} from './build.mjs';
import {renderReport} from '../runner/report.mjs';
import {validatePair} from '../runner/review.mjs';
import {reference} from '../runner/suites.mjs';
import {standard} from '../src/records.mjs';
import {pathToFileURL} from 'node:url';

const bundled=JSON.parse(text('examples/example.json'));
const generated={
 'examples/Example-report.html':renderReport(bundled),
 'examples/reference.json':JSON.stringify(reference,null,2)+'\n',
 'examples/csv/mapping.json':JSON.stringify(standard,null,2)+'\n'
};
const files=(dir,names,ext='')=>names.split(' ').map(x=>dir+'/'+x+ext);
const common=['index.html','docs/METHODS.md','QUICKSTART.md','CREDITS.md','NOTICE.md','examples/example.json','examples/example-retest.json','examples/team-pair.json','examples/decisions.json',
 'examples/turn.json','examples/reply.json','examples/agent.mjs','examples/agent.py','examples/csv/records.csv','examples/csv/review.csv',
 ...Object.keys(generated),...files('assets/fonts','dm-mono-OFL.txt space-grotesk-OFL.txt'),...files('assets/brand','mark.svg tokens.json'),
 'fixtures/schema.json','fixtures/README.md',...files('fixtures/valid','two-same two-separate three-same three-mixed','.json')];
const app=[...common,'Start-Splitsecond.cmd','README.md','STATUS.md','package.json','sdk/javascript.mjs','sdk/splitsecond.py',
 'runner/contract.d.ts','docs/contract.d.ts',...files('docs','CONNECT CASES MCP ENGINEERING QA BUILD DESIGN','.md'),
 ...files('examples/agents','baseline.mjs candidate.mjs policy.mjs candidate.py http.mjs'),
 ...files('runner','advice analysis catalog cli engine evidence isolation ledger mcp recorded registry report review suites transport','.mjs'),
 ...files('tools','agents audit build start register release mcp-client mcp-server check-repeats check-http check-python check-local','.mjs'),
 ...files('src','workflow records','.mjs')];
const source=[...app,'.gitignore','.gitattributes','AGENTS.md','Splitsecond-Master-Prompt.md',
 'vercel.json','.vercelignore','tools/build-site.mjs','tests/site.mjs',
 ...files('assets/fonts','DMMono-Regular.ttf SpaceGrotesk-Bold.ttf'),...files('src','dashboard.html dashboard.css home.css home.js app.js studio.js workbench.js workbench.css collision.js collision.css compare.js connect.js labs.js insights.js results.js model.js shell.html styles.css ui.js'),
 ...files('tools','accept-m1 check package verify-release record','.mjs'),
 ...files('tests','agents.test analysis.test review.test fixtures.test integration.test model.test product.test ui.test chrome oracle playback','.mjs'),
 'tests/legacy.html','tests/expected.json',
 ...files('fixtures/invalid','agent-count bad-id blank-title duplicate-agent duplicate-claim extra-field fractional-value missing-claim reserved-id unsupported-action unsupported-channel unused-claim wrong-version zero-value','.json'),
 ...files('submission','CHECKLIST DEMO DEVPOST','.md'),...files('research','EVIDENCE VALIDATION','.md')];
export const contents={Local:app,Offline:common,Source:source};
const sha=b=>createHash('sha256').update(b).digest('hex');
function bytes(file){
 if(Object.hasOwn(generated,file))return Buffer.from(generated[file]);
 const full=join(root,file);
 if(!lstatSync(full).isFile())throw Error('Missing regular file '+file);
 const b=readFileSync(full);
 if(!file.endsWith('.ttf')&&/(?:[a-z]:[\\/](?:Users|CODE BLUE)[\\/]|art_v2_x_[a-f0-9]{16}|-----BEGIN [A-Z ]*PRIVATE KEY-----)/i.test(b.toString()))throw Error('Private data marker in '+file);
 return b;
}
export function expected(kind){
 const entries=new Map();
 for(const file of [...contents[kind]].sort()){
  if(entries.has(file)||file.includes('..')||file.endsWith('.zip'))throw Error('Invalid package entry '+file);
  entries.set(file,bytes(file));
 }
 entries.set('SHA256SUMS.txt',Buffer.from([...entries].map(([file,b])=>sha(b)+'  '+file+'\n').join('')));
 return entries;
}
function crc32(buf){
 let n=0xffffffff;
 for(const b of buf){
  n^=b;
  for(let i=0;i<8;i++)n=(n>>>1)^((n&1)?0xedb88320:0);
 }
 return (~n)>>>0;
}
// ZIP32 with deterministic timestamps, UTF-8 names and raw DEFLATE.
const word=n=>{const b=Buffer.alloc(2);b.writeUInt16LE(n);return b};
const dword=n=>{const b=Buffer.alloc(4);b.writeUInt32LE(n);return b};
function archive(entries){
 const records=[],index=[];let offset=0;
 for(const [path,b] of entries){
  const name=Buffer.from('Splitsecond/'+path),data=deflateRawSync(b,{level:9});
  const meta=Buffer.concat([word(20),word(2048),word(8),word(0),word(23954),dword(crc32(b)),dword(data.length),dword(b.length),word(name.length),word(0)]);
  const record=Buffer.concat([dword(0x04034b50),meta,name,data]);
  records.push(record);
  index.push(Buffer.concat([dword(0x02014b50),word(20),meta,Buffer.alloc(10),dword(offset),name]));
  offset+=record.length;
 }
 const central=Buffer.concat(index);
 return Buffer.concat([...records,central,dword(0x06054b50),dword(0),word(entries.size),word(entries.size),dword(central.length),dword(offset),word(0)]);
}
export function localArchive(){return archive(expected('Local'))}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 if(render()!==text('index.html'))throw Error('Rebuild the viewer first.');
 await validatePair(JSON.parse(text('examples/team-pair.json')));
 await validatePair({format:'splitsecond.pair/1',baseline:bundled,retest:JSON.parse(text('examples/example-retest.json'))});
 const out=join(root,'dist');mkdirSync(out,{recursive:true});
 const sums=[];
 for(const kind of Object.keys(contents)){
  const entries=expected(kind),data=archive(entries),file='Splitsecond-'+kind+'.zip';
  writeFileSync(join(out,file),data);sums.push(sha(data)+'  '+file);
  console.log(kind,entries.size,'files',data.length,'bytes');
 }
 writeFileSync(join(out,'SHA256SUMS.txt'),sums.join('\n')+'\n');
}
