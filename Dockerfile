# Serves the pre-built single-file app with a tiny nginx image.
# dist/index.html is committed, so no Node build is needed here.
FROM nginx:alpine

COPY docker/nginx.conf /etc/nginx/conf.d/default.conf
COPY dist/index.html /usr/share/nginx/html/index.html

EXPOSE 80
