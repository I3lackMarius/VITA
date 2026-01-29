FROM node:18

WORKDIR /usr/src/app

# Copia TUTTA la monorepo
COPY . .

# Installa dipendenze telemetry (necessarie per la build TS del backend)
WORKDIR /usr/src/app/packages/telemetry
RUN npm install --legacy-peer-deps

# Installa solo il backend
WORKDIR /usr/src/app/apps/backend
RUN npm install --legacy-peer-deps

# Build backend (ora risolve i path)
RUN npm run build

EXPOSE 3001
CMD ["npm", "run", "start"]
