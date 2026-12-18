import {spawnSync} from 'node:child_process';
import {readdirSync} from 'node:fs';
import {resolve} from 'node:path';
import {root} from './build.mjs';
const tests=readdirSync(resolve(root,'tests')).filter(f=>f.endsWith('.test.mjs')).sort();
if(!tests.length) throw Error('No tests found');
const result=spawnSync(process.execPath,['--test',...tests.map(f=>'tests/'+f)],{cwd:root,stdio:'inherit'});
if(result.error)throw result.error;
process.exitCode=result.status??1;
