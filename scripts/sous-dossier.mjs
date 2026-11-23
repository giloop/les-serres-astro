/**
 * Intégration Astro : publication dans un sous-dossier (option `base`).
 *
 * L'option `base` d'Astro préfixe ses propres fichiers, et le code du site
 * passe ses liens par href() (src/lib/site.ts). Restent les liens écrits
 * dans les contenus (Markdown, JSON saisis dans Sveltia) : « /images/x.jpg »,
 * « /agenda/ »… Après la construction, ce script les préfixe dans les pages
 * HTML générées, puis écrit un .htaccess pour la page 404 (Apache).
 *
 * Sans `base` (développement, publication à la racine), il ne fait rien.
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export default function sousDossier() {
	let base = '/';
	return {
		name: 'les-serres-sous-dossier',
		hooks: {
			'astro:config:done': ({ config }) => {
				base = '/' + config.base.replace(/^\/+|\/+$/g, '');
			},
			'astro:build:done': async ({ dir, logger }) => {
				const root = fileURLToPath(dir);

				// Cache long pour _astro/ : ces fichiers ont un nom versionné (empreinte),
				// un nouveau contenu = un nouveau nom. Apache avec mod_headers / mod_expires.
				await fs.mkdir(path.join(root, '_astro'), { recursive: true });
				await fs.writeFile(
					path.join(root, '_astro', '.htaccess'),
					[
						'# Fichiers versionnés par Astro : mise en cache d\'un an',
						'<IfModule mod_expires.c>',
						'  ExpiresActive On',
						'  ExpiresDefault "access plus 1 year"',
						'</IfModule>',
						'<IfModule mod_headers.c>',
						'  Header set Cache-Control "public, max-age=31536000, immutable"',
						'</IfModule>',
						'',
					].join('\n'),
				);

				if (base === '/') return;
				const prefixe = (url) => (url === base || url.startsWith(base + '/') ? url : base + url);
				let fichiers = 0;
				let liens = 0;

				for (const entry of await fs.readdir(root, { recursive: true })) {
					if (!entry.endsWith('.html')) continue;
					const file = path.join(root, entry);
					const avant = await fs.readFile(file, 'utf8');
					const apres = avant
						// href="/…", src="/…" (mais pas //domaine.tld)
						.replace(/(\s(?:href|src|poster)=["'])(\/(?!\/)[^"']*)/g, (m, attr, url) => {
							const p = prefixe(url);
							if (p !== url) liens++;
							return attr + p;
						})
						// url('/…') dans les styles en ligne
						.replace(/(url\((?:&#39;|&quot;|['"])?)(\/(?!\/)[^'")&]*)/g, (m, debut, url) => {
							const p = prefixe(url);
							if (p !== url) liens++;
							return debut + p;
						});
					if (apres !== avant) {
						await fs.writeFile(file, apres);
						fichiers++;
					}
				}

				await fs.writeFile(path.join(root, '.htaccess'), `ErrorDocument 404 ${base}/404.html\n`);
				logger.info(`sous-dossier ${base}/ : ${liens} liens de contenu préfixés dans ${fichiers} pages, .htaccess écrit`);
			},
		},
	};
}
