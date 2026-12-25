// The files projects supply for their cabinets (/arcade/shots/) are only served to a browser that has
// been through the arcade's door, which leaves a cookie on the way in (arcade/js/main.js).
// The door code is a famous one, so this is a latch and not a lock: it keeps them
// away from crawlers and bare links, and nothing more. The apps themselves stay behind the
// buoy's pass (functions/projects/_middleware.js).
export async function onRequest({ request, next }) {
  const cookie = request.headers.get('Cookie') || '';
  if (!/(?:^|;\s*)qpm_door=open(?:;|$)/.test(cookie)) {
    return new Response('The doors are locked.', { status: 403, headers: { 'Cache-Control': 'no-store' } });
  }
  return next();
}
