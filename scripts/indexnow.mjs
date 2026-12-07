// Tells Bing (and other IndexNow search engines: Yandex, Seznam, Naver) about every page on the live site.
// Run: node scripts/indexnow.mjs   (needs Node 18+). Runs by itself after each deploy, see .github/workflows/indexnow.yml.
// The key below must match the file public/<key>.txt, which proves we own the site.
const KEY = "d77a11673d62758ea4e959aa6912277d";
const HOST = "snugpackaging.com";
const SITE = `https://${HOST}`;

const keyRes = await fetch(`${SITE}/${KEY}.txt`);
if (!keyRes.ok || (await keyRes.text()).trim() !== KEY) {
  console.error(`Key file ${SITE}/${KEY}.txt is not live yet (status ${keyRes.status}). Deploy the site first.`);
  process.exit(1);
}

const sitemap = await (await fetch(`${SITE}/sitemap.xml`)).text();
const urls = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].trim());
if (!urls.length) {
  console.error("No URLs found in the sitemap.");
  process.exit(1);
}

const res = await fetch("https://api.indexnow.org/indexnow", {
  method: "POST",
  headers: { "Content-Type": "application/json; charset=utf-8" },
  body: JSON.stringify({ host: HOST, key: KEY, keyLocation: `${SITE}/${KEY}.txt`, urlList: urls }),
});
// 200 = received, 202 = received and key check pending. Anything else is a problem.
console.log(`Sent ${urls.length} URLs to IndexNow: HTTP ${res.status} ${await res.text()}`);
if (res.status !== 200 && res.status !== 202) process.exit(1);
