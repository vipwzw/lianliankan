// 导入自定义命令
import './commands';

// 全局测试钩子
beforeEach(() => {
  // 重置测试状态
  cy.window().then(win => {
    if (win.localStorage) {
      win.localStorage.clear();
    }
    if (win.sessionStorage) {
      win.sessionStorage.clear();
    }
  });
  
  // 设置测试用户代理
  cy.intercept('GET', '**/*', (req) => {
    req.headers['user-agent'] = 'Mozilla/5.0 (iPhone; CPU iPhone OS 14_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 MicroMessenger/8.0.0(0x18000022)';
  });
});

// 测试失败时的处理
Cypress.on('fail', (error, runnable) => {
  console.error('Test failed:', error.message);
  
  // 截图失败时的页面
  cy.screenshot(`failure-${runnable.title}`, { capture: 'viewport' });
  
  throw error;
});

// 测试完成后的处理
afterEach(() => {
  // 记录测试结果
  const testState = Cypress.mocha.getRunner().suite.ctx.currentTest.state;
  
  if (testState === 'failed') {
    cy.log(`Test failed: ${Cypress.mocha.getRunner().suite.ctx.currentTest.title}`);
  }
});

// 性能监控
Cypress.on('window:before:load', (win) => {
  // 注入性能监控脚本
  const script = win.document.createElement('script');
  script.textContent = `
    window.performanceMetrics = {
      startTimes: {},
      marks: {},
      
      markStart: function(name) {
        this.startTimes[name] = performance.now();
      },
      
      markEnd: function(name) {
        const endTime = performance.now();
        const startTime = this.startTimes[name] || endTime;
        this.marks[name] = endTime - startTime;
        return this.marks[name];
      },
      
      getMetrics: function() {
        return {
          marks: this.marks,
          memory: performance.memory,
          timing: performance.timing
        };
      }
    };
  `;
  win.document.head.appendChild(script);
});