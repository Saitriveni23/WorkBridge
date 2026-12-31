FROM node:24-bookworm-slim AS frontend
WORKDIR /site
COPY package*.json ./
RUN npm ci --no-audit --no-fund
COPY . .
ENV NEXT_TELEMETRY_DISABLED=1
RUN npm run build

FROM python:3.13-slim-bookworm
WORKDIR /site
COPY --from=frontend /usr/local/bin/node /usr/local/bin/node
RUN apt-get update && apt-get install -y --no-install-recommends libstdc++6 ca-certificates && rm -rf /var/lib/apt/lists/*
COPY backend/requirements.prod.txt /tmp/requirements.txt
RUN pip install --no-cache-dir -r /tmp/requirements.txt
COPY --from=frontend --chown=10001:10001 /site/.next/standalone ./
COPY --from=frontend /site/.next/static ./.next/static
COPY public ./public
COPY backend/app ./backend/app
COPY backend/migrations ./backend/migrations
COPY backend/alembic.ini ./backend/
COPY deploy.sh ./
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 PYTHONDONTWRITEBYTECODE=1
USER 10001:10001
EXPOSE 10000
CMD ["bash","deploy.sh"]
