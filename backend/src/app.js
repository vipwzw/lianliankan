const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const compression = require('compression');
const morgan = require('morgan');
const dotenv = require('dotenv');

// 加载环境变量
dotenv.config();

// 导入配置
const config = require('./config');
const logger = require('./utils/logger');

// 导入数据库连接
const { connectMySQL, connectMongoDB, connectRedis } = require('./config/database');

// 导入路由
const authRoutes = require('./routes/auth.routes');
const userRoutes = require('./routes/user.routes');
const gameRoutes = require('./routes/game.routes');
const leaderboardRoutes = require('./routes/leaderboard.routes');
const itemRoutes = require('./routes/item.routes');
const achievementRoutes = require('./routes/achievement.routes');
const friendRoutes = require('./routes/friend.routes');

// 导入中间件
const errorHandler = require('./middleware/errorHandler');
const notFoundHandler = require('./middleware/notFoundHandler');
const rateLimiter = require('./middleware/rateLimiter');

// 创建Express应用
const app = express();

// 安全中间件
app.use(helmet());
app.use(cors({
  origin: config.cors.origin,
  credentials: true
}));
app.use(compression());

// 请求日志
app.use(morgan('combined', { stream: { write: message => logger.info(message.trim()) } }));

// 解析请求体
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// 静态文件服务
app.use('/uploads', express.static('uploads'));

// 速率限制
app.use('/api/', rateLimiter);

// 健康检查端点
app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    environment: config.nodeEnv
  });
});

// API路由
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/games', gameRoutes);
app.use('/api/leaderboard', leaderboardRoutes);
app.use('/api/items', itemRoutes);
app.use('/api/achievements', achievementRoutes);
app.use('/api/friends', friendRoutes);

// 404处理
app.use(notFoundHandler);

// 错误处理
app.use(errorHandler);

// 启动服务器
async function startServer() {
  try {
    // 连接数据库
    await connectMySQL();
    await connectMongoDB();
    await connectRedis();
    
    logger.info('所有数据库连接成功');

    const server = app.listen(config.port, config.host, () => {
      logger.info(`服务器运行在 ${config.host}:${config.port} (${config.nodeEnv})`);
      logger.info(`健康检查: http://${config.host}:${config.port}/health`);
    });

    // 优雅关闭
    process.on('SIGTERM', () => {
      logger.info('收到SIGTERM信号，正在关闭服务器...');
      server.close(() => {
        logger.info('服务器已关闭');
        process.exit(0);
      });
    });

    process.on('SIGINT', () => {
      logger.info('收到SIGINT信号，正在关闭服务器...');
      server.close(() => {
        logger.info('服务器已关闭');
        process.exit(0);
      });
    });

    // 未捕获的异常处理
    process.on('uncaughtException', (error) => {
      logger.error('未捕获的异常:', error);
      process.exit(1);
    });

    process.on('unhandledRejection', (reason, promise) => {
      logger.error('未处理的Promise拒绝:', reason);
    });

  } catch (error) {
    logger.error('启动服务器失败:', error);
    process.exit(1);
  }
}

// 如果是直接运行此文件，则启动服务器
if (require.main === module) {
  startServer();
}

module.exports = app;