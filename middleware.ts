import {NextResponse,type NextRequest} from 'next/server';

const privatePrefixes=['/thanks','/admin','/api','/track','/design','/signin-with-chatgpt','/signout-with-chatgpt','/chatgpt-auth'];
// Canonical production redirects preserve campaign attribution. The managed
// preview receives noindex when this source is eventually deployed there.
// Pages whose address changed; the old address keeps working for links already shared or indexed.
const RENAMED:Record<string,string>={'/work/החתן-והחברה-בפוסטר-אחד':'/work/החתן-והחבר׳ה-בפוסטר-אחד'};
export function middleware(request:NextRequest){
 const host=(request.headers.get('host')||request.nextUrl.hostname).toLowerCase().replace(/:\d+$/,'');
 let response;
 if(host==='www.partyprint.co.il'){
  const destination=new URL('https://partyprint.co.il');
  destination.pathname=request.nextUrl.pathname;
  destination.search=request.nextUrl.search;
  response=NextResponse.redirect(destination,308);
 }else if(RENAMED[decodeURIComponent(request.nextUrl.pathname)]){
  const destination=request.nextUrl.clone();destination.pathname=RENAMED[decodeURIComponent(request.nextUrl.pathname)];
  response=NextResponse.redirect(destination,308);
 }else response=NextResponse.next();
 const privatePath=privatePrefixes.some(prefix=>request.nextUrl.pathname===prefix||request.nextUrl.pathname.startsWith(prefix+'/'));
 if(privatePath||host==='partyprint-ai.atzilul.chatgpt.site')response.headers.set('X-Robots-Tag','noindex, nofollow, noarchive');
 return response;
}
export const config={matcher:'/:path*'};
