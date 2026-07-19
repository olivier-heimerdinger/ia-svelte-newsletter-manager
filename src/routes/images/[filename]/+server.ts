import fs from 'node:fs';
import path from 'node:path';
import { error } from '@sveltejs/kit';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ params }) => {
	const filename = params.filename;
	// On pointe vers notre dossier de stockage externe
	const imagePath = path.join('/app/data/images', filename);

	// Si l'image n'existe pas, on renvoie une vraie erreur 404 SvelteKit
	if (!fs.existsSync(imagePath)) {
		error(404, 'Image non trouvée');
	}

	// On lit le fichier physiquement
	const imageBuffer = fs.readFileSync(imagePath);

	// On détermine le bon type MIME pour le navigateur (jpeg, png, gif...)
	const ext = path.extname(filename).slice(1).toLowerCase();
	const mimeType = ext === 'jpg' ? 'image/jpeg' : `image/${ext}`;

	// On renvoie l'image avec les bons en-têtes (et un petit cache pour la performance)
	return new Response(imageBuffer, {
		headers: {
			'Content-Type': mimeType,
			'Cache-Control': 'public, max-age=31536000'
		}
	});
};
