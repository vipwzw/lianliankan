/// <reference types="cypress" />

describe('连连看微信小游戏 - 主界面测试', () => {
  beforeEach(() => {
    // 访问游戏页面
    cy.visitGame();
    cy.waitForGameLoad();
  });

  describe('2.1 主界面测试', () => {
    it('2.1.1 验证游戏标题显示', () => {
      // 检查游戏标题
      cy.get('.game-title')
        .should('be.visible')
        .and('contain.text', '连连看');
      
      // 检查副标题
      cy.get('.game-subtitle')
        .should('be.visible')
        .and('contain.text', '微信小游戏');
      
      // 视觉快照
      cy.takeVisualSnapshot('main-ui-title');
    });

    it('2.1.2 验证所有游戏模式按钮', () => {
      const gameModes = [
        { selector: '.mode-classic', text: '经典模式' },
        { selector: '.mode-time-challenge', text: '限时挑战' },
        { selector: '.mode-level', text: '闯关模式' },
        { selector: '.mode-friend', text: '好友对战' },
        { selector: '.mode-coop', text: '合作模式' }
      ];

      // 检查每个游戏模式按钮
      gameModes.forEach(mode => {
        cy.get(mode.selector)
          .should('be.visible')
          .and('contain.text', mode.text)
          .and('be.enabled');
      });

      // 检查按钮数量
      cy.get('.game-mode-button').should('have.length', 5);
      
      // 视觉快照
      cy.takeVisualSnapshot('main-ui-game-modes');
    });

    it('2.1.3 验证用户信息区域', () => {
      // 检查用户头像
      cy.get('.user-avatar')
        .should('be.visible')
        .and('have.attr', 'src')
        .and('include', 'avatar');
      
      // 检查用户昵称
      cy.get('.user-nickname')
        .should('be.visible')
        .and('contain.text', '测试用户');
      
      // 检查金币数量
      cy.get('.user-coins')
        .should('be.visible')
        .and('contain.text', '金币');
      
      cy.get('.coins-amount')
        .should('be.visible')
        .and('contain.text', '1000');
      
      // 检查体力值
      cy.get('.user-energy')
        .should('be.visible')
        .and('contain.text', '体力');
      
      cy.get('.energy-amount')
        .should('be.visible')
        .and('contain.text', '50');
      
      // 视觉快照
      cy.takeVisualSnapshot('main-ui-user-info');
    });

    it('2.1.4 验证按钮点击响应和页面跳转', () => {
      // 测试经典模式按钮点击
      cy.get('.mode-classic').click();
      
      // 验证跳转到游戏界面
      cy.get('.game-container', { timeout: 3000 })
        .should('be.visible');
      
      // 返回主菜单
      cy.get('.back-to-menu').click();
      cy.get('.main-menu', { timeout: 2000 })
        .should('be.visible');
      
      // 测试限时挑战模式
      cy.get('.mode-time-challenge').click();
      cy.get('.time-challenge-container')
        .should('be.visible');
      
      cy.get('.back-to-menu').click();
      
      // 测试闯关模式
      cy.get('.mode-level').click();
      cy.get('.level-select-container')
        .should('be.visible');
      
      cy.get('.back-to-menu').click();
      
      // 视觉快照 - 游戏界面
      cy.takeVisualSnapshot('game-ui-after-mode-click');
    });

    it('2.1.5 验证主界面布局和响应式设计', () => {
      // 测试不同视口大小
      const viewports = [
        { width: 375, height: 667, name: 'iPhone 12' },
        { width: 768, height: 1024, name: 'iPad' },
        { width: 1920, height: 1080, name: 'Desktop' },
        { width: 320, height: 568, name: 'Small Phone' }
      ];

      viewports.forEach(viewport => {
        cy.viewport(viewport.width, viewport.height);
        
        // 检查关键元素在不同视口下的可见性
        cy.get('.game-title').should('be.visible');
        cy.get('.user-info').should('be.visible');
        cy.get('.game-modes').should('be.visible');
        
        // 视觉快照
        cy.takeVisualSnapshot(`main-ui-responsive-${viewport.name}`);
      });
    });

    it('2.1.6 验证主界面交互性能', () => {
      // 测量按钮点击响应时间
      cy.measurePerformance('mode-button-click', () => {
        cy.get('.mode-classic').click();
        cy.get('.game-container').should('be.visible');
        cy.get('.back-to-menu').click();
      }).then(metrics => {
        expect(metrics.duration).to.be.lessThan(200); // <200ms
      });

      // 测量页面切换时间
      cy.measurePerformance('page-transition', () => {
        cy.get('.mode-time-challenge').click();
        cy.get('.time-challenge-container').should('be.visible');
      }).then(metrics => {
        expect(metrics.duration).to.be.lessThan(300); // <300ms
      });
    });

    it('2.1.7 验证主界面错误处理', () => {
      // 模拟网络错误
      cy.intercept('GET', '/api/user-info', {
        statusCode: 500,
        body: { error: '服务器错误' }
      }).as('userInfoError');

      // 重新加载页面
      cy.reload();
      
      // 验证错误处理
      cy.get('.error-message', { timeout: 5000 })
        .should('be.visible')
        .and('contain.text', '加载失败');
      
      // 验证重试按钮
      cy.get('.retry-button')
        .should('be.visible')
        .and('be.enabled');
      
      // 点击重试按钮
      cy.intercept('GET', '/api/user-info', {
        statusCode: 200,
        body: { nickName: '测试用户', coins: 1000 }
      }).as('userInfoSuccess');
      
      cy.get('.retry-button').click();
      cy.wait('@userInfoSuccess');
      
      // 验证恢复正常
      cy.get('.user-nickname')
        .should('be.visible')
        .and('contain.text', '测试用户');
    });
  });

  describe('2.5 视觉回归测试 - 主界面', () => {
    it('2.5.1 主界面截图对比', () => {
      // 完整主界面截图
      cy.takeVisualSnapshot('main-ui-full', {
        blackout: ['.user-avatar', '.sensitive-data']
      });
      
      // 用户信息区域截图
      cy.get('.user-info').then($el => {
        cy.wrap($el).takeVisualSnapshot('main-ui-user-info-detail');
      });
      
      // 游戏模式区域截图
      cy.get('.game-modes').then($el => {
        cy.wrap($el).takeVisualSnapshot('main-ui-game-modes-detail');
      });
    });

    it('2.5.2 主界面状态变化截图', () => {
      // 初始状态
      cy.takeVisualSnapshot('main-ui-initial-state');
      
      // 鼠标悬停在按钮上
      cy.get('.mode-classic').realHover();
      cy.takeVisualSnapshot('main-ui-button-hover');
      
      // 按钮点击状态
      cy.get('.mode-classic').realMouseDown();
      cy.takeVisualSnapshot('main-ui-button-active');
      cy.get('.mode-classic').realMouseUp();
      
      // 恢复初始状态
      cy.takeVisualSnapshot('main-ui-restored-state');
    });
  });

  describe('2.6 性能测试 - 主界面', () => {
    it('2.6.1 游戏启动时间测量', () => {
      cy.measurePerformance('game-startup', () => {
        cy.visitGame();
        cy.waitForGameLoad();
      }).then(metrics => {
        expect(metrics.duration).to.be.lessThan(3000); // <3秒
        cy.log(`游戏启动时间: ${metrics.duration}ms`);
      });
    });

    it('2.6.2 界面交互响应时间', () => {
      // 测量按钮点击响应时间
      const interactions = [
        { selector: '.mode-classic', name: 'classic-mode-click' },
        { selector: '.mode-time-challenge', name: 'time-challenge-click' },
        { selector: '.settings-button', name: 'settings-click' }
      ];

      interactions.forEach(interaction => {
        cy.measurePerformance(interaction.name, () => {
          cy.get(interaction.selector).click();
          // 等待响应
          cy.wait(100);
        }).then(metrics => {
          expect(metrics.duration).to.be.lessThan(200); // <200ms
        });
      });
    });

    it('2.6.3 内存占用监控', () => {
      cy.window().then(win => {
        if (win.performance && win.performance.memory) {
          const memory = win.performance.memory;
          const usedMB = memory.usedJSHeapSize / (1024 * 1024);
          
          cy.log(`内存使用: ${usedMB.toFixed(2)}MB`);
          expect(usedMB).to.be.lessThan(200); // <200MB
          
          cy.task('logMemoryUsage', {
            usedJSHeapSize: memory.usedJSHeapSize,
            totalJSHeapSize: memory.totalJSHeapSize,
            jsHeapSizeLimit: memory.jsHeapSizeLimit,
            timestamp: new Date().toISOString()
          });
        }
      });
    });
  });
});