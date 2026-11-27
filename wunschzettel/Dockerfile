ARG BUILD_FROM
FROM ${BUILD_FROM}

# Change this value on each add-on release to invalidate the source-download layer.
ARG APP_REVISION=b01c530d61919c8e73b1e7a2e5bd82b33d96671a

ENV DATA_DIR=/data \
    NODE_ENV=production

RUN apk add --no-cache nodejs npm python3 make g++ git && \
    mkdir -p /app

WORKDIR /app

# Home Assistant uses wunschzettel/ as the build context, not the repository
# root. Download the latest app sources from the repository root instead of
# COPYing files outside the build context. APP_REVISION busts the Docker cache.
RUN echo "Building app revision ${APP_REVISION}" && \
    git clone --depth 1 --branch main https://github.com/Steini2402/wunschzettel.git /tmp/wunschzettel && \
    cp /tmp/wunschzettel/package.json /app/package.json && \
    cp /tmp/wunschzettel/server.js /app/server.js && \
    cp -R /tmp/wunschzettel/public /app/public && \
    rm -rf /tmp/wunschzettel && \
    npm install --omit=dev

COPY run.sh /run.sh
RUN chmod a+x /run.sh

EXPOSE 3000

# Keep the Home Assistant base image's /init entrypoint so s6-overlay sets up
# the environment required by with-contenv and bashio in run.sh.
CMD ["/run.sh"]
