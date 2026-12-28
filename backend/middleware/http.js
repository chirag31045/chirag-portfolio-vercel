export class HttpError extends Error { constructor(status,message){super(message);this.status=status;} }
export function json(res,status,data){
 res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});
 res.end(JSON.stringify(data));
}
export async function readBytes(req,limit){
 const chunks=[];let size=0;
 if(Number(req.headers['content-length'])>limit) throw new HttpError(413,'File or request is too large.');
 if(typeof req[Symbol.asyncIterator]==='function'){for await(const chunk of req){const b=Buffer.isBuffer(chunk)?chunk:Buffer.from(chunk);size+=b.length;if(size>limit)throw new HttpError(413,'File or request is too large.');chunks.push(b);}}
 // Normally the IncomingMessage stream is available. Some function adapters
 // expose a previously parsed body instead; honor the same size limit.
 if(!size&&req.body!==undefined){
   let b=req.body;
   if(!Buffer.isBuffer(b)){
      if(typeof b==='string')b=Buffer.from(b,'utf8');
      else if(b instanceof Uint8Array)b=Buffer.from(b);
      else if(b&&typeof b==='object'&&String(req.headers['content-type']).includes('application/json'))b=Buffer.from(JSON.stringify(b));
      else b=Buffer.alloc(0);
   }
   if(b.length>limit)throw new HttpError(413,'File or request is too large.');
   return b;
 }
 return Buffer.concat(chunks);
}
export async function body(req,limit=1000000){
 try {return JSON.parse((await readBytes(req,limit)).toString('utf8'));}
 catch(e){if(e instanceof HttpError)throw e;throw new HttpError(400,'Invalid JSON.');}
}
