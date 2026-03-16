const mysql = require('mysql2/promise');
const mongoose = require('mongoose');
const redis = require('redis');
const config = require('./index');
const logger = require('../utils/logger');

// MySQL连接池
let mysqlPool;

async function connectMySQL() {
  try {
    mysqlPool = mysql.createPool(config.mysql);
    
    // 测试连接
    const connection = await mysqlPool.getConnection();
    logger.info('MySQL连接成功');
    connection.release();
    
    return mysqlPool;
  } catch (error) {
    logger.error('MySQL连接失败:', error);
    throw error;
  }
}

// MongoDB连接
let mongoClient;

async function connectMongoDB() {
  try {
    await mongoose.connect(config.mongodb.uri, config.mongodb.options);
    mongoClient = mongoose.connection;
    
    mongoClient.on('error', (error) => {
      logger.error('MongoDB连接错误:', error);
    });
    
    mongoClient.on('disconnected', () => {
      logger.warn('MongoDB连接断开');
    });
    
    mongoClient.on('reconnected', () => {
      logger.info('MongoDB重新连接成功');
    });
    
    logger.info('MongoDB连接成功');
    return mongoClient;
  } catch (error) {
    logger.error('MongoDB连接失败:', error);
    throw error;
  }
}

// Redis连接
let redisClient;

async function connectRedis() {
  return new Promise((resolve, reject) => {
    redisClient = redis.createClient({
      socket: {
        host: config.redis.host,
        port: config.redis.port
      },
      password: config.redis.password,
      database: config.redis.db
    });
    
    redisClient.on('error', (error) => {
      logger.error('Redis连接错误:', error);
      reject(error);
    });
    
    redisClient.on('connect', () => {
      logger.info('Redis连接成功');
      resolve(redisClient);
    });
    
    redisClient.on('reconnecting', () => {
      logger.info('Redis重新连接中...');
    });
    
    redisClient.connect().catch(reject);
  });
}

// 获取MySQL连接
function getMySQL() {
  if (!mysqlPool) {
    throw new Error('MySQL连接池未初始化');
  }
  return mysqlPool;
}

// 获取MongoDB连接
function getMongoDB() {
  if (!mongoClient) {
    throw new Error('MongoDB连接未初始化');
  }
  return mongoClient;
}

// 获取Redis连接
function getRedis() {
  if (!redisClient) {
    throw new Error('Redis连接未初始化');
  }
  return redisClient;
}

// 关闭所有数据库连接
async function closeConnections() {
  try {
    if (mysqlPool) {
      await mysqlPool.end();
      logger.info('MySQL连接池已关闭');
    }
    
    if (mongoClient) {
      await mongoose.disconnect();
      logger.info('MongoDB连接已关闭');
    }
    
    if (redisClient) {
      await redisClient.quit();
      logger.info('Redis连接已关闭');
    }
  } catch (error) {
    logger.error('关闭数据库连接时出错:', error);
    throw error;
  }
}

// 健康检查
async function checkHealth() {
  const health = {
    mysql: 'unknown',
    mongodb: 'unknown',
    redis: 'unknown',
    timestamp: new Date().toISOString()
  };
  
  try {
    // 检查MySQL
    const mysqlConn = await mysqlPool.getConnection();
    await mysqlConn.ping();
    mysqlConn.release();
    health.mysql = 'healthy';
  } catch (error) {
    health.mysql = 'unhealthy';
    logger.error('MySQL健康检查失败:', error);
  }
  
  try {
    // 检查MongoDB
    await mongoose.connection.db.admin().ping();
    health.mongodb = 'healthy';
  } catch (error) {
    health.mongodb = 'unhealthy';
    logger.error('MongoDB健康检查失败:', error);
  }
  
  try {
    // 检查Redis
    await redisClient.ping();
    health.redis = 'healthy';
  } catch (error) {
    health.redis = 'unhealthy';
    logger.error('Redis健康检查失败:', error);
  }
  
  return health;
}

module.exports = {
  connectMySQL,
  connectMongoDB,
  connectRedis,
  getMySQL,
  getMongoDB,
  getRedis,
  closeConnections,
  checkHealth
};