FROM node:20-slim

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm install --ignore-scripts

COPY backend/package.json backend/package-lock.json ./backend/
RUN npm --prefix backend install

COPY . .

RUN npm run build
RUN npm install -g serve

EXPOSE 3000 3001

CMD ["sh", "-c", "node backend/server.js & serve -s dist -l 3000"]
