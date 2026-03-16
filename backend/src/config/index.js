const dotenv = require('dotenv');

// 加载环境变量
dotenv.config();

const config = {
  // 服务器配置
  nodeEnv: process.env.NODE_ENV || 'development',
  port: parseInt(process.env.PORT, 10) || 3000,
  host: process.env.HOST || 'localhost',
  
  // 数据库配置
  mysql: {
    host: process.env.MYSQL_HOST || 'localhost',
    port: parseInt(process.env.MYSQL_PORT, 10) || 3306,
    database: process.env.MYSQL_DATABASE || 'lianliankan_game',
    user: process.env.MYSQL_USER || 'root',
    password: process.env.MYSQL_PASSWORD || '',
    connectionLimit: 10,
    waitForConnections: true,
    queueLimit: 0,
    enableKeepAlive: true,
    keepAliveInitialDelay: 0
  },
  
  mongodb: {
    uri: process.env.MONGODB_URI || 'mongodb://localhost:27017/lianliankan_game',
    database: process.env.MONGODB_DATABASE || 'lianliankan_game',
    options: {
      useNewUrlParser: true,
      useUnifiedTopology: true,
      maxPoolSize: 10,
      serverSelectionTimeoutMS: 5000,
      socketTimeoutMS: 45000
    }
  },
  
  redis: {
    host: process.env.REDIS_HOST || 'localhost',
    port: parseInt(process.env.REDIS_PORT, 10) || 6379,
    password: process.env.REDIS_PASSWORD || '',
    db: parseInt(process.env.REDIS_DB, 10) || 0,
    keyPrefix: 'lianliankan:'
  },
  
  // JWT配置
  jwt: {
    secret: process.env.JWT_SECRET || 'your_jwt_secret_key_here_change_in_production',
    expiresIn: process.env.JWT_EXPIRE || '7d',
    refreshExpiresIn: process.env.JWT_REFRESH_EXPIRE || '30d'
  },
  
  // 微信配置
  wechat: {
    appId: process.env.WECHAT_APPID || '',
    secret: process.env.WECHAT_SECRET || '',
    mchId: process.env.WECHAT_MCHID || '',
    partnerKey: process.env.WECHAT_PARTNER_KEY || ''
  },
  
  // 腾讯云COS配置
  cos: {
    secretId: process.env.COS_SECRET_ID || '',
    secretKey: process.env.COS_SECRET_KEY || '',
    region: process.env.COS_REGION || 'ap-guangzhou',
    bucket: process.env.COS_BUCKET || 'lianliankan-game'
  },
  
  // 游戏配置
  game: {
    maxPlayers: parseInt(process.env.GAME_MAX_PLAYERS, 10) || 2,
    timeout: parseInt(process.env.GAME_TIMEOUT, 10) || 300,
    gridRows: parseInt(process.env.GAME_GRID_ROWS, 10) || 8,
    gridCols: parseInt(process.env.GAME_GRID_COLS, 10) || 12,
    itemTypes: 12, // 图案类型数量
    minMatches: 2, // 最少匹配数量
    shuffleThreshold: 0.3 // 洗牌阈值
  },
  
  // 安全配置
  security: {
    cors: {
      origin: process.env.CORS_ORIGIN || 'http://localhost:8080'
    },
    rateLimit: {
      windowMs: parseInt(process.env.RATE_LIMIT_WINDOW, 10) * 60 * 1000 || 15 * 60 * 1000,
      max: parseInt(process.env.RATE_LIMIT_MAX, 10) || 100
    },
    bcryptRounds: 10
  },
  
  // 日志配置
  log: {
    level: process.env.LOG_LEVEL || 'info',
    file: process.env.LOG_FILE || 'logs/app.log'
  },
  
  // 邮件配置
  email: {
    host: process.env.SMTP_HOST || '',
    port: parseInt(process.env.SMTP_PORT, 10) || 587,
    user: process.env.SMTP_USER || '',
    pass: process.env.SMTP_PASS || ''
  },
  
  // 上传配置
  upload: {
    maxFileSize: 5 * 1024 * 1024, // 5MB
    allowedTypes: ['image/jpeg', 'image/png', 'image/gif']
  }
};

// 验证必要配置
function validateConfig() {
  const required = [
    'jwt.secret',
    'wechat.appId',
    'wechat.secret'
  ];
  
  const missing = [];
  
  required.forEach(path => {
    const keys = path.split('.');
    let value = config;
    
    for (const key of keys) {
      if (value[key] === undefined) {
        missing.push(path);
        break;
      }
      value = value[key];
    }
  });
  
  if (missing.length > 0) {
    console.error('缺少必要的环境变量:');
    missing.forEach(path => {
      console.error(`  - ${path}`);
    });
    console.error('请检查 .env 文件或环境变量设置');
    process.exit(1);
  }
}

// 生产环境验证
if (config.nodeEnv === 'production') {
  validateConfig();
}

module.exports = config;