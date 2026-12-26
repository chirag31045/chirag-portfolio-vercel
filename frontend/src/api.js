export async function api(path,options={}){
 const response=await fetch('/api'+path,{credentials:'same-origin',...options,headers:{...(options.body&&typeof options.body==='string'?{'Content-Type':'application/json'}:{}),...options.headers}});
 let data;try{data=await response.json();}catch{throw new Error('Backend is not reachable. Check the API health URL and Vercel rewrite configuration.');}
 if(!response.ok){const error=new Error(data.error||'Request failed');error.status=response.status;throw error;}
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
