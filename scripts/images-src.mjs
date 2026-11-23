// Sveltia CMS enregistre les images sous la forme « /src/assets/images/photo.jpg ».
// Dans le corps Markdown, Astro considère un chemin commençant par « / » comme un
// fichier de public/ et ne l'optimise pas. Ce plugin (format Sätteri, le moteur
// Markdown d'Astro 7) le convertit en chemin relatif au fichier de contenu
// (../../assets/images/photo.jpg), qu'Astro optimise ensuite.
// Dans le front-matter et les JSON, image() accepte déjà « /src/… ».
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const racine = path.resolve(fileURLToPath(new URL('..', import.meta.url)));

export const imagesSrc = {
	name: 'images-src-relatives',
	image(node, ctx) {
		if (!ctx.fileURL || typeof node.url !== 'string' || !node.url.startsWith('/src/')) return;
		const cible = path.join(racine, decodeURI(node.url));
		let rel = path.relative(path.dirname(fileURLToPath(ctx.fileURL)), cible).split(path.sep).join('/');
		if (!rel.startsWith('.')) rel = './' + rel;
		ctx.setProperty(node, 'url', encodeURI(rel));
	},
};
