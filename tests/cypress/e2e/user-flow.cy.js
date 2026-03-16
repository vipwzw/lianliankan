/// <reference types="cypress" />

describe('连连看微信小游戏 - 用户流程测试', () => {
  describe('2.4 用户流程测试', () => {
    describe('2.4.1 完整游戏流程', () => {
      it('2.4.1.1 微信登录 → 选择模式 → 游戏进行 → 游戏结束 → 分享 → 返回主菜单', () => {
        // 步骤1: 模拟微信登录
        cy.visitGame();
        cy.mockWechatLogin({
          nickName: '测试玩家',
          avatarUrl: 'https://example.com/test-avatar.jpg'
        });
        
        // 验证登录成功
        cy.get('.user-nickname')
          .should('be.visible')
          .and('contain.text', '测试玩家');
        
        cy.get('.user-avatar')
          .should('have.attr', 'src')
          .and('include', 'test-avatar.jpg');
        
        // 步骤2: 选择游戏模式
        cy.get('.mode-classic').click();
        cy.get('.game-container', { timeout: 3000 })
          .should('be.visible');
        
        // 验证游戏界面加载完成
        cy.get('.game-board').should('be.visible');
        cy.get('.game-tile').should('have.length', 96);
        
        // 步骤3: 进行游戏
        cy.findMatchableTiles().then(pairs => {
          expect(pairs.length).to.be.greaterThan(0);
          
          // 进行5次匹配
          for (let i = 0; i < Math.min(5, pairs.length); i++) {
            const pair = pairs[i];
            cy.wrap(pair.tile1).click();
            cy.wrap(pair.tile2).click();
            cy.wait(300);
          }
        });
        
        // 验证游戏进行中
        cy.get('.score-value').invoke('text').then(score => {
          expect(parseInt(score)).to.be.greaterThan(0);
        });
        
        // 步骤4: 使用道具
        cy.get('.prop-hint').click();
        cy.get('.hint-count').should('contain.text', '4');
        
        // 步骤5: 暂停游戏
        cy.get('.pause-button').click();
        cy.get('.pause-dialog').should('be.visible');
        cy.get('.resume-button').click();
        
        // 步骤6: 模拟游戏结束（胜利）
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
        
        // 验证游戏结束弹窗
        cy.get('.game-over-dialog', { timeout: 3000 })
          .should('be.visible');
        
        cy.get('.final-score')
          .should('contain.text', '12500');
        
        // 步骤7: 分享成绩
        cy.mockWechatShare();
        cy.get('.share-button').click();
        
        cy.get('.share-dialog')
          .should('be.visible')
          .and('contain.text', '分享到微信');
        
        // 模拟分享成功
        cy.get('.share-confirm').click();
        cy.get('.share-success-message')
          .should('be.visible')
          .and('contain.text', '分享成功');
        
        // 步骤8: 返回主菜单
        cy.get('.back-button').click();
        cy.get('.main-menu', { timeout: 2000 })
          .should('be.visible');
        
        // 验证返回主菜单后状态
        cy.get('.game-title').should('be.visible');
        cy.get('.user-nickname').should('contain.text', '测试玩家');
        
        // 视觉快照 - 完整流程
        cy.takeVisualSnapshot('complete-game-flow');
      });

      it('2.4.1.2 不同游戏模式完整流程', () => {
        const gameModes = [
          { selector: '.mode-time-challenge', name: '限时挑战' },
          { selector: '.mode-level', name: '闯关模式' }
        ];
        
        gameModes.forEach(mode => {
          cy.log(`测试 ${mode.name} 模式完整流程`);
          
          // 访问游戏
          cy.visitGame();
          cy.waitForGameLoad();
          
          // 选择模式
          cy.get(mode.selector).click();
          
          // 验证模式特定界面
          if (mode.name === '限时挑战') {
            cy.get('.time-challenge-container').should('be.visible');
            cy.get('.time-limit').should('contain.text', '60'); // 60秒限时
          } else if (mode.name === '闯关模式') {
            cy.get('.level-select-container').should('be.visible');
            cy.get('.level-1').should('be.visible');
          }
          
          // 开始游戏
          cy.get('.start-game-button').click();
          cy.get('.game-container').should('be.visible');
          
          // 进行简单游戏
          cy.findMatchableTiles().then(pairs => {
            if (pairs.length > 0) {
              const pair = pairs[0];
              cy.wrap(pair.tile1).click();
              cy.wrap(pair.tile2).click();
              cy.wait(300);
            }
          });
          
          // 返回主菜单
          cy.get('.pause-button').click();
          cy.get('.back-to-menu-button').click();
          cy.get('.main-menu', { timeout: 2000 })
            .should('be.visible');
          
          // 视觉快照
          cy.takeVisualSnapshot(`complete-flow-${mode.name}`);
        });
      });
    });

    describe('2.4.2 道具使用流程', () => {
      beforeEach(() => {
        cy.visitGame();
        cy.waitForGameLoad();
        cy.get('.mode-classic').click();
        cy.get('.game-container', { timeout: 3000 }).should('be.visible');
      });

      it('2.4.2.1 提示道具使用流程', () => {
        // 记录初始提示数量
        cy.get('.hint-count').invoke('text').then(initialCount => {
          const initial = parseInt(initialCount);
          
          // 使用提示道具
          cy.get('.prop-hint').click();
          
          // 验证提示效果
          cy.get('.hint-effect')
            .should('be.visible')
            .and('have.class', 'highlight-pair');
          
          // 验证高亮显示一对可匹配图案
          cy.get('.game-tile.highlighted').should('have.length', 2);
          
          // 验证提示数量减少
          cy.get('.hint-count').invoke('text').then(newCount => {
            expect(parseInt(newCount)).to.equal(initial - 1);
          });
          
          // 点击高亮的图案进行匹配
          cy.get('.game-tile.highlighted').first().click();
          cy.get('.game-tile.highlighted').last().click();
          
          // 验证匹配成功
          cy.get('.game-tile.highlighted').should('not.exist');
          cy.get('.score-value').invoke('text').then(score => {
            expect(parseInt(score)).to.be.greaterThan(0);
          });
          
          // 视觉快照
          cy.takeVisualSnapshot('hint-prop-usage');
        });
      });

      it('2.4.2.2 刷新道具使用流程', () => {
        // 记录初始棋盘状态
        let initialTileTypes = [];
        cy.get('.game-tile').each($tile => {
          initialTileTypes.push($tile.attr('data-type'));
        }).then(() => {
          // 使用刷新道具
          cy.get('.prop-refresh').click();
          
          // 确认使用
          cy.get('.confirm-button').click();
          
          // 验证刷新效果
          cy.get('.refresh-effect')
            .should('be.visible');
          
          // 等待刷新完成
          cy.wait(1000);
          
          // 验证棋盘发生变化
          let newTileTypes = [];
          cy.get('.game-tile').each($tile => {
            newTileTypes.push($tile.attr('data-type'));
          }).then(() => {
            // 验证棋盘已重新排列（至少有一些不同）
            let differences = 0;
            for (let i = 0; i < initialTileTypes.length; i++) {
              if (initialTileTypes[i] !== newTileTypes[i]) {
                differences++;
              }
            }
            expect(differences).to.be.greaterThan(10); // 至少10个图案位置变化
            
            // 验证刷新数量减少
            cy.get('.refresh-count').should('contain.text', '2');
            
            // 视觉快照
            cy.takeVisualSnapshot('refresh-prop-usage');
          });
        });
      });

      it('2.4.2.3 炸弹道具使用流程', () => {
        // 记录初始棋盘上的图案数量
        cy.get('.game-tile:not(.matched)').should('have.length', 96);
        
        // 使用炸弹道具
        cy.get('.prop-bomb').click();
        
        // 选择要消除的图案
        cy.get('.game-tile').first().click();
        
        // 验证炸弹效果
        cy.get('.bomb-effect')
          .should('be.visible');
        
        // 等待消除完成
        cy.wait(800);
        
        // 验证图案被消除（炸弹通常消除3x3区域）
        cy.get('.game-tile.matched').should('have.length.at.least', 5);
        
        // 验证炸弹数量减少
        cy.get('.bomb-count').should('contain.text', '1');
        
        // 验证分数增加
        cy.get('.score-value').invoke('text').then(score => {
          expect(parseInt(score)).to.be.greaterThan(0);
        });
        
        // 视觉快照
        cy.takeVisualSnapshot('bomb-prop-usage');
      });

      it('2.4.2.4 道具组合使用流程', () => {
        // 组合使用多种道具
        cy.log('测试道具组合使用');
        
        // 1. 先使用提示道具
        cy.get('.prop-hint').click();
        cy.get('.hint-count').should('contain.text', '4');
        
        // 2. 使用刷新道具
        cy.get('.prop-refresh').click();
        cy.get('.confirm-button').click();
        cy.get('.refresh-count').should('contain.text', '2');
        
        // 3. 使用炸弹道具
        cy.get('.prop-bomb').click();
        cy.get('.game-tile').first().click();
        cy.get('.bomb-count').should('contain.text', '1');
        
        // 验证游戏状态
        cy.get('.score-value').invoke('text').then(score => {
          expect(parseInt(score)).to.be.greaterThan(0);
        });
        
        // 验证道具数量正确更新
        cy.get('.hint-count').should('contain.text', '4');
        cy.get('.refresh-count').should('contain.text', '2');
        cy.get('.bomb-count').should('contain.text', '1');
        
        // 视觉快照
        cy.takeVisualSnapshot('props-combination-usage');
      });
    });

    describe('2.4.3 异常流程测试', () => {
      beforeEach(() => {
        cy.visitGame();
        cy.waitForGameLoad();
      });

      it('2.4.3.1 网络中断处理', () => {
        // 模拟网络中断
        cy.intercept('GET', '/api/game-data', {
          statusCode: 0,
          forceNetworkError: true
        }).as('networkError');
        
        // 尝试开始游戏
        cy.get('.mode-classic').click();
        
        // 验证网络错误处理
        cy.get('.network-error-dialog', { timeout: 5000 })
          .should('be.visible')
          .and('contain.text', '网络连接失败');
        
        // 验证重试按钮
        cy.get('.retry-connection-button')
          .should('be.visible')
          .and('be.enabled');
        
        // 恢复网络并重试
        cy.intercept('GET', '/api/game-data', {
          statusCode: 200,
          body: { success: true }
        }).as('networkRecovered');
        
        cy.get('.retry-connection-button').click();
        
        // 验证游戏正常加载
        cy.get('.game-container', { timeout: 3000 })
          .should('be.visible');
        
        // 视觉快照
        cy.takeVisualSnapshot('network-error-handling');
      });

      it('2.4.3.2 支付失败处理', () => {
        // 进入商城
        cy.get('.shop-button').click();
        cy.get('.shop-dialog').should('be.visible');
        
        // 选择商品
        cy.get('.product-1').click();
        cy.get('.buy-button').click();
        
        // 模拟支付失败
        cy.window().then(win => {
          if (win.wx) {
            win.wx.requestPayment = cy.stub().rejects({
              errMsg: '支付失败: 用户取消'
            });
          }
        });
        
        // 确认购买
        cy.get('.confirm-purchase').click();
        
        // 验证支付失败处理
        cy.get('.payment-error-dialog', { timeout: 3000 })
          .should('be.visible')
          .and('contain.text', '支付失败');
        
        // 验证重试和取消按钮
        cy.get('.retry-payment-button')
          .should('be.visible')
          .and('be.enabled');
        
        cy.get('.cancel-payment-button')
          .should('be.visible')
          .and('be.enabled');
        
        // 测试取消支付
        cy.get('.cancel-payment-button').click();
        cy.get('.shop-dialog').should('be.visible');
        
        // 视觉快照
        cy.takeVisualSnapshot('payment-error-handling');
      });

      it('2.4.3.3 登录异常处理', () => {
        // 模拟登录失败
        cy.window().then(win => {
          if (win.wx) {
            win.wx.login = cy.stub().rejects({
              errMsg: '登录失败: 网络异常'
            });
          }
        });
        
        // 重新加载页面触发登录
        cy.reload();
        
        // 验证登录错误处理
        cy.get('.login-error-dialog', { timeout: 5000 })
          .should('be.visible')
          .and('contain.text', '登录失败');
        
        // 验证游客模式选项
        cy.get('.guest-mode-button')
          .should('be.visible')
          .and('contain.text', '游客模式进入');
        
        // 测试游客模式
        cy.get('.guest-mode-button').click();
        
        // 验证游客模式功能
        cy.get('.main-menu', { timeout: 3000 })
          .should('be.visible');
        
        cy.get('.user-nickname')
          .should('contain.text', '游客');
        
        // 验证功能限制提示
        cy.get('.guest-limitation-notice')
          .should('be.visible')
          .and('contain.text', '部分功能受限');
        
        // 视觉快照
        cy.takeVisualSnapshot('login-error-handling');
      });

      it('2.4.3.4 游戏数据丢失恢复', () => {
        // 进入游戏并取得一些进展
        cy.get('.mode-classic').click();
        cy.get('.game-container', { timeout: 3000 }).should('be.visible');
        
        // 进行一些游戏操作
        cy.findMatchableTiles().then(pairs => {
          if (pairs.length > 0) {
            const pair = pairs[0];
            cy.wrap(pair.tile1).click();
            cy.wrap(pair.tile2).click();
            cy.wait(300);
          }
        });
        
        // 记录当前分数
        let currentScore = 0;
        cy.get('.score-value').invoke('text').then(score => {
          currentScore = parseInt(score);
          
          // 模拟游戏崩溃/刷新
          cy.reload();
          
          // 验证游戏恢复机制
          cy.get('.game-recovery-dialog', { timeout: 5000 })
            .should('be.visible')
            .and('contain.text', '检测到未完成的游戏');
          
          // 验证恢复选项
          cy.get('.recover-game-button')
            .should('be.visible')
            .and('contain.text', '恢复游戏');
          
          cy.get('.new-game-button')
            .should('be.visible')
            .and('contain.text', '重新开始');
          
          // 测试恢复游戏
          cy.get('.recover-game-button').click();
          
          // 验证游戏状态恢复
          cy.get('.game-container', { timeout: 3000 })
            .should('be.visible');
          
          cy.get('.score-value').invoke('text').then(recoveredScore => {
            expect(parseInt(recoveredScore)).to.equal(currentScore);
          });
          
          // 视觉快照
          cy.takeVisualSnapshot('game-recovery-handling');
        });
      });

      it('2.4.3.5 服务器维护处理', () => {
        // 模拟服务器维护
        cy.intercept('GET', '/api/*', {
          statusCode: 503,
          body: {
            error: '服务器维护中',
            maintenance: true,
            estimatedRestoreTime: '2024-01-01T12:00:00Z'
          }
        }).as('serverMaintenance');
        
        // 尝试进行需要服务器交互的操作
        cy.get('.leaderboard-button').click();
        
        // 验证维护提示
        cy.get('.maintenance-dialog', { timeout: 3000 })
          .should('be.visible')
          .and('contain.text', '服务器维护中');
        
        // 验证预计恢复时间
        cy.get('.estimated-restore-time')
          .should('be.visible')
          .and('contain.text', '预计恢复');
        
        // 验证离线模式选项
        cy.get('.offline-mode-button')
          .should('be.visible')
          .and('contain.text', '进入离线模式');
        
        // 测试离线模式
        cy.get('.offline-mode-button').click();
        
        // 验证离线模式功能
        cy.get('.offline-mode-notice')
          .should('be.visible')
          .and('contain.text', '离线模式');
        
        // 验证部分功能受限
        cy.get('.feature-limited-notice')
          .should('be.visible');
        
        // 视觉快照
        cy.takeVisualSnapshot('server-maintenance-handling');
      });
    });

    describe('2.4.4 边界情况流程', () => {
      it('2.4.4.1 快速连续操作', () => {
        cy.visitGame();
        cy.waitForGameLoad();
        cy.get('.mode-classic').click();
        cy.get('.game-container', { timeout: 3000 }).should('be.visible');
        
        // 快速连续点击多个图案
        cy.get('.game-tile').then($tiles => {
          const tiles = $tiles.toArray();
          
          // 快速点击前10个图案
          for (let i = 0; i < 10; i++) {
            cy.wrap(tiles[i]).click();
            cy.wait(50); // 非常短的间隔
          }
        });
        
        // 验证游戏没有崩溃
        cy.get('.game-container').should('be.visible');
        cy.get('.game-board').should('be.visible');
        
        // 验证游戏状态正常
        cy.get('.score-value').should('exist');
        cy.get('.timer-value').should('exist');
        
        // 快速连续使用道具
        cy.get('.prop-hint').click();
        cy.wait(100);
        cy.get('.prop-refresh').click();
        cy.get('.confirm-button').click();
        
        // 验证道具使用正常
        cy.get('.hint-count').should('contain.text', '4');
        cy.get('.refresh-count').should('contain.text', '2');
      });

      it('2.4.4.2 长时间游戏会话', () => {
        cy.visitGame();
        cy.waitForGameLoad();
        cy.get('.mode-classic').click();
        cy.get('.game-container', { timeout: 3000 }).should('be.visible');
        
        // 模拟长时间游戏（通过快速匹配）
        const startTime = Date.now();
        const duration = 120000; // 2分钟
        
        // 持续进行游戏操作
        const playGame = () => {
          cy.findMatchableTiles().then(pairs => {
            if (pairs.length > 0 && Date.now() - startTime < duration) {
              const pair = pairs[0];
              cy.wrap(pair.tile1).click();
              cy.wrap(pair.tile2).click();
              cy.wait(500);
              playGame(); // 递归继续
            }
          });
        };
        
        // 开始长时间游戏
        playGame();
        
        // 等待一段时间后检查游戏状态
        cy.wait(duration + 5000);
        
        // 验证游戏没有崩溃
        cy.get('.game-container').should('be.visible');
        
        // 验证性能指标
        cy.window().then(win => {
          if (win.performance && win.performance.memory) {
            const memory = win.performance.memory.usedJSHeapSize / (1024 * 1024);
            cy.log(`长时间游戏后内存使用: ${memory.toFixed(2)}MB`);
            expect(memory).to.be.lessThan(200); // <200MB
          }
        });
        
        // 验证游戏可以正常结束
        cy.get('.pause-button').click();
        cy.get('.back-to-menu-button').click();
        cy.get('.main-menu', { timeout: 2000 })
          .should('be.visible');
      });

      it('2.4.4.3 低电量模式处理', () => {
        // 模拟低电量模式
        cy.window().then(win => {
          Object.defineProperty(win.navigator, 'getBattery', {
            value: () => Promise.resolve({
              level: 0.1, // 10%电量
              charging: false,
              addEventListener: () => {}
            }),
            configurable: true
          });
        });
        
        cy.visitGame();
        cy.waitForGameLoad();
        
        // 验证低电量提示
        cy.get('.low-battery-warning', { timeout: 3000 })
          .should('be.visible')
          .and('contain.text', '电量不足');
        
        // 验证省电模式选项
        cy.get('.power-save-mode-button')
          .should('be.visible')
          .and('be.enabled');
        
        // 测试省电模式
        cy.get('.power-save-mode-button').click();
        
        // 验证省电模式生效
        cy.get('.power-save-mode-active')
          .should('be.visible')
          .and('contain.text', '省电模式');
        
        // 验证视觉效果简化
        cy.get('.simplified-effects-notice')
          .should('be.visible');
        
        // 视觉快照
        cy.takeVisualSnapshot('low-battery-handling');
      });
    });
  });

  describe('2.5 视觉回归测试 - 用户流程', () => {
    it('2.5.1 关键用户流程截图', () => {
      // 完整登录流程
      cy.visitGame();
      cy.mockWechatLogin();
      cy.takeVisualSnapshot('user-flow-login');
      
      // 游戏选择流程
      cy.get('.mode-classic').click();
      cy.takeVisualSnapshot('user-flow-mode-selection');
      
      // 游戏进行中
      cy.findMatchableTiles().then(pairs => {
        if (pairs.length > 0) {
          const pair = pairs[0];
          cy.wrap(pair.tile1).click();
          cy.takeVisualSnapshot('user-flow-tile-selected');
          cy.wrap(pair.tile2).click();
          cy.wait(300);
          cy.takeVisualSnapshot('user-flow-tiles-matched');
        }
      });
      
      // 道具使用流程
      cy.get('.prop-hint').click();
      cy.takeVisualSnapshot('user-flow-hint-used');
      
      // 游戏结束流程
      cy.window().then(win => {
        win.dispatchEvent(new CustomEvent('game-over', {
          detail: { score: 8500, result: 'win' }
        }));
      });
      
      cy.get('.game-over-dialog', { timeout: 3000 })
        .should('be.visible');
      cy.takeVisualSnapshot('user-flow-game-over');
      
      // 分享流程
      cy.get('.share-button').click();
      cy.takeVisualSnapshot('user-flow-sharing');
      cy.get('.share-cancel').click();
      
      // 返回主菜单
      cy.get('.back-button').click();
      cy.takeVisualSnapshot('user-flow-back-to-menu');
    });

    it('2.5.2 异常流程截图', () => {
      // 网络错误流程
      cy.intercept('GET', '/api/game-data', {
        statusCode: 0,
        forceNetworkError: true
      });
      
      cy.visitGame();
      cy.get('.mode-classic').click();
      
      cy.get('.network-error-dialog', { timeout: 5000 })
        .should('be.visible');
      cy.takeVisualSnapshot('user-flow-network-error');
      
      // 恢复页面
      cy.reload();
      cy.waitForGameLoad();
      
      // 支付错误流程
      cy.get('.shop-button').click();
      cy.get('.buy-button').first().click();
      
      cy.window().then(win => {
        if (win.wx) {
          win.wx.requestPayment = cy.stub().rejects({
            errMsg: '支付失败'
          });
        }
      });
      
      cy.get('.confirm-purchase').click();
      cy.get('.payment-error-dialog', { timeout: 3000 })
        .should('be.visible');
      cy.takeVisualSnapshot('user-flow-payment-error');
    });
  });

  describe('2.6 性能测试 - 用户流程', () => {
    it('2.6.1 完整用户流程性能', () => {
      cy.measurePerformance('complete-user-journey', () => {
        // 登录
        cy.visitGame();
        cy.mockWechatLogin();
        cy.get('.user-nickname').should('contain.text', '测试用户');
        
        // 选择模式
        cy.get('.mode-classic').click();
        cy.get('.game-container').should('be.visible');
        
        // 进行游戏
        cy.findMatchableTiles().then(pairs => {
          if (pairs.length > 0) {
            const pair = pairs[0];
            cy.wrap(pair.tile1).click();
            cy.wrap(pair.tile2).click();
            cy.wait(300);
          }
        });
        
        // 使用道具
        cy.get('.prop-hint').click();
        
        // 游戏结束
        cy.window().then(win => {
          win.dispatchEvent(new CustomEvent('game-over', {
            detail: { score: 5000, result: 'win' }
          }));
        });
        
        cy.get('.game-over-dialog').should('be.visible');
        
        // 返回主菜单
        cy.get('.back-button').click();
        cy.get('.main-menu').should('be.visible');
      }).then(metrics => {
        cy.log(`完整用户流程时间: ${metrics.duration}ms`);
        // 完整流程应该在合理时间内完成
        expect(metrics.duration).to.be.lessThan(30000); // <30秒
      });
    });

    it('2.6.2 关键路径性能', () => {
      // 测量登录到开始游戏的时间
      cy.measurePerformance('login-to-game-start', () => {
        cy.visitGame();
        cy.mockWechatLogin();
        cy.get('.mode-classic').click();
        cy.get('.game-container').should('be.visible');
        cy.get('.game-tile').should('have.length', 96);
      }).then(metrics => {
        expect(metrics.duration).to.be.lessThan(5000); // <5秒
      });
      
      // 测量游戏匹配响应时间
      cy.visitGame();
      cy.waitForGameLoad();
      cy.get('.mode-classic').click();
      
      cy.measurePerformance('tile-matching-response', () => {
        cy.findMatchableTiles().then(pairs => {
          if (pairs.length > 0) {
            const pair = pairs[0];
            cy.wrap(pair.tile1).click();
            cy.wrap(pair.tile2).click();
            cy.get('.score-value').should('not.contain.text', '0');
          }
        });
      }).then(metrics => {
        expect(metrics.duration).to.be.lessThan(1000); // <1秒
      });
      
      // 测量道具使用响应时间
      cy.measurePerformance('prop-usage-response', () => {
        cy.get('.prop-hint').click();
        cy.get('.hint-effect').should('be.visible');
      }).then(metrics => {
        expect(metrics.duration).to.be.lessThan(500); // <500ms
      });
    });

    it('2.6.3 用户流程内存监控', () => {
      const memoryReadings = [];
      
      // 记录初始内存
      cy.window().then(win => {
        if (win.performance && win.performance.memory) {
          memoryReadings.push({
            stage: 'initial',
            memory: win.performance.memory.usedJSHeapSize
          });
        }
      });
      
      // 登录
      cy.visitGame();
      cy.mockWechatLogin();
      
      cy.window().then(win => {
        if (win.performance && win.performance.memory) {
          memoryReadings.push({
            stage: 'after-login',
            memory: win.performance.memory.usedJSHeapSize
          });
        }
      });
      
      // 进入游戏
      cy.get('.mode-classic').click();
      
      cy.window().then(win => {
        if (win.performance && win.performance.memory) {
          memoryReadings.push({
            stage: 'in-game',
            memory: win.performance.memory.usedJSHeapSize
          });
        }
      });
      
      // 进行游戏操作
      cy.findMatchableTiles().then(pairs => {
        if (pairs.length > 2) {
          for (let i = 0; i < 3; i++) {
            const pair = pairs[i];
            cy.wrap(pair.tile1).click();
            cy.wrap(pair.tile2).click();
            cy.wait(300);
          }
        }
      });
      
      cy.window().then(win => {
        if (win.performance && win.performance.memory) {
          memoryReadings.push({
            stage: 'after-gameplay',
            memory: win.performance.memory.usedJSHeapSize
          });
        }
      });
      
      // 分析内存增长
      const initialMemory = memoryReadings[0]?.memory || 0;
      const finalMemory = memoryReadings[memoryReadings.length - 1]?.memory || 0;
      const memoryIncrease = (finalMemory - initialMemory) / (1024 * 1024); // MB
      
      cy.log(`用户流程内存增长: ${memoryIncrease.toFixed(2)}MB`);
      expect(memoryIncrease).to.be.lessThan(50); // 增长应小于50MB
      
      // 记录性能数据
      cy.task('logPerformance', 'user-flow-memory', {
        readings: memoryReadings,
        totalIncrease: memoryIncrease,
        timestamp: new Date().toISOString()
      });
    });
  });
});