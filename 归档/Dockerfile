# syntax=docker/dockerfile:1.3-labs

# 构建镜像
FROM harbor.dev.t1t.com.cn/docker.io/library/node:alpine

WORKDIR /opt/src
COPY . /opt/src

RUN corepack enable
RUN corepack prepare pnpm@latest --activate

RUN pnpm install
RUN pnpm build

COPY <<nginx.conf /opt/nginx/
# 使用 10.226.1.27 后端开发服务器
server {
    listen       80 default_server;
    listen  [::]:80 default_server;
    server_name _;

    client_max_body_size 1g;

    # 前端资源
    root /var/www;

    # 账户服务
    location /auth {
        proxy_pass http://10.226.1.27:8301;
    }

    # 好友服务
    location /biz {
        proxy_pass http://10.226.1.27:8301;
    }

    # 文件服务
    location /file {
        proxy_pass http://10.226.1.27:8201;
    }

    # 调试用好友列表 HACK
    location =/biz/user/getUserList {
        rewrite /biz/(.*) /\$1 break;
        proxy_pass http://10.226.1.27:8201;
    }

    # WebSocket
    location /ws {
        proxy_pass http://10.226.1.27:5281;
        proxy_http_version 1.1;
        proxy_connect_timeout 4s;
        proxy_read_timeout 60s;
        proxy_send_timeout 12s;
        proxy_set_header Upgrade \$http_upgrade;
        proxy_set_header Connection "Upgrade";
    }
}
nginx.conf

# 制品镜像
FROM harbor.dev.t1t.com.cn/docker.io/library/nginx:latest

COPY --from=0 /opt/nginx/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=0 /opt/src/dist /var/www
