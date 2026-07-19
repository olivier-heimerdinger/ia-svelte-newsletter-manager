import mammoth from 'mammoth';
import OpenAI from 'openai';
import { db } from '$lib/server/db';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

// Configuration du client IA avec un timeout de 30 minutes
const client = new OpenAI({
    baseURL: process.env.AI_BASE_URL,
    apiKey: process.env.AI_API_KEY,
    timeout: 30 * 60 * 1000 
});

export async function processNewsletterInBackground(id: string, fileBuffer: Buffer) {
    try {
        db.prepare("UPDATE Newsletter SET status = 'PROCESSING' WHERE id = ?").run(id);

        // Préparation du dossier pour sauvegarder les images extraites du Word
        const imageDir = '/app/data/images';
        if (!fs.existsSync(imageDir)) {
            fs.mkdirSync(imageDir, { recursive: true });
        }

        // Options Mammoth : On sauvegarde l'image physiquement
        const options = {
            convertImage: mammoth.images.imgElement(function(image) {
                return image.read().then(function(imageBuffer) {
                    const hash = crypto.createHash('sha1').update(imageBuffer).digest('hex');
                    const extension = image.contentType.split('/')[1] || 'png';
                    const filename = `${hash}.${extension}`;
                    
                    fs.writeFileSync(path.join(imageDir, filename), imageBuffer);
                    return { src: `/images/${filename}` };
                });
            })
        };

        const result = await mammoth.convertToHtml({ buffer: fileBuffer }, options);
        const htmlBrut = result.value;

        const response = await client.chat.completions.create({
            model: process.env.MODEL_NAME || 'ornith:9b',
            messages: [
                {
                    role: 'system',
                    content: `Tu es un expert en création de newsletters. Je vais te fournir le contenu HTML d'un document. Ta mission est de le nettoyer, de le structurer avec de belles balises sémantiques. Ne modifie JAMAIS les attributs "src" des balises <img>. Retourne UNIQUEMENT le code HTML final.`
                },
                {
                    role: 'user',
                    content: htmlBrut
                }
            ],
            temperature: 0.7
        });

        let rawContent = response.choices[0].message.content || '';
        const htmlFinal = rawContent.replace(/```html\n?/g, '').replace(/```\n?/g, '').trim();
        const tokenCount = response.usage?.total_tokens || 0;

        db.prepare(`
            UPDATE Newsletter 
            SET status = 'PENDING_VALIDATION', htmlContent = ?, tokenCount = ?
            WHERE id = ?
        `).run(htmlFinal, tokenCount, id);

        console.log(`✅ Newsletter ${id} générée avec succès !`);

    } catch (error) {
        console.error(`❌ Erreur IA pour la newsletter ${id}:`, error);
        db.prepare("UPDATE Newsletter SET status = 'ERROR' WHERE id = ?").run(id);
    }
}

export async function refineNewsletterInBackground(id: string, prompt: string) {
    try {
        // 1. Récupération du HTML actuel
        const row = db.prepare('SELECT htmlContent FROM Newsletter WHERE id = ?').get(id) as { htmlContent: string };
        if (!row) return;
        
        db.prepare("UPDATE Newsletter SET status = 'REFINING' WHERE id = ?").run(id);

        // 2. Définition des messages (C'est ici que l'erreur 400 était corrigée)
        const messages = [
            {
                role: 'system',
                content: `Tu es un expert développeur HTML spécialisé en emails. 
                RÈGLE ABSOLUE : N'utilise JAMAIS de balises <style> ou de CSS externe. 
                Applique tous les styles directement dans les attributs style="..." de chaque balise HTML.
                Pour la signature, utilise font-family: 'Brush Script MT', cursive; et color: #008080;. 
                Renvoie UNIQUEMENT le code HTML complet.`
            },
            {
                role: 'user',
                content: `Voici le HTML actuel :\n${row.htmlContent}\n\nModification demandée : ${prompt}`
            }
        ];

        // 3. Appel API avec les messages définis
        const response = await client.chat.completions.create({
            model: process.env.MODEL_NAME || 'ornith:9b',
            messages: messages,
            temperature: 0.7
        });

        const rawContent = response.choices[0].message.content || '';
        const htmlFinal = rawContent.replace(/```html\n?/g, '').replace(/```\n?/g, '').trim();

        // 4. Mise à jour de la Newsletter et insertion historique
        db.prepare(`UPDATE Newsletter SET status = 'PENDING_VALIDATION', htmlContent = ? WHERE id = ?`).run(htmlFinal, id);

        db.prepare('INSERT INTO History (id, prompt, newsletterId, duration, htmlContent) VALUES (?, ?, ?, ?, ?)')
          .run(crypto.randomUUID(), prompt, id, 0, htmlFinal);

    } catch (error) {
        console.error("Erreur critique:", error);
        db.prepare("UPDATE Newsletter SET status = 'ERROR' WHERE id = ?").run(id);
    }
}