/**
 * Importe le dossier ../contenu (partagé avec le prototype WordPress)
 * dans les collections Astro éditables par Sveltia CMS.
 *
 * Usage : npm run import-contenu
 *  - images  -> src/assets/images (redimensionnées à 1600 px max, optimisées ensuite par Astro)
 *  - réglages -> src/content/reglages/{site,accueil}.json
 *  - pages    -> src/content/pages/*.md
 *  - articles -> src/content/articles/*.md
 *  - événements -> src/content/evenements/*.md
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import TurndownService from 'turndown';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const src = path.resolve(root, '../contenu');
const out = (...p) => path.join(root, ...p);

const turndown = new TurndownService({ headingStyle: 'atx', bulletListMarker: '-', emDelimiter: '*' });

const yaml = (obj) =>
	'---\n' +
	Object.entries(obj)
		.filter(([, v]) => v !== undefined && v !== null && v !== '')
		.map(([k, v]) => `${k}: ${typeof v === 'number' ? v : JSON.stringify(v)}`)
		.join('\n') +
	'\n---\n';

// Chemin relatif depuis src/content/<collection>/ : Astro optimise les images (schéma image())
const IMG = '/src/assets/images/'; // format écrit par Sveltia CMS
const img = (name) => (name ? IMG + name.replace(/^images\//, '') : undefined);

async function reset(dir) {
	await fs.rm(out(dir), { recursive: true, force: true });
	await fs.mkdir(out(dir), { recursive: true });
}

// 1. Images --------------------------------------------------------------
await fs.mkdir(out('src/assets/images'), { recursive: true });
let n = 0;
for (const name of await fs.readdir(path.join(src, 'images'))) {
	if (!/\.(jpe?g|png|webp|gif|avif|svg)$/i.test(name)) continue; // ni .ico, ni .xcf…
	const dest = out('src/assets/images', name);
	try {
		await fs.access(dest);
		continue;
	} catch {}
	const input = path.join(src, 'images', name);
	try {
		await sharp(input).rotate().resize({ width: 1600, withoutEnlargement: true }).toFile(dest);
	} catch {
		await fs.copyFile(input, dest);
	}
	n++;
}
console.log(`${n} images copiées`);

// 2. Réglages -----------------------------------------------------------
await reset('src/content/reglages');
const site = JSON.parse(await fs.readFile(path.join(src, 'site.json'), 'utf8'));
for (const k of ['logo', 'logo_bvbr', 'logo_footer', 'logos_partenaires']) site[k] = img(site[k]);
await fs.writeFile(out('src/content/reglages/site.json'), JSON.stringify(site, null, 2));

const accueil = JSON.parse(await fs.readFile(path.join(src, 'accueil.json'), 'utf8'));
accueil.hero.image = img(accueil.hero.image);
for (const c of accueil.cartes) c.image = img(c.image);
for (const b of accueil.bandes) b.image = img(b.image);
await fs.writeFile(out('src/content/reglages/accueil.json'), JSON.stringify(accueil, null, 2));

// 3. Pages ---------------------------------------------------------------
await reset('src/content/pages');
const mdFiles = [];
for (const entry of await fs.readdir(path.join(src, 'pages'), { recursive: true })) {
	if (entry.endsWith('.md')) mdFiles.push(path.join(src, 'pages', entry));
}
for (const file of mdFiles) {
	const raw = (await fs.readFile(file, 'utf8')).replace(/\r\n/g, '\n');
	const [, fm, body] = raw.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
	const meta = Object.fromEntries(fm.split('\n').map((l) => l.match(/^(\w+):\s*(.*)$/)).filter(Boolean).map((m) => [m[1], m[2].trim()]));
	const data = {
		titre: meta.titre,
		parent: meta.parent,
		ordre: Number(meta.ordre ?? 0),
		resume: meta.resume,
		image: img(meta.image),
	};
	await fs.writeFile(out('src/content/pages', meta.slug + '.md'), yaml(data) + body.replace(/\]\(images\//g, '](' + IMG));
}
console.log(`${mdFiles.length} pages`);

// 4. Articles et événements ----------------------------------------------
const seed = JSON.parse(await fs.readFile(path.join(src, 'seed.json'), 'utf8'));
const html2md = (html) => turndown.turndown(html.replace(/src="images\//g, 'src="' + IMG)).trim() + '\n';

await reset('src/content/articles');
for (const p of seed.posts) {
	const data = { titre: p.title, date: p.date.replace(' ', 'T'), rubrique: p.category, resume: p.excerpt, image: img(p.image) };
	await fs.writeFile(out('src/content/articles', p.slug + '.md'), yaml(data) + '\n' + html2md(p.content));
}
console.log(`${seed.posts.length} articles`);

await reset('src/content/evenements');
for (const e of seed.events) {
	const data = { titre: e.title, debut: e.start, fin: e.end, lieu: e.place, lien: e.link, image: img(e.image) };
	await fs.writeFile(out('src/content/evenements', e.slug + '.md'), yaml(data) + '\n' + html2md(e.content));
}
console.log(`${seed.events.length} événements`);
