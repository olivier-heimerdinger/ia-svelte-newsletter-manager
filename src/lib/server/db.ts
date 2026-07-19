import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';

// On s'assure que le dossier pour la base de données existe
const dbDir = '/app/data';
if (!fs.existsSync(dbDir)) {
	fs.mkdirSync(dbDir, { recursive: true });
}

// Connexion native (crée le fichier dev.db s'il n'existe pas)
export const db = new DatabaseSync(path.join(dbDir, 'dev.db'));

// Création des tables en SQL brut
db.exec(`
	CREATE TABLE IF NOT EXISTS Newsletter (
		id TEXT PRIMARY KEY,
		title TEXT DEFAULT 'Nouvelle Newsletter',
		status TEXT DEFAULT 'DRAFT',
		createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
		targetPublishDate DATETIME,
		tokenCount INTEGER DEFAULT 0,
		htmlContent TEXT
	);

	CREATE TABLE IF NOT EXISTS History (
		id TEXT PRIMARY KEY,
		prompt TEXT NOT NULL,
		duration REAL NOT NULL,
		createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
		newsletterId TEXT NOT NULL,
        htmlContent TEXT,
		FOREIGN KEY(newsletterId) REFERENCES Newsletter(id) ON DELETE CASCADE
	);
`);
