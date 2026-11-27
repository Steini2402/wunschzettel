ARG BUILD_FROM
FROM ${BUILD_FROM}

ENV DATA_DIR=/data \
    NODE_ENV=production

RUN apk add --no-cache nodejs npm python3 make g++ git && \
    mkdir -p /app

WORKDIR /app

# Home Assistant builds from the add-on directory only. Fetch the app source
# from the repository root because server.js and public/ live there.
RUN git clone --depth 1 https://github.com/Steini2402/wunschzettel.git /tmp/wunschzettel && \
    cp /tmp/wunschzettel/package.json /app/package.json && \
    cp /tmp/wunschzettel/server.js /app/server.js && \
    cp -R /tmp/wunschzettel/public /app/public && \
    rm -rf /tmp/wunschzettel && \
    npm install --omit=dev

COPY run.sh /run.sh
RUN chmod a+x /run.sh

EXPOSE 3000
ENTRYPOINT ["/run.sh"]
