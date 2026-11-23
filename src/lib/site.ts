import { getCollection, getEntry, type CollectionEntry } from 'astro:content';
import type { ImageMetadata } from 'astro';

export type Lien = { label: string; url: string };
export type Site = {
	nom: string;
	sous_titre: string;
	adresse: string[];
	email: string;
	facebook: string;
	instagram: string;
	titre_entete: string;
	logo: ImageMetadata;
	logo_bvbr: ImageMetadata;
	logo_footer?: ImageMetadata;
	logos_partenaires: ImageMetadata;
	partenaires_operationnels: string[];
	partenaires_financiers: string[];
	menu: Lien[];
	rubriques: { slug: string; nom: string; description: string }[];
};

export async function getSite(): Promise<Site> {
	return (await getEntry('reglages', 'site'))!.data as Site;
}

export async function getAccueil() {
	return (await getEntry('reglages', 'accueil'))!.data as any;
}

/** URL d'une page : /parent/slug/ */
export function pageUrl(p: CollectionEntry<'pages'>): string {
	return '/' + (p.data.parent ? p.data.parent + '/' : '') + p.id + '/';
}

export async function getArticles(rubrique?: string) {
	const all = await getCollection('articles', (a) => !a.data.brouillon && (!rubrique || a.data.rubrique === rubrique));
	return all.sort((a, b) => b.data.date.getTime() - a.data.date.getTime());
}

export const articleUrl = (a: CollectionEntry<'articles'>) => `/articles/${a.id}/`;
export const evenementUrl = (e: CollectionEntry<'evenements'>) => `/agenda/${e.id}/`;

/** Événements à venir (ou passés) triés par date. */
export async function getEvenements({ passes = false, nombre = 50 } = {}) {
	const now = new Date().toLocaleString('sv-SE', { timeZone: 'Europe/Paris' }).replace(' ', 'T').slice(0, 16);
	const list = (await getCollection('evenements')).filter((e) => (passes ? e.data.debut < now : e.data.debut >= now));
	list.sort((a, b) => (passes ? b.data.debut.localeCompare(a.data.debut) : a.data.debut.localeCompare(b.data.debut)));
	return list.slice(0, nombre);
}

const fr = (opts: Intl.DateTimeFormatOptions, d: Date) => new Intl.DateTimeFormat('fr-FR', { ...opts, timeZone: 'UTC' }).format(d);
const parseLocal = (s: string) => new Date(s + ':00Z'); // heure "murale" traitée en UTC pour l'affichage
const heure = (d: Date) => fr({ hour: 'numeric', minute: '2-digit' }, d).replace(':', 'h').replace('h00', 'h');

export function dateEvenement(debut: string, fin?: string): string {
	const s = parseLocal(debut);
	let label = fr({ weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }, s);
	label = label.charAt(0).toUpperCase() + label.slice(1);
	if (!debut.endsWith('00:00')) {
		label += ', ' + heure(s);
		if (fin && fin.slice(0, 10) === debut.slice(0, 10) && !fin.endsWith('23:59')) label += ' – ' + heure(parseLocal(fin));
	}
	return label;
}

/** Horaires courts pour la pastille de date : « 14h – 17h », vide si journée entière. */
export function horaires(debut: string, fin?: string): string {
	if (debut.endsWith('00:00')) return '';
	let label = heure(parseLocal(debut));
	if (fin && fin.slice(0, 10) === debut.slice(0, 10) && !fin.endsWith('23:59')) label += ' – ' + heure(parseLocal(fin));
	return label;
}

export const jour = (debut: string) => String(parseLocal(debut).getUTCDate());
export const moisAnnee = (debut: string) => fr({ month: 'short', year: 'numeric' }, parseLocal(debut));
export const dateArticle = (d: Date) => new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }).format(d);

/** Rend un lien interne absolu en tenant compte de "base". */
export function href(url: string): string;
export function href(url: string | undefined): string | undefined;
export function href(url?: string) {
	if (!url || !url.startsWith('/') || url.startsWith('//')) return url;
	return import.meta.env.BASE_URL.replace(/\/$/, '') + url;
}
