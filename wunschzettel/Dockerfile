ARG BUILD_FROM
FROM $BUILD_FROM

ENV DATA_DIR=/data \
    NODE_ENV=production

RUN apk add --no-cache nodejs npm python3 make g++ git && \
    mkdir -p /app

WORKDIR /app

COPY package*.json ./
RUN npm install --omit=dev

COPY server.js ./
COPY public ./public

COPY run.sh /run.sh
RUN chmod a+x /run.sh

EXPOSE 3000

ENTRYPOINT ["/run.sh"]
