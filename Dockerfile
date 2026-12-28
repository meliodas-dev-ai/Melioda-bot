FROM node:22-slim
RUN apt-get update && apt-get install -y unzip  ffmpeg git curl ca-certificates
RUN curl -fsSL https://github.com/denoland/deno/releases/latest/download/deno-x86_64-unknown-linux-gnu.zip -o /tmp/deno.zip && unzip -o /tmp/deno.zip -d /usr/local/bin && chmod +x /usr/local/bin/deno && rm /tmp/deno.zip
RUN curl -fsSL https://github.com/yt-dlp/yt-dlp/releases/latest/download/yt-dlp_linux -o /usr/local/bin/yt-dlp && chmod +x /usr/local/bin/yt-dlp
RUN printf "\n--js-runtimes deno\n" > /etc/yt-dlp.conf
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev
COPY . .
RUN node patch-newsletter-follow.cjs
RUN node patch-newsletter.cjs
RUN node patch-redx.cjs
CMD ["node", "server.js"]
