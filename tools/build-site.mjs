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
 ['Splitsecond-Tutorial.mp4','29ce0b8d2e178979c9fa9eaccb8a3acddadefa9329ea91d3fcb5de1030af8497'],
 ['Splitsecond-Tutorial.en.srt','11001ec01d550d5650b3c5dfec89242a311f43fdee684c4e72fc6741d7b4da01'],
 ['Splitsecond-Transcript.txt','46aebfb1825e0ded5704a31068c61428decced4596e235f30003fa4b898dd250']
]);
// The compact Source ZIP omits the optional media. A partial set is a build error.
// Store the recording in binary parts. Only the byte-identical assembled MP4 is served.
const parts=Array.from({length:6},(_,i)=>join(root,'recordings','Splitsecond-Tutorial.mp4.00'+(i+1)));
const tutorial=parts.some(file=>existsSync(file))||[...media.keys()].some(name=>existsSync(join(root,'recordings',name)));
const files=new Map([['index.html',render({web:true,tutorial})],['Splitsecond-Local.zip',localArchive()]]);
if(tutorial)for(const [name,sha] of media){
 // Git normalizes the text tracks to LF on checkout. Never transform video bytes.
 const path=join('recordings',name);
 const bytes=name.endsWith('.mp4')?Buffer.concat(parts.map(file=>readFileSync(file))):Buffer.from(text(path));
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
