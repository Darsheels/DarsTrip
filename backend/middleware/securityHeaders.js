// A small stand-in for the headers `helmet` would set on a JSON API. This only
// serves JSON, so there's no page content to protect; the aim is to stop
// browsers sniffing or framing responses and to stop advertising the stack.
export function securityHeaders(req, res, next) {
  res.set({
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "DENY",
    "Referrer-Policy": "no-referrer",
    "Content-Security-Policy": "default-src 'none'; frame-ancestors 'none'",
  });
  next();
}
