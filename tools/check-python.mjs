import {execute} from '../runner/cli.mjs';
import {root} from './build.mjs';
import {join} from 'node:path';
import assert from 'node:assert/strict';
const result=await execute({kind:'python',target:join(root,'examples/agents/candidate.py'),python:process.argv[2]});
assert.deepEqual(result.summary,{pass:14,fail:0,incomplete:0},'Check Python 3.10+ or pass the path to its executable as the first argument.');
console.log('Python adapter passed all 14 cases.');
