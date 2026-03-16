# 部署指南

## 环境要求

### 服务器要求
- **操作系统**: Ubuntu 20.04 LTS 或 CentOS 8
- **CPU**: 2核或以上
- **内存**: 4GB或以上
- **存储**: 50GB SSD
- **带宽**: 5Mbps或以上

### 软件要求
- **Node.js**: 16.x 或更高版本
- **MySQL**: 8.0 或更高版本
- **MongoDB**: 5.0 或更高版本
- **Redis**: 6.0 或更高版本
- **Nginx**: 1.18 或更高版本
- **PM2**: 5.0 或更高版本

## 部署步骤

### 1. 服务器准备

#### 1.1 系统更新
```bash
# Ubuntu
sudo apt update && sudo apt upgrade -y

# CentOS
sudo yum update -y
```

#### 1.2 安装基础工具
```bash
# Ubuntu
sudo apt install -y curl wget git build-essential

# CentOS
sudo yum install -y curl wget git gcc-c++ make
```

### 2. 安装Node.js

```bash
# 使用NodeSource安装Node.js 16.x
curl -fsSL https://deb.nodesource.com/setup_16.x | sudo -E bash -
sudo apt install -y nodejs

# 验证安装
node --version
npm --version
```

### 3. 安装数据库

#### 3.1 安装MySQL
```bash
# Ubuntu
sudo apt install -y mysql-server
sudo systemctl start mysql
sudo systemctl enable mysql

# 安全配置
sudo mysql_secure_installation
```

#### 3.2 安装MongoDB
```bash
# Ubuntu
wget -qO - https://www.mongodb.org/static/pgp/server-5.0.asc | sudo apt-key add -
echo "deb [ arch=amd64,arm64 ] https://repo.mongodb.org/apt/ubuntu focal/mongodb-org/5.0 multiverse" | sudo tee /etc/apt/sources.list.d/mongodb-org-5.0.list
sudo apt update
sudo apt install -y mongodb-org
sudo systemctl start mongod
sudo systemctl enable mongod
```

#### 3.3 安装Redis
```bash
# Ubuntu
sudo apt install -y redis-server
sudo systemctl start redis
sudo systemctl enable redis
```

### 4. 配置数据库

#### 4.1 MySQL配置
```bash
# 登录MySQL
sudo mysql -u root -p

# 创建数据库和用户
CREATE DATABASE lianliankan_game CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER 'lianliankan_user'@'localhost' IDENTIFIED BY 'your_secure_password';
GRANT ALL PRIVILEGES ON lianliankan_game.* TO 'lianliankan_user'@'localhost';
FLUSH PRIVILEGES;
EXIT;

# 导入数据库结构
mysql -u lianliankan_user -p lianliankan_game < /path/to/init.sql
```

#### 4.2 MongoDB配置
```bash
# 连接到MongoDB
mongo

# 创建管理员用户（可选）
use admin
db.createUser({
  user: "admin",
  pwd: "your_secure_password",
  roles: [{ role: "userAdminAnyDatabase", db: "admin" }]
})

# 创建应用数据库用户
use lianliankan_game
db.createUser({
  user: "lianliankan_user",
  pwd: "your_secure_password",
  roles: [{ role: "readWrite", db: "lianliankan_game" }]
})
```

#### 4.3 Redis配置
```bash
# 编辑Redis配置文件
sudo nano /etc/redis/redis.conf

# 修改以下配置
requirepass your_redis_password
maxmemory 256mb
maxmemory-policy allkeys-lru

# 重启Redis
sudo systemctl restart redis
```

### 5. 安装Nginx

```bash
# Ubuntu
sudo apt install -y nginx
sudo systemctl start nginx
sudo systemctl enable nginx
```

### 6. 部署后端应用

#### 6.1 克隆代码
```bash
cd /var/www
sudo git clone https://github.com/your-org/lianliankan-wechat-game.git
cd lianliankan-wechat-game/backend
```

#### 6.2 安装依赖
```bash
npm install --production
```

#### 6.3 配置环境变量
```bash
cp .env.example .env
nano .env
```

编辑 `.env` 文件，配置数据库连接、微信小程序信息等。

#### 6.4 安装PM2
```bash
sudo npm install -g pm2
```

#### 6.5 启动应用
```bash
# 使用PM2启动应用
pm2 start src/app.js --name "lianliankan-backend"

# 设置开机自启
pm2 startup
pm2 save
```

### 7. 配置Nginx反向代理

```bash
sudo nano /etc/nginx/sites-available/lianliankan
```

添加以下配置：
```nginx
server {
    listen 80;
    server_name your-domain.com;
    
    # 重定向HTTP到HTTPS
    return 301 https://$server_name$request_uri;
}

server {
    listen 443 ssl http2;
    server_name your-domain.com;
    
    # SSL证书配置
    ssl_certificate /etc/ssl/certs/your-domain.com.crt;
    ssl_certificate_key /etc/ssl/private/your-domain.com.key;
    
    # SSL优化
    ssl_protocols TLSv1.2 TLSv1.3;
    ssl_ciphers ECDHE-RSA-AES256-GCM-SHA512:DHE-RSA-AES256-GCM-SHA512:ECDHE-RSA-AES256-GCM-SHA384:DHE-RSA-AES256-GCM-SHA384;
    ssl_prefer_server_ciphers off;
    
    # 安全头
    add_header X-Frame-Options DENY;
    add_header X-Content-Type-Options nosniff;
    add_header X-XSS-Protection "1; mode=block";
    
    # 代理配置
    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }
    
    # 静态文件缓存
    location ~* \.(jpg|jpeg|png|gif|ico|css|js)$ {
        expires 1y;
        add_header Cache-Control "public, immutable";
    }
    
    # 访问日志
    access_log /var/log/nginx/lianliankan.access.log;
    error_log /var/log/nginx/lianliankan.error.log;
}
```

启用站点配置：
```bash
sudo ln -s /etc/nginx/sites-available/lianliankan /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl reload nginx
```

### 8. 配置防火墙

```bash
# Ubuntu使用UFW
sudo ufw allow 22/tcp
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp
sudo ufw enable

# CentOS使用firewalld
sudo firewall-cmd --permanent --add-service=http
sudo firewall-cmd --permanent --add-service=https
sudo firewall-cmd --permanent --add-service=ssh
sudo firewall-cmd --reload
```

### 9. 配置SSL证书（使用Let's Encrypt）

```bash
# 安装Certbot
sudo apt install -y certbot python3-certbot-nginx

# 获取证书
sudo certbot --nginx -d your-domain.com

# 设置自动续期
sudo certbot renew --dry-run
```

### 10. 监控和日志

#### 10.1 PM2监控
```bash
# 安装PM2监控模块
pm2 install pm2-logrotate
pm2 set pm2-logrotate:max_size 10M
pm2 set pm2-logrotate:retain 30

# 查看应用状态
pm2 status
pm2 logs lianliankan-backend
```

#### 10.2 系统监控
```bash
# 安装监控工具
sudo apt install -y htop

# 查看系统资源使用
htop
```

### 11. 备份策略

#### 11.1 数据库备份
创建备份脚本 `/opt/backup.sh`：
```bash
#!/bin/bash

# 备份目录
BACKUP_DIR="/opt/backups"
DATE=$(date +%Y%m%d_%H%M%S)

# MySQL备份
mysqldump -u lianliankan_user -p'your_password' lianliankan_game | gzip > $BACKUP_DIR/mysql_$DATE.sql.gz

# MongoDB备份
mongodump --uri="mongodb://lianliankan_user:your_password@localhost/lianliankan_game" --out=$BACKUP_DIR/mongodb_$DATE

# Redis备份
redis-cli -a 'your_redis_password' save
cp /var/lib/redis/dump.rdb $BACKUP_DIR/redis_$DATE.rdb

# 清理旧备份（保留最近30天）
find $BACKUP_DIR -type f -mtime +30 -delete

echo "备份完成: $DATE"
```

设置定时任务：
```bash
# 每天凌晨2点执行备份
sudo crontab -e
# 添加以下行
0 2 * * * /opt/backup.sh
```

### 12. 故障排除

#### 12.1 检查服务状态
```bash
# 检查服务状态
sudo systemctl status nginx
sudo systemctl status mysql
sudo systemctl status mongod
sudo systemctl status redis

# 检查PM2状态
pm2 status
```

#### 12.2 查看日志
```bash
# Nginx日志
sudo tail -f /var/log/nginx/lianliankan.error.log

# 应用日志
pm2 logs lianliankan-backend

# 系统日志
sudo tail -f /var/log/syslog
```

#### 12.3 端口检查
```bash
# 检查端口监听
sudo netstat -tlnp

# 检查防火墙规则
sudo ufw status  # Ubuntu
sudo firewall-cmd --list-all  # CentOS
```

### 13. 安全建议

1. **定期更新系统**：`sudo apt update && sudo apt upgrade`
2. **使用强密码**：数据库、Redis、SSH等
3. **禁用root SSH登录**：编辑 `/etc/ssh/sshd_config`
4. **配置fail2ban**：防止暴力破解
5. **定期备份数据**：确保数据安全
6. **监控系统日志**：及时发现异常
7. **使用安全组/防火墙**：限制不必要的端口访问

### 14. 性能优化

#### 14.1 数据库优化
```sql
-- 定期优化表
OPTIMIZE TABLE users, game_records, friendships;

-- 添加索引（根据查询模式）
ALTER TABLE game_records ADD INDEX idx_user_score (user_id, score DESC);
```

#### 14.2 Nginx优化
```nginx
# 在nginx.conf中添加
worker_processes auto;
worker_connections 1024;
keepalive_timeout 65;
gzip on;
gzip_types text/plain text/css application/json application/javascript text/xml application/xml application/xml+rss text/javascript;
```

#### 14.3 Node.js优化
```bash
# 使用PM2集群模式
pm2 start src/app.js -i max --name "lianliankan-backend"
```

## 维护指南

### 日常维护
1. 检查服务状态和日志
2. 监控系统资源使用
3. 备份重要数据
4. 更新安全补丁

### 版本更新
1. 备份当前版本
2. 拉取最新代码
3. 安装新的依赖
4. 重启应用服务
5. 验证功能正常

### 应急响应
1. 服务宕机：检查日志，重启服务
2. 数据库问题：使用备份恢复
3. 安全事件：立即隔离，分析日志
4. 性能问题：优化配置，扩容资源

## 联系支持

如有问题，请联系：
- **技术负责人**: [姓名]
- **邮箱**: [邮箱地址]
- **紧急联系电话**: [电话号码]

---

**注意**: 本指南仅供参考，实际部署时请根据具体环境进行调整。建议在部署前进行充分的测试。