FROM node:18

WORKDIR /usr/src/app

COPY . .

WORKDIR /usr/src/app/apps/frontend
RUN npm install

EXPOSE 3000
CMD ["npm", "run", "dev"]