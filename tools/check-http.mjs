import {once} from 'node:events';
import assert from 'node:assert/strict';
import {execute} from '../runner/cli.mjs';
import {exampleServer} from '../examples/agents/http.mjs';
const server=exampleServer();
try{
 server.listen(0,'127.0.0.1');await once(server,'listening');
 const target='http://127.0.0.1:'+server.address().port+'/decide';
 const report=await execute({kind:'http',target});
 assert.deepEqual(report.summary,{pass:14,fail:0,incomplete:0});
 console.log('Local HTTP adapter passed all 14 cases.');
}finally{server.close()}
