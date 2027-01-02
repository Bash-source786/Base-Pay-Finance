import { getActiveBasePayDilemmaDate, normalizeBasePayDilemmaDate, getBasePayDilemmaForDate } from '../basepay-dilemma-data.mjs';

const SECURITY_HEADERS = {
  'Strict-Transport-Security': 'max-age=31536000; includeSubDomains',
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
  'Content-Security-Policy': "default-src 'self'; script-src 'self' 'unsafe-inline' https://cdn.jsdelivr.net https://eu-assets.i.posthog.com https://us-assets.i.posthog.com; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com data:; img-src 'self' data: blob:; connect-src 'self' https://vemddzmdagamlvbiorvq.supabase.co wss://vemddzmdagamlvbiorvq.supabase.co https://eu.i.posthog.com https://us.i.posthog.com; worker-src 'self' blob:; manifest-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'; upgrade-insecure-requests"
};

function withSecurityHeaders(response) {
  const headers = new Headers(response.headers);
  for (const [name, value] of Object.entries(SECURITY_HEADERS)) headers.set(name, value);
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers
  });
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, ch => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[ch]));
}

function withDilemmaMetadata(response, url, requested) {
  const activeDate = getActiveBasePayDilemmaDate();
  const date = normalizeBasePayDilemmaDate(requested, activeDate);
  const item = getBasePayDilemmaForDate(date);
  const title = "Daily Money Dilemma: " + item.q + " | BasePay";
  const description = "Vote as a guest on BasePay's daily money dilemma: " + item.q + " Choose an answer and compare the discussion. No account or real money required.";

  return response.text().then(source => {
    const meta = (key, value) => '<meta ' + key + ' content="' + escapeHtml(value) + '">';
    let html = source;
    html = html.replace(/<title>[\s\S]*?<\/title>/i, "<title>" + escapeHtml(title) + "</title>");
    html = html.replace(/<meta property="og:title"[^>]*>/i, meta('property="og:title"', title));
    html = html.replace(/<meta property="og:description"[^>]*>/i, meta('property="og:description"', description));
    html = html.replace(/<meta name="twitter:title"[^>]*>/i, meta('name="twitter:title"', title));
    html = html.replace(/<meta name="twitter:description"[^>]*>/i, meta('name="twitter:description"', description));
    html = html.replace(/<meta property="og:image:alt"[^>]*>/i, meta('property="og:image:alt"', 'Daily Dilemma: ' + item.q));
    html = html.replace(/<meta name="twitter:image:alt"[^>]*>/i, meta('name="twitter:image:alt"', 'Daily Dilemma: ' + item.q));
    const canonical = url.origin + '/?dilemma=' + encodeURIComponent(date);
    html = html.replace(/<meta property="og:url"[^>]*>/i, meta('property="og:url"', canonical));
    html = html.replace(/<link rel="canonical"[^>]*>/i, '<link rel="canonical" href="' + escapeHtml(canonical) + '">');
    const headers = new Headers(response.headers);
    headers.delete("content-length");
    headers.delete("etag");
    headers.delete("content-encoding");
    headers.set("cache-control", "public, max-age=300, s-maxage=300");
    return new Response(html, { status: response.status, statusText: response.statusText, headers });
  });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const response = await env.ASSETS.fetch(request);
    const requested = url.searchParams.get("dilemma");

    if (
      request.method !== "GET" ||
      url.pathname !== "/" ||
      !requested ||
      !/^\d{4}-\d{2}-\d{2}$/.test(requested) ||
      !response.ok ||
      !response.headers.get("content-type")?.includes("text/html")
    ) {
      return withSecurityHeaders(response);
    }

    return withSecurityHeaders(await withDilemmaMetadata(response, url, requested));
  }
};
