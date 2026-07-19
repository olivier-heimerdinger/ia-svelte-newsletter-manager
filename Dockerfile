FROM node:22-slim

WORKDIR /app

# On installe d'abord les dépendances pour optimiser le cache Docker
COPY package*.json ./
RUN npm install

# On copie le reste du code
COPY . .

# On expose le port de développement de Vite/SvelteKit
EXPOSE 5173

# Lancement en mode dev, en autorisant les connexions externes (--host)
CMD ["npm", "run", "dev", "--", "--host", "0.0.0.0"]
