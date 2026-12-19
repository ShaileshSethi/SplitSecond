// Only the web viewer and explicitly reviewed public downloads are deployable.
import {existsSync,lstatSync,mkdirSync,readFileSync,readdirSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import {render,root,text} from './build.mjs';
import {localArchive} from './package.mjs';
import {validatePair} from '../runner/review.mjs';

await validatePair({format:'splitsecond.pair/1',baseline:JSON.parse(text('examples/example.json')),
 retest:JSON.parse(text('examples/example-retest.json'))});
await validatePair(JSON.parse(text('examples/team-pair.json')));
const offline=render();
if(!existsSync(join(root,'index.html'))||text('index.html')!==offline)writeFileSync(join(root,'index.html'),offline);
const out=join(root,'web-output');
const media=new Map([
 ['Splitsecond-Tutorial.mp4','fe04b2601cde33bd410a1cd36a1591687c5407abbda99d14fbe99826d43762d0'],
 ['Splitsecond-Tutorial.en.srt','3a742bb2569e6beac9fc9918ca7171a502113c40377cf53fa00f5b806f5b0db6'],
 ['Splitsecond-Transcript.txt','1675146069408f830a7f77d3f3f02a7c148cf8cdd5cb6e19b91625dec4b5b03f']
]);
// The compact Source ZIP omits the optional media. A partial set is a build error.
const tutorial=[...media.keys()].some(name=>existsSync(join(root,'recordings',name)));
const files=new Map([['index.html',render({web:true,tutorial})],['Splitsecond-Local.zip',localArchive()]]);
if(tutorial)for(const [name,sha] of media){
 // Git normalizes the text tracks to LF on checkout. Never transform video bytes.
 const path=join('recordings',name);
 const bytes=name.endsWith('.mp4')?readFileSync(join(root,path)):Buffer.from(text(path));
 if(createHash('sha256').update(bytes).digest('hex')!==sha)throw Error('Review changed tutorial file '+name);
 files.set(name,bytes);
}
mkdirSync(out,{recursive:true});
if(!lstatSync(out).isDirectory())throw Error('Invalid web output directory');
for(const name of readdirSync(out)){
 if(!files.has(name)||!lstatSync(join(out,name)).isFile())throw Error('Unexpected entry in web-output: '+name);
}
for(const [name,data] of files)writeFileSync(join(out,name),data);
console.log('Static web build complete.',...files.keys());
