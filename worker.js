
const SITE_ORIGIN = "https://shamimvip649-stack.github.io";

function json(data, status = 200, origin = "") {
  const headers = {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store"
  };

  if (origin === SITE_ORIGIN) {
    headers["Access-Control-Allow-Origin"] = SITE_ORIGIN;
  }

  return new Response(JSON.stringify(data), { status, headers });
}

export default {
  async fetch(request) {
    const origin = request.headers.get("Origin") || "";

    if (origin && origin !== SITE_ORIGIN) {
      return json({ success: false, error: "Origin not allowed" }, 403);
    }

    if (request.method === "OPTIONS") {
      return new Response(null, {
        status: 204,
        headers: {
          "Access-Control-Allow-Origin": SITE_ORIGIN,
          "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
          "Access-Control-Allow-Headers": "Content-Type",
          "Access-Control-Max-Age": "86400"
        }
      });
    }

    const url = new URL(request.url);

    if (url.pathname === "/api/health" && request.method === "GET") {
      return json({
        success: true,
        service: "FF TopUp BD MY",
        status: "running",
        automaticTopup: false
      }, 200, origin);
    }

    if (url.pathname === "/api/topup" && request.method === "POST") {
      return json({
        success: false,
        message: "Automatic top-up is disabled. No order was sent."
      }, 503, origin);
    }

    return json({ success: false, error: "Not found" }, 404, origin);
  }
};
