FROM node:20-alpine
RUN npm install -g npm@latest

WORKDIR /usr/src/app

COPY package*.json ./

RUN npm install

COPY . .

RUN addgroup -S appgroup && adduser -S appuser -G appgroup && \
    chown -R appuser:appgroup /usr/src/app

USER appuser

EXPOSE 3000

CMD ["sh", "-c", "npm run build && npm start"]
