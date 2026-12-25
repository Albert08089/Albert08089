FROM rust:1-bookworm AS build
WORKDIR /app

COPY Cargo.toml Cargo.lock ./
COPY src ./src
RUN cargo build --release --locked

FROM debian:bookworm-slim
RUN apt-get update \
    && apt-get install -y --no-install-recommends ca-certificates \
    && rm -rf /var/lib/apt/lists/*

COPY --from=build /app/target/release/stock-tracker-api /usr/local/bin/stock-tracker-api

ENV HOST=0.0.0.0
ENV PORT=80
EXPOSE 80

CMD ["stock-tracker-api"]
