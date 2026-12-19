FROM node:alpine as build-stage
WORKDIR /app
COPY package*.json .
RUN npm install
COPY . .
ARG VITE_GOOGLE_CLIENT_ID
RUN npm run build

FROM nginx:alpine
COPY --from=build-stage /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/nginx.conf
COPY --chmod=755 docker/40-google-config.sh /docker-entrypoint.d/40-google-config.sh
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]