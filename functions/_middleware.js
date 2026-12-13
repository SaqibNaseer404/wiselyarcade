// wiselyarcade.com edge middleware:
// 1. 301 www.wiselyarcade.com -> wiselyarcade.com (canonical host)
// 2. Serve /.well-known/security.txt (vulnerability disclosure contact)
// 3. Security headers on every response (HSTS, nosniff, referrer, permissions)
// 4. Link: rel=canonical header on HTML pages
const SECURITY_TXT = [
  'Contact: mailto:saqibnaseer077@gmail.com',
  'Expires: 2027-12-13T00:00:00.000Z',
  'Preferred-Languages: en',
  'Canonical: https://wiselyarcade.com/.well-known/security.txt',
  'Policy: https://wiselyarcade.com/privacy',
  '',
].join('\n');

function addSecurityHeaders(headers) {
  headers.set('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  headers.set('X-Content-Type-Options', 'nosniff');
  headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  headers.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  return headers;
}

export async function onRequest(context) {
  const url = new URL(context.request.url);
  if (url.hostname === 'www.wiselyarcade.com') {
    url.hostname = 'wiselyarcade.com';
    return Response.redirect(url.toString(), 301);
  }
  if (url.pathname === '/.well-known/security.txt') {
    return new Response(SECURITY_TXT, {
      status: 200,
      headers: addSecurityHeaders(new Headers({ 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'public, max-age=86400' })),
    });
  }
  const res = await context.next();
  const headers = addSecurityHeaders(new Headers(res.headers));
  const ct = res.headers.get('content-type') || '';
  if (res.status === 200 && ct.includes('text/html')) {
    headers.set('Link', `<https://wiselyarcade.com${url.pathname}>; rel="canonical"`);
  }
  return new Response(res.body, { status: res.status, statusText: res.statusText, headers });
}
