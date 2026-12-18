import {chrome,output} from './chrome.mjs';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
import {mkdirSync} from 'node:fs';
mkdirSync(output,{recursive:true});
const b=await chrome();
try{
 await b.size(1440,1010);
 await b.send('Page.navigate',{url:pathToFileURL('recordings/Splitsecond-showcase.webm').href});
 await b.wait('document.querySelector("video")?.readyState>=2');
 await b.js('var v=document.querySelector("video");v.muted=true;v.controls=false;v.playbackRate=8;v.play()');
 for(const t of [11,37,70,93,105,114,121]){
  await b.wait('v.currentTime>='+t);
  await b.js('v.pause()');await b.shot('video-'+t);await b.js('v.play()');
 }
 await b.wait('v.ended');
 const end=await b.js('[v.currentTime,v.videoWidth,v.videoHeight]');
 console.log('Decoded through end',end);assert(end[0]>=120&&end[0]<=150);
}finally{await b.close()}
