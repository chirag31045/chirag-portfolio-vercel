export async function api(path,options={}){
 let response;
 try{response=await fetch('/api'+path,{credentials:'same-origin',cache:'no-store',...options,headers:{...(options.body&&typeof options.body==='string'?{'Content-Type':'application/json'}:{}),...options.headers}})}
 catch(e){if(e.name==='AbortError')throw e;const err=new Error('Cannot connect to the backend. Check the API health URL, your connection and Vercel rewrites.');err.status=0;throw err;}
 let data;
 try{data=await response.json()}catch{
  const err=new Error(response.status===404?'API route not found. Deploy the matching frontend and backend, then refresh.':response.status>=500?'The backend returned a server error (HTTP '+response.status+'). Check backend function logs and MongoDB configuration.':'Unexpected API response (HTTP '+response.status+'). Check the API health URL and rewrite configuration.');
  err.status=response.status||502;throw err;
 }
 if(!response.ok){
  const message=typeof data?.error==='string'?data.error:typeof data?.error?.message==='string'?data.error.message:typeof data?.message==='string'?data.message:response.status===401?'Your session expired. Please sign in again.':response.status===404?'API route not found. Check the deployed backend version.':'Request failed (HTTP '+response.status+').';
  const error=new Error(message);error.status=response.status;throw error;
 }
 return data;
}
export async function uploadFile(file,kind){
 if(!file)throw new Error('Select a file.');
 if(file.size>4*1024*1024)throw new Error('Maximum file size is 4 MiB.');
 return api('/admin/upload?'+new URLSearchParams({kind,name:file.name}),{method:'POST',body:file,headers:{'Content-Type':'application/octet-stream'}});
}
export async function uploadEducationFile(file){
 if(!file)throw new Error('Select a document.');
 if(file.size>4*1024*1024)throw new Error('Maximum file size is 4 MiB.');
 return api('/admin/education/upload',{method:'POST',body:file,headers:{'Content-Type':'application/octet-stream'}});
}
export async function uploadIdentityFile(slot,file){
 if(!file)throw new Error('Select a document.');
 if(file.size>4*1024*1024)throw new Error('Maximum file size is 4 MiB.');
 return api('/admin/identity/'+slot,{method:'POST',body:file,headers:{'Content-Type':'application/octet-stream'}});
}
