// Vercel Node.js Function. No server.listen() here.
// A warm function instance reuses its MongoDB connection.
import { connectDatabase } from '../config/database.js';
import { config } from '../config/env.js';
import { handleRequest } from '../handler.js';
import { json } from '../middleware/http.js';

let database;
function getDatabase(){
 if(!database) database=connectDatabase().catch(error=>{database=undefined;throw error;});
 return database;
}
export default async function handler(req,res){
 try{
   if(config.vercel&&config.provider!=='mongodb'){
      return json(res,503,{error:'Vercel requires DB_PROVIDER=mongodb and MONGODB_URI.'});
   }
   const db=await getDatabase();
   return await handleRequest(db,req,res);
 }catch(e){
   console.error('Database connection failed:',e.name);
   if(!res.headersSent)return json(res,503,{error:'Database unavailable. Check MongoDB configuration and cluster access.'});
   return res.end();
 }
}
