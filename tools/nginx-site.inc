# Optional server-block include. Install before broader asset location patterns.
# Directory indexes must allow lowercase index.html, including locale directories.
# Test against $request_uri so internal directory index lookups cannot redirect in a loop.
if ($request_uri ~* "^/((?:(?:en|fr|ja|ko|de|zh)/)?(?:guide/)?)index\.html(?:\?|$)") {
    return 301 https://mccag.cn/$1$is_args$args;
}
if ($request_uri ~ "^/((?:(?:en|fr|ja|ko|de)/)?guide|en|fr|ja|ko|de|zh)(?:\?|$)") {
    return 301 https://mccag.cn/$1/$is_args$args;
}
if ($host = www.mccag.cn) {
    return 301 https://mccag.cn$request_uri;
}
location = /404.html {
    internal;
}
location / {
    try_files $uri $uri/ =404;
    error_page 404 /404.html;
}
location = /favicon.ico {
    expires 7d;
}
location = /Resources/Font.ttf {
    types { font/ttf ttf; }
    gzip on;
    gzip_types *;
    gzip_vary on;
    gzip_min_length 1024;
    gzip_comp_level 3;
    expires 4h;
}
location ~ "^/studio/[A-Za-z0-9_-]+\.(js|css)$" {
    gzip_static on;
    gzip_vary on;
    expires 12h;
    error_page 404 /404.html;
}
location ~* "^/Resources/(?:[\w-]+/)*[\w-]+\.(?:webp|svg|woff2?|png|ico|avif|gif|jpe?g)$" {
    expires 7d;
    gzip on;
    gzip_types image/svg+xml;
    gzip_vary on;
    error_page 404 /404.html;
}
location ~ "^/Resources/Data/Languages/[a-z-]+\.json$" {
    expires 1d;
    gzip on;
    gzip_types application/json;
    gzip_vary on;
    error_page 404 /404.html;
}
