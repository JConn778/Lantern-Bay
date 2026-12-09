// Cloudflare Pages serves static files without byte-range support, and Safari
// (iPhone and Mac) won't play a video unless the server can send parts of it.
// This answers Range requests for .mp4 files under /projects/ with 206 responses.
// It also sends the project's old address to its new one.
// Everything else passes straight through.
const MOVED = { "/projects/utes-cfp": "/projects/playoff-by-committee/" };

export async function onRequest({ request, next }) {
  const url = new URL(request.url);
  for (const [from, to] of Object.entries(MOVED)) {
    if (url.pathname === from || url.pathname.startsWith(from + "/")) {
      return Response.redirect(new URL(to, url).toString(), 301);
    }
  }
  if (!url.pathname.toLowerCase().endsWith(".mp4")) return next();

  const res = await next();
  if (res.status !== 200) return res;

  const headers = new Headers(res.headers);
  headers.set("Accept-Ranges", "bytes");
  headers.delete("Content-Encoding");

  const range = request.headers.get("Range");
  if (!range) return new Response(res.body, { status: 200, headers });

  const buf = await res.arrayBuffer();
  const size = buf.byteLength;
  const m = /^bytes=(\d*)-(\d*)$/.exec(range.trim());

  let start, end;
  if (m && m[1] !== "") {
    start = Number(m[1]);
    end = m[2] === "" ? size - 1 : Math.min(Number(m[2]), size - 1);
  } else if (m && m[2] !== "") {
    start = Math.max(0, size - Number(m[2]));
    end = size - 1;
  }

  if (start === undefined || start > end || start >= size) {
    headers.set("Content-Range", `bytes */${size}`);
    headers.delete("Content-Length");
    return new Response(null, { status: 416, headers });
  }

  headers.set("Content-Range", `bytes ${start}-${end}/${size}`);
  headers.set("Content-Length", String(end - start + 1));
  return new Response(request.method === "HEAD" ? null : buf.slice(start, end + 1), {
    status: 206,
    headers,
  });
}
