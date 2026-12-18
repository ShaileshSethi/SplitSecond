// Optional, operator-provisioned Docker Engine. Never select a remote context.
import {spawn,execFile,spawnSync} from 'node:child_process';
import {randomUUID} from 'node:crypto';
import {promisify} from 'node:util';
import {extname} from 'node:path';
import {setTimeout as wait} from 'node:timers/promises';
const host=['--host',process.platform==='win32'?'npipe:////./pipe/docker_engine':'unix:///var/run/docker.sock'];
export function requireImage(image){
 if(!/^sha256:[0-9a-f]{64}$/.test(image))throw Error('Use a complete local image ID.');
 const check=spawnSync('docker',[...host,'image','inspect','--format','{{.Id}}',image],{
  windowsHide:true,timeout:4000,maxBuffer:4096,encoding:'utf8',env:{PATH:process.env.PATH,SystemRoot:process.env.SystemRoot}
 });
 if(check.status!==0||check.stdout.trim()!==image)throw Error('Isolation unavailable. An operator-provisioned local Docker engine and matching image are required. Nothing was launched.');
}
export function isolated(image,path,kind,env){
 if(!/^sha256:[a-f0-9]{64}$/.test(image)||path.includes(','))throw Error('Invalid isolation settings.');
 const name='ss-'+randomUUID(),entry='/agent'+extname(path);
 const opts={env,windowsHide:true,timeout:3000,maxBuffer:128*1024};
 const docker=(...args)=>promisify(execFile)('docker',[...host,...args],opts);
 const child=spawn('docker',[...host,'run','--pull=never','--name',name,'--rm','--network=none','--read-only',
  '--cap-drop=ALL','--security-opt=no-new-privileges','--memory=512m','--pids-limit=64','--cpus=1','--user=65534:65534',
  '--mount','type=bind,src='+path+',dst='+entry+',readonly','--tmpfs=/tmp:rw,noexec,nosuid,size=32m',
  '-e','SPLITSECOND_TEST=1','--entrypoint',kind==='js'?'node':'python3','-i',image,...(kind==='js'?[]:['-Bu']),entry],
  {env,windowsHide:true,stdio:['pipe','pipe','ignore']});
 let stopped=false;
 const stop=()=>{stopped=true;docker('rm','-f',name).catch(()=>{})};
 const ready=(async()=>{
  for(let i=0;i<30&&!stopped;i++){
   await wait(100);
   const data=await docker('inspect',name).catch(()=>null);
   if(!data)continue;
   const [box]=JSON.parse(data.stdout),h=box.HostConfig;
   if(box.Image!==image||!h.ReadonlyRootfs||h.NetworkMode!=='none'||box.Mounts.length!==1||
     box.Mounts[0].RW||box.Mounts[0].Destination!==entry||box.Config.User!=='65534:65534')throw Error('Isolation unavailable');
   if(box.State.Running)return;
  }
  throw Error('Isolation unavailable');
 })();
 return {child,ready,stop};
}
