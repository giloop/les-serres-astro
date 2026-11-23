import { defineCollection } from 'astro:content';
import { glob, file } from 'astro/loaders';
import { z } from 'astro/zod';

const pages = defineCollection({
	loader: glob({ pattern: '*.md', base: './src/content/pages' }),
	schema: ({ image }) => z.object({
		titre: z.string(),
		parent: z.string().optional(),
		ordre: z.number().default(0),
		resume: z.string().optional(),
		image: image().optional(),
	}),
});

const articles = defineCollection({
	loader: glob({ pattern: '*.md', base: './src/content/articles' }),
	schema: ({ image }) => z.object({
		titre: z.string(),
		date: z.coerce.date(),
		rubrique: z.enum(['vie-du-lieu', 'gazette', 'producteurs-locaux', 'recettes', 'articles-de-fond']),
		resume: z.string().optional(),
		image: image().optional(),
		brouillon: z.boolean().default(false),
	}),
});

const evenements = defineCollection({
	loader: glob({ pattern: '*.md', base: './src/content/evenements' }),
	schema: ({ image }) => z.object({
		titre: z.string(),
		// "AAAA-MM-JJTHH:MM", heure locale (Europe/Paris)
		debut: z.string(),
		fin: z.string().optional(),
		lieu: z.string().optional(),
		lien: z.string().optional(),
		image: image().optional(),
	}),
});

const reglages = defineCollection({
	loader: glob({ pattern: '*.json', base: './src/content/reglages' }),
	// site.json et accueil.json : seules les images sont typées (optimisées par Astro)
	schema: ({ image }) =>
		z
			.object({
				logo: image().optional(),
				logo_bvbr: image().optional(),
				logo_footer: image().optional(),
				logos_partenaires: image().optional(),
				hero: z.object({ image: image() }).passthrough().optional(),
				cartes: z.array(z.object({ image: image().optional() }).passthrough()).optional(),
				bandes: z.array(z.object({ image: image().optional() }).passthrough()).optional(),
			})
			.passthrough(),
});

export const collections = { pages, articles, evenements, reglages };
