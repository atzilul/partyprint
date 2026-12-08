import {readFile} from 'fs/promises';
import {join} from 'path';

/**
 * /eventplanners/img/<name>: the images of the /eventplanners page, exactly as in the owner's
 * draft. Served by the app rather than as static files so the response can carry no-transform:
 * Hostinger's CDN re-compresses static JPEG and PNG files, which softened the draft's line art.
 */
const TYPES:Record<string,string>={jpg:'image/jpeg',png:'image/png',webp:'image/webp'};

export async function GET(_request:Request,{params}:{params:Promise<{name:string}>}){
 const {name}=await params;
 const match=/^([a-z0-9_]+)\.(jpg|png|webp)$/.exec(name);
 if(!match)return new Response(null,{status:404});
 try{
  const body=await readFile(join(process.cwd(),'static-pages','eventplanners-img',name));
  return new Response(new Uint8Array(body),{headers:{
   'content-type':TYPES[match[2]],
   'cache-control':'public, max-age=604800, no-transform',
   'x-robots-tag':'noindex, nofollow',
  }});
 }catch{
  return new Response(null,{status:404});
 }
}
