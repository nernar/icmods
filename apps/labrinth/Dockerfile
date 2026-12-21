FROM ubuntu:22.04 AS build
ENV DEBIAN_FRONTEND=noninteractive

RUN apt-get update && apt-get install -y --no-install-recommends \
    build-essential pkg-config libssl-dev curl ca-certificates \
    && rm -rf /var/lib/apt/lists/*

RUN curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs \
    | sh -s -- -y --default-toolchain 1.88.0
ENV PATH="/root/.cargo/bin:${PATH}"

WORKDIR /usr/src/labrinth
COPY . .
ENV SQLX_OFFLINE=true
RUN cargo build --release --package labrinth

FROM scratch AS artifact
LABEL org.opencontainers.image.source=https://github.com/nernar/icmods
LABEL org.opencontainers.image.description="Inner Core Mods API"
LABEL org.opencontainers.image.licenses=AGPL-3.0

COPY --from=build /usr/src/labrinth/target/release/labrinth /labrinth/labrinth
COPY --from=build /usr/src/labrinth/apps/labrinth/migrations /labrinth/migrations
COPY --from=build /usr/src/labrinth/apps/labrinth/assets /labrinth/assets

CMD ["/labrinth/labrinth"]
