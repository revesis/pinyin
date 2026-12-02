# Serves the pre-built app with a tiny nginx image.
# dist/ is committed, so no Node build is needed here.
FROM nginx:alpine

COPY docker/nginx.conf /etc/nginx/conf.d/default.conf
COPY dist/ /usr/share/nginx/html/

EXPOSE 80
