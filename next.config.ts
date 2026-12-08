import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // vinext emits the Node.js production entry at dist/standalone/server.js.
  output: "standalone",
  headers: async () => [
    ...['/thanks','/admin/:path*','/api/:path*','/design/:path*','/track/:path*','/signin-with-chatgpt','/signout-with-chatgpt','/chatgpt-auth/:path*'].map(source=>({source,headers:[{key:'X-Robots-Tag',value:'noindex, nofollow, noarchive'}]})),
    // /eventplanners serves the owner's draft images as they are: no-transform keeps the CDN from re-compressing them.
    {source:'/eventplanners/img/:path*',headers:[{key:'Cache-Control',value:'public, max-age=604800, no-transform'}]},
    {
    source: "/(.*)",
    headers: [
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "Content-Security-Policy", value: "object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'" },
      { key: "X-Frame-Options", value: "DENY" },
      { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
      { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
      { key: "X-DNS-Prefetch-Control", value: "off" },
      { key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" },
    ],
  }],
};

export default nextConfig;
