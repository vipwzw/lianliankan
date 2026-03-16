// 自定义Cypress命令
import { addMatchImageSnapshotCommand } from 'cypress-image-snapshot/command';

// 添加图像快照命令
addMatchImageSnapshotCommand({
  failureThreshold: 0.02,
  failureThresholdType: 'percent',
  customDiffConfig: { threshold: 0.1 },
  capture: 'viewport'
});

// 访问游戏页面
Cypress.Commands.add('visitGame', (options = {}) => {
  const url = options.url || Cypress.env('gameUrl');
  return cy.visit(url, {
    timeout: 10000,
    onBeforeLoad(win) {
      // 模拟微信环境
      win.wx = {
        login: cy.stub().resolves({ code: 'test_code' }),
        getUserInfo: cy.stub().resolves({
          userInfo: {
            nickName: '测试用户',
            avatarUrl: 'https://example.com/avatar.jpg'
          }
        }),
        requestPayment: cy.stub().resolves({}),
        shareAppMessage: cy.stub().resolves({})
      };
    }
  });
});

// 查找可匹配的图案
Cypress.Commands.add('findMatchableTiles', () => {
  return cy.get('.game-tile').then($tiles => {
    const tiles = Array.from($tiles);
    const matchablePairs = [];
    
    // 简单的匹配算法：查找相同类型的图案
    for (let i = 0; i < tiles.length; i++) {
      for (let j = i + 1; j < tiles.length; j++) {
        const type1 = tiles[i].getAttribute('data-type');
        const type2 = tiles[j].getAttribute('data-type');
        
        if (type1 === type2) {
          matchablePairs.push({
            tile1: tiles[i],
            tile2: tiles[j],
            type: type1
          });
        }
      }
    }
    
    return cy.wrap(matchablePairs.slice(0, 5)); // 返回前5个匹配对
  });
});

// 模拟游戏过程
Cypress.Commands.add('playGameSession', (options = {}) => {
  const { moves = 10, timeout = 30000 } = options;
  
  return cy.findMatchableTiles().then(pairs => {
    for (let i = 0; i < Math.min(moves, pairs.length); i++) {
      const pair = pairs[i];
      
      // 点击第一个图案
      cy.wrap(pair.tile1).click({ force: true });
      cy.wait(100);
      
      // 点击第二个图案
      cy.wrap(pair.tile2).click({ force: true });
      cy.wait(300); // 等待消除动画
    }
  });
});

// 模拟微信登录
Cypress.Commands.add('mockWechatLogin', (userInfo = {}) => {
  const defaultUser = {
    nickName: '测试用户',
    avatarUrl: 'https://example.com/avatar.jpg',
    gender: 1,
    city: '上海',
    country: '中国'
  };
  
  const user = { ...defaultUser, ...userInfo };
  
  cy.window().then(win => {
    if (win.wx) {
      win.wx.login = cy.stub().resolves({ code: 'test_login_code' });
      win.wx.getUserInfo = cy.stub().resolves({ userInfo: user });
    }
  });
  
  // 触发登录成功事件
  cy.window().then(win => {
    const event = new CustomEvent('wechat-login-success', { detail: user });
    win.dispatchEvent(event);
  });
});

// 模拟微信分享
Cypress.Commands.add('mockWechatShare', (shareInfo = {}) => {
  const defaultShare = {
    title: '连连看小游戏',
    desc: '快来和我一起玩连连看吧！',
    imageUrl: 'https://example.com/share.jpg',
    success: () => {}
  };
  
  const share = { ...defaultShare, ...shareInfo };
  
  cy.window().then(win => {
    if (win.wx) {
      win.wx.shareAppMessage = cy.stub().callsFake(config => {
        if (config.success) config.success();
        return Promise.resolve();
      });
    }
  });
  
  return cy.wrap(share);
});

// 性能测量命令
Cypress.Commands.add('measurePerformance', (name, fn) => {
  const startTime = performance.now();
  const startMemory = performance.memory ? performance.memory.usedJSHeapSize : 0;
  
  return fn().then(() => {
    const endTime = performance.now();
    const endMemory = performance.memory ? performance.memory.usedJSHeapSize : 0;
    
    const duration = endTime - startTime;
    const memoryUsed = (endMemory - startMemory) / (1024 * 1024); // MB
    
    cy.task('logPerformance', name, {
      duration,
      memoryUsed,
      timestamp: new Date().toISOString()
    });
    
    return cy.wrap({ duration, memoryUsed });
  });
});

// 等待游戏加载完成
Cypress.Commands.add('waitForGameLoad', () => {
  return cy.get('.game-container', { timeout: 10000 }).should('be.visible');
});

// 截图对比命令
Cypress.Commands.add('takeVisualSnapshot', (name, options = {}) => {
  const defaultOptions = {
    blackout: ['.sensitive-data'],
    failureThreshold: 0.02,
    failureThresholdType: 'percent'
  };
  
  return cy.matchImageSnapshot(name, { ...defaultOptions, ...options });
});