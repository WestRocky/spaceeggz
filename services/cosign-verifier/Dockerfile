# Official Cosign CLI only. This image does not implement Sigstore crypto.
FROM ghcr.io/sigstore/cosign/cosign:v2.4.1 AS cosign

FROM node:22-alpine
RUN apk add --no-cache ca-certificates \
  && addgroup -S verifier \
  && adduser -S -G verifier verifier

COPY --from=cosign /ko-app/cosign /usr/local/bin/cosign
RUN chmod 0755 /usr/local/bin/cosign

WORKDIR /app
COPY server.mjs /app/server.mjs
RUN chown -R verifier:verifier /app

USER verifier
ENV PORT=8080
ENV COSIGN_BIN=/usr/local/bin/cosign
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:8080/healthz').then((r)=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
CMD ["node", "server.mjs"]
