import { db } from '$lib/server/db';
import { processNewsletterInBackground } from '$lib/server/ai';
import crypto from 'node:crypto';
import type { PageServerLoad, Actions } from './$types';

export const load: PageServerLoad = async () => {
	const stmt = db.prepare('SELECT * FROM Newsletter ORDER BY createdAt DESC');
	const newsletters = stmt.all();
	return { newsletters };
};

export const actions: Actions = {
	upload: async ({ request }) => {
		const data = await request.formData();
		const file = data.get('file') as File;

		if (!file || file.name === 'undefined') {
			return { error: "Aucun fichier fourni" };
		}

		// On convertit le fichier en "Buffer" (le format que Mammoth et Node comprennent)
		const arrayBuffer = await file.arrayBuffer();
		const buffer = Buffer.from(arrayBuffer);

		const id = crypto.randomUUID();
		const title = file.name.replace('.docx', '');
		
		// 1. On crée la ligne en base de données avec le statut initial
		const insertStmt = db.prepare(`
			INSERT INTO Newsletter (id, title, status) 
			VALUES (?, ?, ?)
		`);
		insertStmt.run(id, title, 'QUEUED'); // "En file d'attente"

		// 2. LA MAGIE EST ICI : On lance la fonction MAIS sans le mot-clé "await" !
		// Node va exécuter ça en arrière-plan pendant qu'on répond immédiatement au navigateur.
		processNewsletterInBackground(id, buffer).catch(console.error);

		// 3. On renvoie la newsletter immédiatement au navigateur (la page va se recharger)
		const getStmt = db.prepare('SELECT * FROM Newsletter WHERE id = ?');
		const newsletter = getStmt.get(id);

		return { success: true, newsletter };
	},
    // NOUVELLE ACTION DE SUPPRESSION
	delete: async ({ request }) => {
		const data = await request.formData();
		const id = data.get('id') as string;

		if (id) {
			// On supprime la newsletter de la base de données
			db.prepare('DELETE FROM Newsletter WHERE id = ?').run(id);
		}
		
		return { success: true };
	},
};
