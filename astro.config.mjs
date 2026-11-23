// @ts-check
import { defineConfig } from 'astro/config';
import sousDossier from './scripts/sous-dossier.mjs';
import { satteri } from '@astrojs/markdown-satteri';
import { imagesSrc } from './scripts/images-src.mjs';

// Publication dans un sous-dossier : npm run build -- --base /lesserres
// (ou npm run build:sous-dossier). Sans --base, le site est servi à la racine.
export default defineConfig({
	site: 'https://www.exemple-les-serres.fr', // à remplacer par le domaine définitif
	trailingSlash: 'always',
	telemetry: false,
	// CSS court : intégré dans chaque page plutôt que chargé à part (supprime une requête bloquante)
	build: { inlineStylesheets: 'always' },
	integrations: [sousDossier()],
	// Images insérées par Sveltia dans le texte (/src/assets/…) : optimisées par Astro
	markdown: { processor: satteri({ mdastPlugins: [imagesSrc] }) },
});
