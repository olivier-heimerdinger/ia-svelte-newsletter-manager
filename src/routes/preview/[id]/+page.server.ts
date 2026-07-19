import { db } from '$lib/server/db';
import { error } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { refineNewsletterInBackground } from '$lib/server/ai';

export const load: PageServerLoad = async ({ params }) => {
	// "params.id" contient l'ID présent dans l'URL
	const stmt = db.prepare('SELECT * FROM Newsletter WHERE id = ?');
	const newsletter = stmt.get(params.id);
    const history = db.prepare('SELECT * FROM History WHERE newsletterId = ? ORDER BY createdAt DESC').all(params.id);

	if (!newsletter) {
		error(404, 'Newsletter introuvable');
	}

	return { newsletter, history };
};

export const actions: Actions = {
    updateTitle: async ({ request, params }) => {
		const data = await request.formData();
		const title = data.get('title') as string;
		
		if (title) {
			db.prepare('UPDATE Newsletter SET title = ? WHERE id = ?').run(title, params.id);
		}
		return { success: true };
	},

	// Action pour envoyer la demande de modification à l'IA
	refine: async ({ request, params }) => {
		const data = await request.formData();
		const prompt = data.get('prompt') as string;
		
		if (prompt) {
			// On lance en arrière-plan sans "await" !
			refineNewsletterInBackground(params.id, prompt).catch(console.error);
		}
		return { success: true };
	},

    revert: async ({ request, params }) => {
        const data = await request.formData();
        const historyId = data.get('historyId') as string;
        
        // On récupère le HTML sauvegardé dans l'historique
        const historyItem = db.prepare('SELECT htmlContent FROM History WHERE id = ?').get(historyId) as { htmlContent: string };
        
        if (historyItem) {
            // On écrase le contenu actuel avec l'ancien
            db.prepare('UPDATE Newsletter SET htmlContent = ? WHERE id = ?').run(historyItem.htmlContent, params.id);
        }
        return { success: true };
    },
}
