// A tiny news relay that runs on Netlify (free). Browsers aren't allowed to read news feeds
// straight from other sites, so the app asks this relay, which fetches the feed and passes it back.
// It only fetches from the news sites the app uses.
const ALLOWED = ["www.bing.com", "news.google.com", "www.goodnewsnetwork.org", "www.positive.news", "reasonstobecheerful.world"];

export default async (req) => {
  const target = new URL(req.url).searchParams.get("url") || "";
  let host = "";
  try { host = new URL(target).hostname; } catch {}
  if (!ALLOWED.includes(host)) return new Response("Not allowed", { status: 400 });

  try {
    const r = await fetch(target, { headers: { "User-Agent": "Mozilla/5.0 (compatible; MyDayApp/1.0)" } });
    if (!r.ok) return new Response("Feed error", { status: 502 });
    return new Response(await r.text(), {
      headers: {
        "Content-Type": "application/xml; charset=utf-8",
        // let Netlify keep a copy for 15 minutes so the feeds load fast
        "Netlify-CDN-Cache-Control": "public, s-maxage=900, stale-while-revalidate=3600",
        "Cache-Control": "public, max-age=300"
      }
    });
  } catch {
    return new Response("Feed error", { status: 502 });
  }
};
