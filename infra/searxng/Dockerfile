FROM searxng/searxng:latest

USER root

# Copy our two additions — everything else stays from the official image
COPY proxy.py /usr/local/searxng/proxy.py
COPY config/ /etc/searxng/
COPY entrypoint.sh /entrypoint.sh
RUN chmod +x /entrypoint.sh

# Render routes external traffic to $PORT (default 10000 for Docker services).
# Our Python proxy listens on $PORT; SearXNG stays on its internal port 8080.
EXPOSE 10000

ENTRYPOINT ["/entrypoint.sh"]
