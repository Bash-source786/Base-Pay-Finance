const SECURITY_HEADERS = {
  'Strict-Transport-Security': 'max-age=31536000; includeSubDomains',
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
  'Content-Security-Policy': "default-src 'self'; script-src 'self' 'unsafe-inline' https://cdn.jsdelivr.net https://eu-assets.i.posthog.com https://us-assets.i.posthog.com; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com data:; img-src 'self' data: blob: https:; connect-src 'self' https://*.supabase.co wss://*.supabase.co https://*.i.posthog.com; worker-src 'self' blob:; manifest-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'; upgrade-insecure-requests"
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

const dilemmas = [
  { q: "You get £200 birthday money. Save it or upgrade your phone?", a: "Save", b: "Upgrade" },
  { q: "Trainers drop today. Buy now, pay later — or wait until payday?", a: "Buy now, pay later", b: "Wait" },
  { q: "Your mate swears a crypto coin will double by Friday. £20 in?", a: "Put £20 in", b: "Pass" },
  { q: "Extra Saturday shift or revision before mocks?", a: "Take the shift", b: "Revise" },
  { q: "£50 Christmas money: driving lessons fund or January sales?", a: "Driving lessons", b: "January sales" },
  { q: "Group chat wants a £35 meal. You have £40 for the week.", a: "Go", b: "Suggest somewhere cheaper" },
  { q: "Your first payslip is £86 less than expected. What next?", a: "Check deductions", b: "Assume it is right" },
  { q: "£15 game skin today or £15 towards concert tickets?", a: "Game skin", b: "Concert tickets" },
  { q: "Your savings hit £100. Keep going or celebrate with £20?", a: "Keep saving", b: "Celebrate with £20" },
  { q: "Student finance lands. Big night out or spread it across term?", a: "Big night out", b: "Spread it across term" },
  { q: "Your phone screen cracks. Repair for £90 or replace on contract?", a: "Repair", b: "Replace on contract" },
  { q: "Everyone is buying festival tickets. Emergency fund or FOMO?", a: "Build the fund", b: "Buy the ticket" },
  { q: "You receive an unexpected £100. What is your first move?", a: "Check upcoming costs", b: "Spend it straight away" },
  { q: "A subscription you barely use renews tomorrow. What do you do?", a: "Cancel or review it", b: "Leave it running" }
];

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, ch => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[ch]));
}

function withDilemmaMetadata(response, url, requested) {
  const date = new Date(requested + "T00:00:00Z");
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== requested) return response;

  const day = Math.floor(date.getTime() / 86400000);
  const item = dilemmas[((day % dilemmas.length) + dilemmas.length) % dilemmas.length];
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
    const canonical = url.origin + '/?dilemma=' + encodeURIComponent(requested);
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
