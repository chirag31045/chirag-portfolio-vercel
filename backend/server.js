import { createServer } from 'node:http';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { config } from './config/env.js';
import { connectDatabase } from './config/database.js';
import { handleRequest } from './handler.js';

export function makeServer(db){return createServer((req,res)=>handleRequest(db,req,res));}

if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const db=await connectDatabase();
 const server=makeServer(db).listen(config.port,()=>console.log('Portfolio backend ready: http://localhost:'+config.port+' ('+config.provider+')'));
 for(const signal of ['SIGINT','SIGTERM'])process.on(signal,()=>server.close(async()=>{await db.close();process.exit(0);}));
}
