FROM searxng/searxng:latest

USER root

# nginx: reverse proxy; apache2-utils: htpasswd
RUN apk add --no-cache nginx apache2-utils

# Bake the SearXNG settings into the image
COPY config/ /etc/searxng/

COPY entrypoint.sh /entrypoint.sh
RUN chmod +x /entrypoint.sh

# Render routes external traffic to $PORT (defaults to 10000 for Docker services).
# nginx listens on $PORT; SearXNG stays on its internal 8080.
EXPOSE 10000

ENTRYPOINT ["/entrypoint.sh"]
