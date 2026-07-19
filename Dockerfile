FROM node:22-slim

WORKDIR /app

# Seul OpenSSL est requis
RUN apt-get update -y && apt-get install -y openssl

# On installe d'abord les dépendances
COPY package*.json ./
RUN npm install

# On copie le reste du code
COPY . .

# On expose le port de développement de Vite/SvelteKit
EXPOSE 5173

# Lancement en mode dev
CMD ["npm", "run", "dev", "--", "--host", "0.0.0.0"]
