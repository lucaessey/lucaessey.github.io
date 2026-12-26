import { hash } from 'node:crypto';
import { readFile, writeFile, mkdir, cp, access } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = fileURLToPath(new URL('../', import.meta.url));
const output = path.join(root, 'dist');
const config = JSON.parse(await readFile(path.join(root, 'projects.json'), 'utf8'));
const escape = value => String(value).replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
if (!/^[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,38})$/.test(config.githubUsername)) throw Error('Invalid GitHub username');
if (!/^(?:[a-z0-9-]+\.)+[a-z]{2,}$/.test(config.domain)) throw Error('Domain must be a hostname without a protocol or path');
// GitHub provides the active Pages URL, including the custom domain once configured.
const siteUrl = new URL(process.env.SITE_URL || `https://${config.domain}/`);
if (siteUrl.protocol !== 'https:' || siteUrl.username || siteUrl.password || siteUrl.port ||
    siteUrl.pathname !== '/' || siteUrl.search || siteUrl.hash) {
  throw Error('SITE_URL must be an HTTPS root-site URL without credentials, a port, or a path');
}
if (!Array.isArray(config.projects)) throw Error('projects must be an array');
if (!Array.isArray(config.preserveDirectories)) throw Error('preserveDirectories must be an array');
for (const directory of config.preserveDirectories) {
  if (!/^[a-zA-Z0-9]+(?:-[a-zA-Z0-9]+)*$/.test(directory) || ['src','scripts','assets','dist','docs'].includes(directory)) {
    throw Error(`Invalid preserved directory: ${directory}`);
  }
  // Fail closed: a deployment must never silently erase an existing hosted app.
  await access(path.join(root, directory, 'index.html'));
}
const seen = new Set();
for (const item of config.projects) {
  if (!/^[a-zA-Z0-9]+(?:-[a-zA-Z0-9]+)*$/.test(item.slug)) throw Error(`Invalid slug: ${item.slug}`);
  if (seen.has(item.slug)) throw Error(`Duplicate slug: ${item.slug}`);
  seen.add(item.slug);
  if (!['game', 'project'].includes(item.type)) throw Error(`Invalid type: ${item.type}`);
  if ('featured' in item && typeof item.featured !== 'boolean') throw Error(`Invalid featured flag for ${item.slug}`);
  for (const field of ['title', 'description']) {
    if (typeof item[field] !== 'string' || !item[field].trim()) throw Error(`Missing ${field} for ${item.slug}`);
  }
  if (!/^[a-zA-Z0-9_-]+\.(?:webp|png|jpg|jpeg|svg)$/.test(item.image)) throw Error(`Invalid image: ${item.image}`);
  await access(path.join(root, 'assets', item.image));
}
const cards = config.projects.map(item => {
  const featured = item.featured ? ' featured' : '';
  return `<a class="game-card${featured}" href="/${item.slug}/" data-type="${item.type}" aria-description="${escape(item.description)}">
    <img src="/assets/${item.image}" alt="" width="356" height="356">
    <span class="game-title">${escape(item.title)}</span>
  </a>`;
}).join('\n');
const template = await readFile(path.join(root, 'src', 'index.html'), 'utf8');
// A cached launcher script must match the controls in the current HTML.
async function assetUrl(name) {
  const source = await readFile(path.join(root, 'src', name));
  return `/${name}?v=${hash('sha256', source).slice(0, 12)}`;
}
const values = {
  DOMAIN: siteUrl.hostname, CARDS: cards,
  STYLES_URL: await assetUrl('styles.css'),
  SCRIPT_URL: await assetUrl('app.js')
};
const html = template.replace(/\{\{([A-Z_]+)\}\}/g, (_, key) => {
  if (!(key in values)) throw Error(`Unknown template token: ${key}`);
  return values[key];
});
// Keep the direct-link game out of the launcher, including search and featured cards.
const unlistedGame = /\bgigi\b|cotton[\s-]*candy[\s-]*moon[\s-]*quest/i;
if (unlistedGame.test(html) || unlistedGame.test(await readFile(path.join(root, 'src', 'app.js'), 'utf8'))) {
  throw Error('The /gigi/ game must stay off the homepage. Keep it only in preserveDirectories.');
}
await mkdir(output, {recursive:true});
for (const directory of config.preserveDirectories) {
  await cp(path.join(root, directory), path.join(output, directory), {recursive:true});
}
await cp(path.join(root, 'assets'), path.join(output, 'assets'), {recursive:true});
for (const name of ['styles.css', 'app.js']) await cp(path.join(root, 'src', name), path.join(output, name));
await writeFile(path.join(output, 'index.html'), html);
await writeFile(path.join(output, 'CNAME'), config.domain + '\n');
await writeFile(path.join(output, '.nojekyll'), '');
await writeFile(path.join(output, 'robots.txt'), `User-agent: *\nAllow: /\nSitemap: ${siteUrl.origin}/sitemap.xml\n`);
await writeFile(path.join(output, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>${siteUrl.origin}/</loc></url></urlset>\n`);
await writeFile(path.join(output, '404.html'), `<!doctype html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex"><title>Page not found — Deep Fried Pixels</title><link rel="icon" href="/assets/fries.svg"><link rel="stylesheet" href="/styles.css"></head><body><main class="wrap not-found"><p class="eyebrow">404 · Off the menu</p><h1>THIS ONE'S<br><span>NOT IN THE FRYER.</span></h1><p>That page may have moved, or the address isn't quite right. Head back to the collection and pick something good.</p><a class="button button-primary" href="/#collection">Back to the collection</a></main></body></html>`);
console.log(`Built ${config.projects.length} project cards and preserved ${config.preserveDirectories.length} existing app directories in dist/ for ${siteUrl.origin}/`);
