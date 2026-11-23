/**
 * Index de recherche, généré à la construction : /recherche-index.json
 * Utilisé par la page /recherche/ (recherche côté navigateur, sans serveur).
 */
import { getCollection } from 'astro:content';
import { pageUrl, articleUrl, evenementUrl, dateEvenement, dateArticle, href } from '../lib/site';

/** Markdown -> texte brut (suffisant pour chercher et afficher un extrait). */
const texte = (md = '') =>
	md
		.replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
		.replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
		.replace(/<[^>]+>/g, ' ')
		.replace(/[#>*_`|~]+/g, ' ')
		.replace(/\s+/g, ' ')
		.trim();

export async function GET() {
	const pages = (await getCollection('pages')).map((p) => ({
		type: 'Page',
		titre: p.data.titre,
		url: href(pageUrl(p)),
		info: '',
		resume: p.data.resume ?? '',
		texte: texte(p.body),
	}));
	const articles = (await getCollection('articles', (a) => !a.data.brouillon)).map((a) => ({
		type: 'Article',
		titre: a.data.titre,
		url: href(articleUrl(a)),
		info: dateArticle(a.data.date),
		resume: a.data.resume ?? '',
		texte: texte(a.body),
	}));
	const evenements = (await getCollection('evenements')).map((e) => ({
		type: 'Agenda',
		titre: e.data.titre,
		url: href(evenementUrl(e)),
		info: dateEvenement(e.data.debut, e.data.fin) + (e.data.lieu ? ' · ' + e.data.lieu : ''),
		resume: '',
		texte: texte(e.body),
	}));
	return new Response(JSON.stringify([...pages, ...evenements, ...articles]), {
		headers: { 'Content-Type': 'application/json; charset=utf-8' },
	});
}
