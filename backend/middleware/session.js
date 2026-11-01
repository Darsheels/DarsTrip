// The frontend (src/api.js) sends a random UUID in X-Session-ID on every
// request. With no accounts yet, that id is what a saved trip belongs to.
const SESSION_ID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function requireSession(req, res, next) {
  const sessionId = req.get("X-Session-ID");

  if (!SESSION_ID_PATTERN.test(sessionId ?? "")) {
    return res
      .status(400)
      .json({ error: "Missing or invalid X-Session-ID header" });
  }

  req.sessionId = sessionId.toLowerCase();
  next();
}
