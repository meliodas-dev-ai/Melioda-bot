FROM node:22-slim
RUN apt-get update && apt-get install -y ffmpeg git curl ca-certificates
RUN curl -fsSL https://deno.land/install.sh | sh -s -- -y && ln -sf /root/.deno/bin/deno /usr/local/bin/deno
RUN curl -fsSL https://github.com/yt-dlp/yt-dlp/releases/latest/download/yt-dlp_linux -o /usr/local/bin/yt-dlp && chmod +x /usr/local/bin/yt-dlp
RUN printf "\n--js-runtimes deno\n" >> /etc/yt-dlp.conf
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev
COPY . .
RUN node patch-newsletter.cjs
RUN node patch-redx.cjs
CMD ["node", "server.js"]
