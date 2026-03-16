/// <reference types="cypress" />

describe('连连看微信小游戏 - 弹窗和对话框测试', () => {
  beforeEach(() => {
    cy.visitGame();
    cy.waitForGameLoad();
    cy.get('.mode-classic').click();
    cy.get('.game-container', { timeout: 3000 }).should('be.visible');
  });

  describe('2.3 弹窗和对话框测试', () => {
    it('2.3.1 验证暂停菜单', () => {
      // 打开暂停菜单
      cy.get('.pause-button').click();
      
      // 验证暂停菜单显示
      cy.get('.pause-dialog')
        .should('be.visible')
        .and('have.class', 'modal-open');
      
      // 验证对话框标题
      cy.get('.pause-title')
        .should('be.visible')
        .and('contain.text', '游戏暂停');
      
      // 验证继续游戏按钮
      cy.get('.resume-button')
        .should('be.visible')
        .and('contain.text', '继续游戏')
        .and('be.enabled');
      
      // 验证重新开始按钮
      cy.get('.restart-button')
        .should('be.visible')
        .and('contain.text', '重新开始')
        .and('be.enabled');
      
      // 验证返回主菜单按钮
      cy.get('.back-to-menu-button')
        .should('be.visible')
        .and('contain.text', '返回主菜单')
        .and('be.enabled');
      
      // 验证设置按钮
      cy.get('.settings-button')
        .should('be.visible')
        .and('contain.text', '设置')
        .and('be.enabled');
      
      // 视觉快照
      cy.takeVisualSnapshot('pause-menu-open');
      
      // 测试继续游戏功能
      cy.get('.resume-button').click();
      cy.get('.pause-dialog', { timeout: 2000 })
        .should('not.be.visible');
      cy.get('.game-container')
        .should('be.visible');
      
      // 重新打开暂停菜单测试其他功能
      cy.get('.pause-button').click();
      
      // 测试重新开始
      cy.get('.restart-button').click();
      cy.get('.restart-confirm-dialog')
        .should('be.visible')
        .and('contain.text', '确认重新开始？');
      
      cy.get('.confirm-restart').click();
      
      // 验证游戏重新开始
      cy.get('.score-value')
        .should('contain.text', '0');
      cy.get('.timer-value')
        .should('contain.text', '5:00');
      
      // 测试返回主菜单
      cy.get('.pause-button').click();
      cy.get('.back-to-menu-button').click();
      
      cy.get('.main-menu', { timeout: 2000 })
        .should('be.visible');
      
      // 视觉快照 - 返回主菜单
      cy.takeVisualSnapshot('back-to-main-menu');
    });

    it('2.3.2 验证设置对话框', () => {
      // 打开设置对话框
      cy.get('.pause-button').click();
      cy.get('.settings-button').click();
      
      // 验证设置对话框显示
      cy.get('.settings-dialog')
        .should('be.visible')
        .and('have.class', 'modal-open');
      
      // 验证对话框标题
      cy.get('.settings-title')
        .should('be.visible')
        .and('contain.text', '游戏设置');
      
      // 验证音量控制
      cy.get('.volume-control')
        .should('be.visible');
      
      cy.get('.volume-slider')
        .should('be.visible')
        .and('have.attr', 'type', 'range')
        .and('have.attr', 'min', '0')
        .and('have.attr', 'max', '100');
      
      // 测试音量调节
      cy.get('.volume-slider')
        .invoke('val', 50)
        .trigger('change');
      
      cy.get('.volume-value')
        .should('contain.text', '50%');
      
      // 验证振动开关
      cy.get('.vibration-toggle')
        .should('be.visible')
        .and('contain.text', '振动反馈');
      
      cy.get('.vibration-switch')
        .should('be.visible')
        .and('have.attr', 'type', 'checkbox');
      
      // 测试振动开关
      cy.get('.vibration-switch').check();
      cy.get('.vibration-switch').should('be.checked');
      
      cy.get('.vibration-switch').uncheck();
      cy.get('.vibration-switch').should('not.be.checked');
      
      // 验证简化效果开关
      cy.get('.simplify-effects-toggle')
        .should('be.visible')
        .and('contain.text', '简化效果');
      
      cy.get('.simplify-effects-switch')
        .should('be.visible')
        .and('have.attr', 'type', 'checkbox');
      
      // 测试简化效果开关
      cy.get('.simplify-effects-switch').check();
      cy.get('.simplify-effects-switch').should('be.checked');
      
      // 验证保存按钮
      cy.get('.save-settings-button')
        .should('be.visible')
        .and('contain.text', '保存设置')
        .and('be.enabled');
      
      // 验证取消按钮
      cy.get('.cancel-settings-button')
        .should('be.visible')
        .and('contain.text', '取消')
        .and('be.enabled');
      
      // 视觉快照
      cy.takeVisualSnapshot('settings-dialog-open');
      
      // 测试保存设置
      cy.get('.save-settings-button').click();
      
      // 验证设置保存成功提示
      cy.get('.save-success-message')
        .should('be.visible')
        .and('contain.text', '设置已保存');
      
      // 验证对话框关闭
      cy.get('.settings-dialog', { timeout: 2000 })
        .should('not.be.visible');
      
      // 重新打开验证设置已保存
      cy.get('.pause-button').click();
      cy.get('.settings-button').click();
      
      cy.get('.volume-slider').should('have.value', '50');
      cy.get('.simplify-effects-switch').should('be.checked');
      
      // 测试取消按钮
      cy.get('.cancel-settings-button').click();
      cy.get('.settings-dialog', { timeout: 2000 })
        .should('not.be.visible');
    });

    it('2.3.3 验证游戏结束弹窗', () => {
      // 快速完成游戏或模拟游戏结束
      // 方法1：直接触发游戏结束
      cy.window().then(win => {
        win.dispatchEvent(new CustomEvent('game-over', {
          detail: {
            score: 12500,
            timeUsed: 180,
            moves: 25,
            maxCombo: 8,
            result: 'win'
          }
        }));
      });
      
      // 验证游戏结束弹窗显示
      cy.get('.game-over-dialog', { timeout: 3000 })
        .should('be.visible')
        .and('have.class', 'modal-open');
      
      // 验证结果标题
      cy.get('.game-over-title')
        .should('be.visible')
        .and('contain.text', '游戏结束');
      
      // 验证胜利/失败状态
      cy.get('.result-status')
        .should('be.visible')
        .and('contain.text', '胜利！');
      
      // 验证最终分数显示
      cy.get('.final-score')
        .should('be.visible')
        .and('contain.text', '最终分数');
      
      cy.get('.score-value-large')
        .should('be.visible')
        .and('contain.text', '12500');
      
      // 验证游戏统计信息
      cy.get('.game-stats').within(() => {
        cy.get('.time-used').should('contain.text', '用时: 3:00');
        cy.get('.total-moves').should('contain.text', '步数: 25');
        cy.get('.max-combo').should('contain.text', '最大连击: 8');
      });
      
      // 验证分享按钮
      cy.get('.share-button')
        .should('be.visible')
        .and('contain.text', '分享成绩')
        .and('be.enabled');
      
      // 验证返回按钮
      cy.get('.back-button')
        .should('be.visible')
        .and('contain.text', '返回主菜单')
        .and('be.enabled');
      
      // 验证再玩一次按钮
      cy.get('.play-again-button')
        .should('be.visible')
        .and('contain.text', '再玩一次')
        .and('be.enabled');
      
      // 视觉快照
      cy.takeVisualSnapshot('game-over-dialog-win');
      
      // 测试分享功能
      cy.mockWechatShare();
      cy.get('.share-button').click();
      
      // 验证分享弹窗
      cy.get('.share-dialog')
        .should('be.visible')
        .and('contain.text', '分享到微信');
      
      cy.get('.share-cancel').click();
      
      // 测试再玩一次
      cy.get('.play-again-button').click();
      
      // 验证游戏重新开始
      cy.get('.game-container', { timeout: 2000 })
        .should('be.visible');
      cy.get('.score-value')
        .should('contain.text', '0');
      
      // 模拟失败情况
      cy.window().then(win => {
        win.dispatchEvent(new CustomEvent('game-over', {
          detail: {
            score: 4500,
            timeUsed: 300,
            moves: 18,
            maxCombo: 3,
            result: 'lose'
          }
        }));
      });
      
      cy.get('.game-over-dialog', { timeout: 3000 })
        .should('be.visible');
      
      cy.get('.result-status')
        .should('contain.text', '失败');
      
      // 视觉快照 - 失败情况
      cy.takeVisualSnapshot('game-over-dialog-lose');
      
      // 测试返回主菜单
      cy.get('.back-button').click();
      cy.get('.main-menu', { timeout: 2000 })
        .should('be.visible');
    });

    it('2.3.4 验证道具确认弹窗', () => {
      // 测试刷新道具确认
      cy.get('.prop-refresh').click();
      
      // 验证确认弹窗显示
      cy.get('.prop-confirm-dialog')
        .should('be.visible')
        .and('have.class', 'modal-open');
      
      // 验证弹窗内容
      cy.get('.confirm-title')
        .should('be.visible')
        .and('contain.text', '确认使用刷新道具？');
      
      cy.get('.confirm-message')
        .should('be.visible')
        .and('contain.text', '将消耗1个刷新道具，重新排列棋盘上的所有图案。');
      
      // 验证道具图标和数量
      cy.get('.prop-icon-refresh')
        .should('be.visible');
      
      cy.get('.prop-count')
        .should('be.visible')
        .and('contain.text', '剩余: 3');
      
      // 验证确认按钮
      cy.get('.confirm-button')
        .should('be.visible')
        .and('contain.text', '确认使用')
        .and('be.enabled');
      
      // 验证取消按钮
      cy.get('.cancel-button')
        .should('be.visible')
        .and('contain.text', '取消')
        .and('be.enabled');
      
      // 视觉快照
      cy.takeVisualSnapshot('prop-confirm-dialog-refresh');
      
      // 测试取消操作
      cy.get('.cancel-button').click();
      cy.get('.prop-confirm-dialog', { timeout: 2000 })
        .should('not.be.visible');
      
      // 验证道具数量未减少
      cy.get('.refresh-count')
        .should('contain.text', '3');
      
      // 测试炸弹道具确认
      cy.get('.prop-bomb').click();
      
      cy.get('.prop-confirm-dialog')
        .should('be.visible');
      
      cy.get('.confirm-title')
        .should('contain.text', '确认使用炸弹道具？');
      
      cy.get('.confirm-message')
        .should('contain.text', '将消耗1个炸弹道具，消除选中的图案及其周围的图案。');
      
      // 视觉快照
      cy.takeVisualSnapshot('prop-confirm-dialog-bomb');
      
      // 测试确认操作
      cy.get('.confirm-button').click();
      
      // 验证道具数量减少
      cy.get('.bomb-count')
        .should('contain.text', '1');
      
      // 验证弹窗关闭
      cy.get('.prop-confirm-dialog', { timeout: 2000 })
        .should('not.be.visible');
      
      // 测试提示道具（通常不需要确认）
      cy.get('.prop-hint').click();
      
      // 验证提示道具直接使用，没有确认弹窗
      cy.get('.prop-confirm-dialog')
        .should('not.exist');
      
      // 验证提示数量减少
      cy.get('.hint-count')
        .should('contain.text', '4');
    });

    it('2.3.5 验证弹窗交互和用户体验', () => {
      // 测试ESC键关闭弹窗
      cy.get('.pause-button').click();
      cy.get('.pause-dialog').should('be.visible');
      
      cy.get('body').type('{esc}');
      cy.get('.pause-dialog', { timeout: 2000 })
        .should('not.be.visible');
      
      // 测试点击背景关闭弹窗
      cy.get('.pause-button').click();
      cy.get('.pause-dialog').should('be.visible');
      
      cy.get('.modal-backdrop').click({ force: true });
      cy.get('.pause-dialog', { timeout: 2000 })
        .should('not.be.visible');
      
      // 测试弹窗叠加（多个弹窗）
      cy.get('.pause-button').click();
      cy.get('.settings-button').click();
      
      // 验证设置对话框在最上层
      cy.get('.settings-dialog').should('be.visible');
      cy.get('.pause-dialog').should('not.be.visible');
      
      // 关闭设置对话框，暂停菜单应该重新显示
      cy.get('.cancel-settings-button').click();
      cy.get('.pause-dialog', { timeout: 2000 })
        .should('be.visible');
      
      // 测试弹窗动画
      cy.get('.resume-button').click();
      
      // 验证关闭动画
      cy.get('.pause-dialog')
        .should('have.class', 'closing');
      
      cy.get('.pause-dialog', { timeout: 1000 })
        .should('not.be.visible');
      
      // 测试弹窗焦点管理
      cy.get('.pause-button').click();
      
      // 验证焦点在第一个可操作元素上（继续游戏按钮）
      cy.get('.resume-button').should('have.focus');
      
      // 测试Tab键导航
      cy.get('.resume-button').tab();
      cy.get('.restart-button').should('have.focus');
      
      cy.get('.restart-button').tab();
      cy.get('.back-to-menu-button').should('have.focus');
      
      // 测试Shift+Tab反向导航
      cy.get('.back-to-menu-button').tab({ shift: true });
      cy.get('.restart-button').should('have.focus');
    });

    it('2.3.6 验证弹窗边界情况和错误处理', () => {
      // 测试网络错误时的弹窗
      cy.intercept('POST', '/api/save-settings', {
        statusCode: 500,
        body: { error: '保存失败' }
      }).as('saveSettingsError');
      
      cy.get('.pause-button').click();
      cy.get('.settings-button').click();
      
      // 修改设置并尝试保存
      cy.get('.volume-slider').invoke('val', 75).trigger('change');
      cy.get('.save-settings-button').click();
      
      // 验证错误弹窗
      cy.get('.error-dialog', { timeout: 3000 })
        .should('be.visible')
        .and('contain.text', '保存失败');
      
      cy.get('.error-retry-button')
        .should('be.visible')
        .and('be.enabled');
      
      // 测试重试
      cy.intercept('POST', '/api/save-settings', {
        statusCode: 200,
        body: { success: true }
      }).as('saveSettingsSuccess');
      
      cy.get('.error-retry-button').click();
      
      // 验证成功提示
      cy.get('.save-success-message')
        .should('be.visible')
        .and('contain.text', '设置已保存');
      
      // 测试道具不足时的弹窗
      // 模拟道具数量为0
      cy.window().then(win => {
        win.gameState = { props: { refresh: 0, hint: 0, bomb: 0 } };
      });
      
      cy.reload();
      cy.waitForGameLoad();
      cy.get('.mode-classic').click();
      
      // 尝试使用刷新道具
      cy.get('.prop-refresh').click();
      
      // 验证道具不足提示
      cy.get('.prop-insufficient-dialog')
        .should('be.visible')
        .and('contain.text', '道具不足');
      
      cy.get('.go-to-shop-button')
        .should('be.visible')
        .and('contain.text', '前往商城');
      
      // 测试商城弹窗
      cy.get('.go-to-shop-button').click();
      
      cy.get('.shop-dialog')
        .should('be.visible')
        .and('contain.text', '游戏商城');
      
      // 关闭商城
      cy.get('.close-shop-button').click();
      cy.get('.shop-dialog', { timeout: 2000 })
        .should('not.be.visible');
    });
  });

  describe('2.5 视觉回归测试 - 弹窗', () => {
    it('2.5.1 各种弹窗截图对比', () => {
      // 暂停菜单
      cy.get('.pause-button').click();
      cy.takeVisualSnapshot('pause-menu-dialog');
      cy.get('.resume-button').click();
      
      // 设置对话框
      cy.get('.pause-button').click();
      cy.get('.settings-button').click();
      cy.takeVisualSnapshot('settings-dialog-full');
      cy.get('.cancel-settings-button').click();
      cy.get('.resume-button').click();
      
      // 游戏结束弹窗（模拟胜利）
      cy.window().then(win => {
        win.dispatchEvent(new CustomEvent('game-over', {
          detail: { score: 12500, result: 'win' }
        }));
      });
      
      cy.get('.game-over-dialog', { timeout: 3000 })
        .should('be.visible');
      cy.takeVisualSnapshot('game-over-dialog-win-full');
      cy.get('.back-button').click();
      
      // 重新进入游戏
      cy.get('.mode-classic').click();
      
      // 道具确认弹窗
      cy.get('.prop-refresh').click();
      cy.takeVisualSnapshot('prop-confirm-dialog-full');
      cy.get('.cancel-button').click();
    });

    it('2.5.2 弹窗响应式设计测试', () => {
      const viewports = [
        { width: 375, height: 667, name: 'iPhone 12' },
        { width: 768, height: 1024, name: 'iPad' },
        { width: 1920, height: 1080, name: 'Desktop' }
      ];

      viewports.forEach(viewport => {
        cy.viewport(viewport.width, viewport.height);
        
        // 打开暂停菜单
        cy.get('.pause-button').click();
        cy.takeVisualSnapshot(`pause-menu-${viewport.name}`);
        cy.get('.resume-button').click();
        
        // 打开设置对话框
        cy.get('.pause-button').click();
        cy.get('.settings-button').click();
        cy.takeVisualSnapshot(`settings-dialog-${viewport.name}`);
        cy.get('.cancel-settings-button').click();
        cy.get('.resume-button').click();
      });
    });

    it('2.5.3 弹窗状态变化截图', () => {
      // 弹窗打开动画
      cy.get('.pause-button').click();
      // 等待动画开始
      cy.wait(100);
      cy.takeVisualSnapshot('pause-menu-opening');
      
      // 弹窗关闭动画
      cy.get('.resume-button').click();
      cy.wait(100);
      cy.takeVisualSnapshot('pause-menu-closing');
      
      // 按钮悬停状态
      cy.get('.pause-button').click();
      cy.get('.restart-button').realHover();
      cy.takeVisualSnapshot('pause-menu-button-hover');
      
      // 按钮点击状态
      cy.get('.restart-button').realMouseDown();
      cy.takeVisualSnapshot('pause-menu-button-active');
      cy.get('.restart-button').realMouseUp();
      
      cy.get('.resume-button').click();
    });
  });

  describe('2.6 性能测试 - 弹窗', () => {
    it('2.6.1 弹窗打开/关闭性能', () => {
      // 测量弹窗打开时间
      cy.measurePerformance('pause-menu-open', () => {
        cy.get('.pause-button').click();
        cy.get('.pause-dialog').should('be.visible');
      }).then(metrics => {
        expect(metrics.duration).to.be.lessThan(300); // <300ms
      });
      
      // 测量弹窗关闭时间
      cy.measurePerformance('pause-menu-close', () => {
        cy.get('.resume-button').click();
        cy.get('.pause-dialog').should('not.be.visible');
      }).then(metrics => {
        expect(metrics.duration).to.be.lessThan(300); // <300ms
      });
      
      // 测量设置对话框打开时间
      cy.get('.pause-button').click();
      cy.measurePerformance('settings-dialog-open', () => {
        cy.get('.settings-button').click();
        cy.get('.settings-dialog').should('be.visible');
      }).then(metrics => {
        expect(metrics.duration).to.be.lessThan(300); // <300ms
      });
      
      cy.get('.cancel-settings-button').click();
      cy.get('.resume-button').click();
    });

    it('2.6.2 弹窗交互性能', () => {
      cy.get('.pause-button').click();
      
      // 测量按钮点击响应
      cy.measurePerformance('dialog-button-click', () => {
        cy.get('.settings-button').click();
        cy.get('.settings-dialog').should('be.visible');
      }).then(metrics => {
        expect(metrics.duration).to.be.lessThan(200); // <200ms
      });
      
      // 测量表单交互性能
      cy.measurePerformance('dialog-form-interaction', () => {
        cy.get('.volume-slider')
          .invoke('val', 75)
          .trigger('change');
        cy.get('.volume-value').should('contain.text', '75%');
      }).then(metrics => {
        expect(metrics.duration).to.be.lessThan(100); // <100ms
      });
      
      cy.get('.cancel-settings-button').click();
      cy.get('.resume-button').click();
    });

    it('2.6.3 弹窗内存占用', () => {
      let initialMemory = 0;
      
      cy.window().then(win => {
        if (win.performance && win.performance.memory) {
          initialMemory = win.performance.memory.usedJSHeapSize;
        }
      });
      
      // 打开和关闭多个弹窗
      for (let i = 0; i < 5; i++) {
        cy.get('.pause-button').click();
        cy.wait(100);
        cy.get('.resume-button').click();
        cy.wait(100);
      }
      
      // 检查内存增长
      cy.window().then(win => {
        if (win.performance && win.performance.memory) {
          const currentMemory = win.performance.memory.usedJSHeapSize;
          const memoryIncrease = (currentMemory - initialMemory) / (1024 * 1024); // MB
          
          cy.log(`弹窗操作内存增长: ${memoryIncrease.toFixed(2)}MB`);
          expect(memoryIncrease).to.be.lessThan(10); // 增长应小于10MB
        }
      });
    });
  });
});