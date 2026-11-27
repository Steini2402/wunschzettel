ARG BUILD_FROM
FROM ${BUILD_FROM}

# Bump this to the current repository commit whenever the add-on is released.
# Referencing it in the RUN below invalidates Docker's cached source-download layer.
ARG APP_REVISION=d221535bcc7ba4574b577fdff1b105efa9512f13

ENV DATA_DIR=/data \
    NODE_ENV=production

RUN apk add --no-cache nodejs npm python3 make g++ git && \
    mkdir -p /app

WORKDIR /app

# Home Assistant uses wunschzettel/ as the build context, not the repository
# root. Download the app sources from the pinned repository revision.
RUN git clone --depth 1 --branch main https://github.com/Steini2402/wunschzettel.git /tmp/wunschzettel && \
    git -C /tmp/wunschzettel checkout --detach "$APP_REVISION" && \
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
