const { defineConfig } = require('cypress');
const { addMatchImageSnapshotPlugin } = require('cypress-image-snapshot/plugin');

module.exports = defineConfig({
  e2e: {
    baseUrl: 'http://localhost:3000',
    viewportWidth: 375,
    viewportHeight: 667,
    defaultCommandTimeout: 10000,
    requestTimeout: 10000,
    responseTimeout: 10000,
    video: true,
    videoCompression: 32,
    screenshotOnRunFailure: true,
    trashAssetsBeforeRuns: true,
    
    setupNodeEvents(on, config) {
      // 添加图像快照插件
      addMatchImageSnapshotPlugin(on, config);
      
      // 性能监控
      on('task', {
        logPerformance(name, metrics) {
          console.log(`Performance ${name}:`, metrics);
          return null;
        }
      });
      
      // 内存监控
      on('task', {
        logMemoryUsage(usage) {
          console.log('Memory usage:', usage);
          return null;
        }
      });
      
      return config;
    },
    
    env: {
      // 测试环境变量
      gameUrl: 'http://localhost:3000/game.html',
      apiUrl: 'http://localhost:3000/api',
      visualThreshold: 0.02,
      performanceThreshold: {
        gameStart: 3000, // 3秒
        interaction: 200, // 200ms
        animation: 500, // 500ms
        memory: 200 // 200MB
      }
    }
  },
  
  component: {
    devServer: {
      framework: 'react',
      bundler: 'webpack'
    }
  }
});