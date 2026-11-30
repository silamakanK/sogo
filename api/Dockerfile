# Development image for the Sogo Rails API.
FROM ruby:3.3-slim

ARG UID=1000
ARG GID=1000

RUN apt-get update -qq \
 && apt-get install -y --no-install-recommends build-essential libpq-dev libyaml-dev postgresql-client git curl \
 && rm -rf /var/lib/apt/lists/*

RUN groupadd -g ${GID} app && useradd -m -u ${UID} -g ${GID} app \
 && mkdir -p /usr/local/bundle /app && chown -R app:app /usr/local/bundle /app

USER app
WORKDIR /app

ENV BUNDLE_PATH=/usr/local/bundle \
    BUNDLE_JOBS=4

COPY --chown=app:app Gemfile Gemfile.lock ./
RUN bundle install

COPY --chown=app:app . .

EXPOSE 3000
CMD ["bin/rails", "server", "-b", "0.0.0.0", "-p", "3000"]
