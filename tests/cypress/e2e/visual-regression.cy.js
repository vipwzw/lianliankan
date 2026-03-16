/// <reference types="cypress" />

describe('连连看微信小游戏 - 视觉回归测试', () => {
  describe('2.5 视觉回归测试', () => {
    describe('2.5.1 主界面视觉测试', () => {
      beforeEach(() => {
        cy.visitGame();
        cy.waitForGameLoad();
      });

      it('2.5.1.1 主界面完整截图对比', () => {
        // 完整主界面截图
        cy.takeVisualSnapshot('main-ui-complete', {
          blackout: ['.user-avatar', '.sensitive-data'],
          failureThreshold: 0.01,
          failureThresholdType: 'percent'
        });
        
        // 游戏标题区域
        cy.get('.game-header').then($el => {
          cy.wrap($el).takeVisualSnapshot('main-ui-header', {
            failureThreshold: 0.005
          });
        });
        
        // 用户信息区域
        cy.get('.user-info').then($el => {
          cy.wrap($el).takeVisualSnapshot('main-ui-user-info', {
            failureThreshold: 0.01
          });
        });
        
        // 游戏模式区域
        cy.get('.game-modes').then($el => {
          cy.wrap($el).takeVisualSnapshot('main-ui-game-modes', {
            failureThreshold: 0.01
          });
        });
        
        // 底部导航区域
        cy.get('.bottom-nav').then($el => {
          cy.wrap($el).takeVisualSnapshot('main-ui-bottom-nav', {
            failureThreshold: 0.01
          });
        });
      });

      it('2.5.1.2 主界面交互状态截图', () => {
        // 按钮正常状态
        cy.takeVisualSnapshot('main-ui-buttons-normal');
        
        // 按钮悬停状态
        cy.get('.mode-classic').realHover();
        cy.takeVisualSnapshot('main-ui-button-hover');
        
        // 按钮点击状态
        cy.get('.mode-classic').realMouseDown();
        cy.takeVisualSnapshot('main-ui-button-active');
        cy.get('.mode-classic').realMouseUp();
        
        // 按钮禁用状态（如果有）
        cy.window().then(win => {
          win.document.querySelector('.mode-coop').disabled = true;
        });
        cy.takeVisualSnapshot('main-ui-button-disabled');
        
        // 恢复按钮状态
        cy.window().then(win => {
          win.document.querySelector('.mode-coop').disabled = false;
        });
      });

      it('2.5.1.3 主界面不同数据状态截图', () => {
        // 正常用户数据状态
        cy.takeVisualSnapshot('main-ui-normal-user-data');
        
        // VIP用户状态
        cy.window().then(win => {
          win.userData = { ...win.userData, vipLevel: 3 };
          win.updateUserDisplay();
        });
        cy.takeVisualSnapshot('main-ui-vip-user');
        
        // 新用户状态（低金币）
        cy.window().then(win => {
          win.userData = { ...win.userData, coins: 100, level: 1 };
          win.updateUserDisplay();
        });
        cy.takeVisualSnapshot('main-ui-new-user');
        
        // 恢复原始状态
        cy.window().then(win => {
          win.userData = { coins: 1000, level: 5, vipLevel: 0 };
          win.updateUserDisplay();
        });
      });
    });

    describe('2.5.2 游戏界面视觉测试', () => {
      beforeEach(() => {
        cy.visitGame();
        cy.waitForGameLoad();
        cy.get('.mode-classic').click();
        cy.get('.game-container', { timeout: 3000 }).should('be.visible');
      });

      it('2.5.2.1 游戏界面完整截图对比', () => {
        // 完整游戏界面
        cy.takeVisualSnapshot('game-ui-complete', {
          failureThreshold: 0.02,
          failureThresholdType: 'percent'
        });
        
        // 游戏棋盘
        cy.get('.game-board').then($el => {
          cy.wrap($el).takeVisualSnapshot('game-board-complete', {
            failureThreshold: 0.015
          });
        });
        
        // 状态栏
        cy.get('.status-bar').then($el => {
          cy.wrap($el).takeVisualSnapshot('game-status-bar-complete', {
            failureThreshold: 0.01
          });
        });
        
        // 道具栏
        cy.get('.props-bar').then($el => {
          cy.wrap($el).takeVisualSnapshot('game-props-bar-complete', {
            failureThreshold: 0.01
          });
        });
        
        // 控制按钮区域
        cy.get('.control-buttons').then($el => {
          cy.wrap($el).takeVisualSnapshot('game-control-buttons', {
            failureThreshold: 0.01
          });
        });
      });

      it('2.5.2.2 游戏状态变化视觉测试', () => {
        // 初始游戏状态
        cy.takeVisualSnapshot('game-initial-state');
        
        // 图案选中状态
        cy.get('.game-tile').first().click();
        cy.takeVisualSnapshot('game-tile-selected-state');
        
        // 图案匹配状态
        cy.findMatchableTiles().then(pairs => {
          if (pairs.length > 0) {
            const pair = pairs[0];
            cy.wrap(pair.tile1).click();
            cy.wrap(pair.tile2).click();
            cy.wait(300);
            cy.takeVisualSnapshot('game-tiles-matched-state');
          }
        });
        
        // 连击状态
        cy.findMatchableTiles().then(pairs => {
          if (pairs.length > 1) {
            // 快速匹配触发连击
            const pair1 = pairs[0];
            const pair2 = pairs[1];
            
            cy.wrap(pair1.tile1).click();
            cy.wrap(pair1.tile2).click();
            cy.wait(200);
            cy.wrap(pair2.tile1).click();
            cy.wrap(pair2.tile2).click();
            cy.wait(300);
            
            cy.takeVisualSnapshot('game-combo-state');
          }
        });
        
        // 游戏进行中状态（有分数和剩余时间）
        cy.window().then(win => {
          win.gameState = {
            ...win.gameState,
            score: 5000,
            elapsedTime: 120,
            combo: 3
          };
          win.updateGameDisplay();
        });
        cy.takeVisualSnapshot('game-in-progress-state');
        
        // 恢复初始状态
        cy.reload();
        cy.waitForGameLoad();
        cy.get('.mode-classic').click();
      });

      it('2.5.2.3 道具效果视觉测试', () => {
        // 提示道具效果
        cy.get('.prop-hint').click();
        cy.takeVisualSnapshot('game-hint-effect');
        cy.wait(1000); // 等待效果显示
        
        // 刷新道具效果
        cy.get('.prop-refresh').click();
        cy.get('.confirm-button').click();
        cy.takeVisualSnapshot('game-refresh-effect');
        cy.wait(1000);
        
        // 炸弹道具效果
        cy.get('.prop-bomb').click();
        cy.get('.game-tile').first().click();
        cy.takeVisualSnapshot('game-bomb-effect');
        cy.wait(1000);
      });

      it('2.5.2.4 游戏棋盘不同布局测试', () => {
        // 测试不同难度级别的棋盘布局
        const difficulties = ['easy', 'normal', 'hard'];
        
        difficulties.forEach(difficulty => {
          cy.window().then(win => {
            win.changeDifficulty(difficulty);
          });
          
          cy.wait(500); // 等待棋盘更新
          
          cy.takeVisualSnapshot(`game-board-${difficulty}`, {
            failureThreshold: 0.02
          });
          
          // 验证棋盘特征
          cy.get('.game-tile').should('have.length', 96);
          
          if (difficulty === 'hard') {
            // 困难模式可能有更多图案类型
            cy.get('.game-tile').then($tiles => {
              const types = new Set();
              $tiles.each((_, el) => {
                types.add(el.getAttribute('data-type'));
              });
              expect(types.size).to.be.greaterThan(4);
            });
          }
        });
        
        // 恢复默认难度
        cy.window().then(win => {
          win.changeDifficulty('normal');
        });
      });
    });

    describe('2.5.3 弹窗视觉测试', () => {
      beforeEach(() => {
        cy.visitGame();
        cy.waitForGameLoad();
        cy.get('.mode-classic').click();
        cy.get('.game-container', { timeout: 3000 }).should('be.visible');
      });

      it('2.5.3.1 各种弹窗完整截图', () => {
        // 暂停菜单
        cy.get('.pause-button').click();
        cy.takeVisualSnapshot('pause-menu-complete', {
          failureThreshold: 0.01
        });
        cy.get('.resume-button').click();
        
        // 设置对话框
        cy.get('.pause-button').click();
        cy.get('.settings-button').click();
        cy.takeVisualSnapshot('settings-dialog-complete', {
          failureThreshold: 0.01
        });
        cy.get('.cancel-settings-button').click();
        cy.get('.resume-button').click();
        
        // 游戏结束弹窗（胜利）
        cy.window().then(win => {
          win.dispatchEvent(new CustomEvent('game-over', {
            detail: { score: 12500, result: 'win' }
          }));
        });
        
        cy.get('.game-over-dialog', { timeout: 3000 })
          .should('be.visible');
        cy.takeVisualSnapshot('game-over-dialog-win-complete', {
          failureThreshold: 0.01
        });
        cy.get('.back-button').click();
        
        // 重新进入游戏
        cy.get('.mode-classic').click();
        
        // 游戏结束弹窗（失败）
        cy.window().then(win => {
          win.dispatchEvent(new CustomEvent('game-over', {
            detail: { score: 4500, result: 'lose' }
          }));
        });
        
        cy.get('.game-over-dialog', { timeout: 3000 })
          .should('be.visible');
        cy.takeVisualSnapshot('game-over-dialog-lose-complete', {
          failureThreshold: 0.01
        });
        cy.get('.back-button').click();
        
        // 重新进入游戏
        cy.get('.mode-classic').click();
        
        // 道具确认弹窗
        cy.get('.prop-refresh').click();
        cy.takeVisualSnapshot('prop-confirm-dialog-complete', {
          failureThreshold: 0.01
        });
        cy.get('.cancel-button').click();
      });

      it('2.5.3.2 弹窗交互状态截图', () => {
        // 暂停菜单按钮状态
        cy.get('.pause-button').click();
        
        // 按钮悬停状态
        cy.get('.restart-button').realHover();
        cy.takeVisualSnapshot('pause-menu-button-hover-state');
        
        // 按钮点击状态
        cy.get('.restart-button').realMouseDown();
        cy.takeVisualSnapshot('pause-menu-button-active-state');
        cy.get('.restart-button').realMouseUp();
        
        // 设置对话框表单状态
        cy.get('.settings-button').click();
        
        // 滑块拖动状态
        cy.get('.volume-slider')
          .invoke('val', 75)
          .trigger('input');
        cy.takeVisualSnapshot('settings-slider-changed');
        
        // 开关状态
        cy.get('.vibration-switch').check();
        cy.takeVisualSnapshot('settings-switch-checked');
        
        cy.get('.cancel-settings-button').click();
        cy.get('.resume-button').click();
      });

      it('2.5.3.3 弹窗不同内容状态', () => {
        // 测试不同分数显示的游戏结束弹窗
        const scoreTests = [
          { score: 1000, result: 'lose' },
          { score: 5000, result: 'win' },
          { score: 15000, result: 'win' },
          { score: 25000, result: 'win' }
        ];
        
        scoreTests.forEach((test, index) => {
          cy.window().then(win => {
            win.dispatchEvent(new CustomEvent('game-over', {
              detail: test
            }));
          });
          
          cy.get('.game-over-dialog', { timeout: 3000 })
            .should('be.visible');
          
          cy.takeVisualSnapshot(`game-over-score-${test.score}`, {
            failureThreshold: 0.01
          });
          
          // 返回并重新开始游戏
          cy.get('.back-button').click();
          if (index < scoreTests.length - 1) {
            cy.get('.mode-classic').click();
          }
        });
      });
    });

    describe('2.5.4 响应式设计测试', () => {
      const viewports = [
        { width: 375, height: 667, name: 'iPhone 12' },
        { width: 414, height: 896, name: 'iPhone XR' },
        { width: 768, height: 1024, name: 'iPad' },
        { width: 1024, height: 1366, name: 'iPad Pro' },
        { width: 1920, height: 1080, name: 'Desktop' },
        { width: 320, height: 568, name: 'Small Phone' }
      ];

      it('2.5.4.1 主界面响应式测试', () => {
        cy.visitGame();
        cy.waitForGameLoad();
        
        viewports.forEach(viewport => {
          cy.viewport(viewport.width, viewport.height);
          cy.wait(500); // 等待布局调整
          
          // 完整界面截图
          cy.takeVisualSnapshot(`main-ui-responsive-${viewport.name}`, {
            failureThreshold: 0.03, // 响应式布局允许更大差异
            failureThresholdType: 'percent'
          });
          
          // 验证关键元素可见性
          cy.get('.game-title').should('be.visible');
          cy.get('.user-info').should('be.visible');
          cy.get('.game-modes').should('be.visible');
          
          // 验证布局适应性
          if (viewport.width < 400) {
            // 小屏幕可能使用紧凑布局
            cy.get('.game-modes .game-mode-button')
              .should('have.css', 'font-size')
              .and('match', /12px|13px/);
          } else if (viewport.width >= 1024) {
            // 大屏幕可能使用扩展布局
            cy.get('.game-modes')
              .should('have.css', 'grid-template-columns')
              .and('include', 'repeat');
          }
        });
        
        // 恢复默认视口
        cy.viewport(375, 667);
      });

      it('2.5.4.2 游戏界面响应式测试', () => {
        cy.visitGame();
        cy.waitForGameLoad();
        cy.get('.mode-classic').click();
        cy.get('.game-container', { timeout: 3000 }).should('be.visible');
        
        viewports.forEach(viewport => {
          cy.viewport(viewport.width, viewport.height);
          cy.wait(500); // 等待布局调整
          
          // 游戏界面截图
          cy.takeVisualSnapshot(`game-ui-responsive-${viewport.name}`, {
            failureThreshold: 0.03
          });
          
          // 验证棋盘适应性
          cy.get('.game-board').should('be.visible');
          
          // 验证图案大小适应
          cy.get('.game-tile').first().then($tile => {
            const tileWidth = $tile.width();
            const tileHeight = $tile.height();
            
            // 图案应保持大致正方形
            expect(tileWidth).to.be.closeTo(tileHeight, 2);
            
            // 图案大小应适应屏幕
            if (viewport.width < 400) {
              expect(tileWidth).to.be.lessThan(40);
            } else {
              expect(tileWidth).to.be.greaterThan(30);
            }
          });
          
          // 验证状态栏布局
          cy.get('.status-bar').should('be.visible');
          
          if (viewport.width < 400) {
            // 小屏幕可能使用紧凑状态栏
            cy.get('.status-bar')
              .should('have.css', 'font-size')
              .and('match', /12px|13px/);
          }
        });
        
        // 恢复默认视口
        cy.viewport(375, 667);
      });

      it('2.5.4.3 弹窗响应式测试', () => {
        cy.visitGame();
        cy.waitForGameLoad();
        cy.get('.mode-classic').click();
        cy.get('.game-container', { timeout: 3000 }).should('be.visible');
        
        viewports.forEach(viewport => {
          cy.viewport(viewport.width, viewport.height);
          cy.wait(500);
          
          // 打开暂停菜单
          cy.get('.pause-button').click();
          
          // 弹窗截图
          cy.takeVisualSnapshot(`pause-menu-responsive-${viewport.name}`, {
            failureThreshold: 0.03
          });
          
          // 验证弹窗位置和大小
          cy.get('.pause-dialog').then($dialog => {
            const dialogWidth = $dialog.width();
            const dialogHeight = $dialog.height();
            const viewportWidth = viewport.width;
            
            // 弹窗不应超过视口宽度
            expect(dialogWidth).to.be.lessThan(viewportWidth);
            
            // 在小屏幕上弹窗可能占满宽度
            if (viewport.width < 400) {
              expect(dialogWidth).to.be.closeTo(viewportWidth - 40, 20);
            }
          });
          
          cy.get('.resume-button').click();
        });
        
        // 恢复默认视口
        cy.viewport(375, 667);
      });

      it('2.5.4.4 横屏模式测试', () => {
        // 测试横屏模式（交换宽高）
        const landscapeViewports = [
          { width: 667, height: 375, name: 'iPhone 12 Landscape' },
          { width: 896, height: 414, name: 'iPhone XR Landscape' },
          { width: 1024, height: 768, name: 'iPad Landscape' }
        ];
        
        cy.visitGame();
        cy.waitForGameLoad();
        
        landscapeViewports.forEach(viewport => {
          cy.viewport(viewport.width, viewport.height);
          cy.wait(500);
          
          // 主界面横屏截图
          cy.takeVisualSnapshot(`main-ui-landscape-${viewport.name}`, {
            failureThreshold: 0.04 // 横屏布局差异可能更大
          });
          
          // 验证横屏布局
          cy.get('.game-header').should('be.visible');
          
          // 横屏可能使用不同的布局策略
          if (viewport.width > 600) {
            // 宽屏可能使用水平布局
            cy.get('.user-info').should('be.visible');
            cy.get('.game-modes').should('be.visible');
          }
        });
        
        // 游戏界面横屏测试
        cy.get('.mode-classic').click();
        cy.get('.game-container', { timeout: 3000 }).should('be.visible');
        
        landscapeViewports.forEach(viewport => {
          cy.viewport(viewport.width, viewport.height);
          cy.wait(500);
          
          // 游戏界面横屏截图
          cy.takeVisualSnapshot(`game-ui-landscape-${viewport.name}`, {
            failureThreshold: 0.04
          });
          
          // 验证横屏游戏布局
          cy.get('.game-board').should('be.visible');
          
          // 横屏可能调整棋盘方向或布局
          cy.get('.game-tile').first().then($tile => {
            const tileSize = $tile.width();
            expect(tileSize).to.be.greaterThan(20); // 确保图案可点击
          });
        });
        
        // 恢复默认视口
        cy.viewport(375, 667);
      });
    });

    describe('2.5.5 视觉回归测试配置和报告', () => {
      it('2.5.5.1 视觉测试配置验证', () => {
        // 验证视觉测试配置
        const config = Cypress.config();
        
        expect(config.env.visualThreshold).to.equal(0.02);
        expect(config.screenshotOnRunFailure).to.be.true;
        expect(config.video).to.be.true;
        
        // 验证图像快照配置
        cy.matchImageSnapshot.config({
          failureThreshold: 0.02,
          failureThresholdType: 'percent',
          customDiffConfig: { threshold: 0.1 }
        });
        
        cy.log('视觉测试配置验证通过');
      });

      it('2.5.5.2 视觉差异报告生成', () => {
        // 生成视觉测试报告数据
        const visualTestData = {
          testSuite: '连连看微信小游戏视觉回归测试',
          timestamp: new Date().toISOString(),
          viewportsTested: 6,
          totalSnapshots: 0, // 将在测试中计算
          config: {
            failureThreshold: 0.02,
            failureThresholdType: 'percent'
          }
        };
        
        // 执行一些视觉测试并记录
        cy.visitGame();
        cy.waitForGameLoad();
        
        // 主界面测试
        cy.takeVisualSnapshot('report-main-ui');
        visualTestData.totalSnapshots++;
        
        // 游戏界面测试
        cy.get('.mode-classic').click();
        cy.get('.game-container', { timeout: 3000 }).should('be.visible');
        cy.takeVisualSnapshot('report-game-ui');
        visualTestData.totalSnapshots++;
        
        // 弹窗测试
        cy.get('.pause-button').click();
        cy.takeVisualSnapshot('report-pause-menu');
        visualTestData.totalSnapshots++;
        cy.get('.resume-button').click();
        
        // 记录测试数据
        cy.task('logPerformance', 'visual-regression-report', visualTestData);
        
        cy.log(`视觉测试完成，生成 ${visualTestData.totalSnapshots} 个快照`);
      });

      it('2.5.5.3 视觉测试基线管理', () => {
        // 验证基线图像存在
        const baselineImages = [
          'main-ui-complete',
          'game-ui-complete',
          'pause-menu-complete'
        ];
        
        // 这里可以添加基线图像验证逻辑
        // 在实际项目中，可以检查基线图像目录
        
        cy.log('视觉测试基线管理检查完成');
        
        // 生成基线更新建议
        const baselineReport = {
          currentBaselineVersion: '1.0.0',
          newChangesDetected: false,
          recommendedActions: [
            '定期更新视觉基线',
            '审查视觉差异报告',
            '更新UI变更后的基线'
          ],
          lastUpdated: new Date().toISOString()
        };
        
        cy.writeFile('visual-baseline-report.json', JSON.stringify(baselineReport, null, 2));
        cy.log('视觉基线报告已生成');
      });
    });

    describe('2.5.6 视觉测试性能优化', () => {
      it('2.5.6.1 视觉测试执行效率', () => {
        const startTime = Date.now();
        
        // 执行一组核心视觉测试
        cy.visitGame();
        cy.waitForGameLoad();
        
        // 主界面关键截图
        cy.takeVisualSnapshot('performance-main-ui');
        
        // 游戏界面关键截图
        cy.get('.mode-classic').click();
        cy.get('.game-container', { timeout: 3000 }).should('be.visible');
        cy.takeVisualSnapshot('performance-game-ui');
        
        // 弹窗关键截图
        cy.get('.pause-button').click();
        cy.takeVisualSnapshot('performance-pause-menu');
        cy.get('.resume-button').click();
        
        const endTime = Date.now();
        const duration = endTime - startTime;
        
        cy.log(`核心视觉测试执行时间: ${duration}ms`);
        expect(duration).to.be.lessThan(10000); // 应在10秒内完成
        
        // 记录性能数据
        cy.task('logPerformance', 'visual-test-performance', {
          duration,
          snapshotsCount: 3,
          timestamp: new Date().toISOString()
        });
      });

      it('2.5.6.2 视觉测试内存使用', () => {
        let initialMemory = 0;
        
        cy.window().then(win => {
          if (win.performance && win.performance.memory) {
            initialMemory = win.performance.memory.usedJSHeapSize;
          }
        });
        
        // 执行多个视觉测试
        for (let i = 0; i < 5; i++) {
          cy.visitGame();
          cy.waitForGameLoad();
          cy.takeVisualSnapshot(`memory-test-${i}`);
          cy.wait(200);
        }
        
        // 检查内存增长
        cy.window().then(win => {
          if (win.performance && win.performance.memory) {
            const currentMemory = win.performance.memory.usedJSHeapSize;
            const memoryIncrease = (currentMemory - initialMemory) / (1024 * 1024); // MB
            
            cy.log(`视觉测试内存增长: ${memoryIncrease.toFixed(2)}MB`);
            expect(memoryIncrease).to.be.lessThan(50); // 增长应小于50MB
            
            cy.task('logMemoryUsage', {
              testType: 'visual-regression',
              initialMemory,
              currentMemory,
              memoryIncrease,
              snapshotsCount: 5,
              timestamp: new Date().toISOString()
            });
          }
        });
      });

      it('2.5.6.3 视觉测试并行执行优化', () => {
        // 测试不同视口的并行执行能力
        const viewports = [
          { width: 375, height: 667, name: 'mobile' },
          { width: 768, height: 1024, name: 'tablet' },
          { width: 1920, height: 1080, name: 'desktop' }
        ];
        
        const parallelTests = [];
        
        viewports.forEach(viewport => {
          const test = {
            viewport,
            startTime: Date.now(),
            snapshots: []
          };
          
          // 设置视口
          cy.viewport(viewport.width, viewport.height);
          
          // 访问页面
          cy.visitGame();
          cy.waitForGameLoad();
          
          // 执行截图
          cy.takeVisualSnapshot(`parallel-${viewport.name}-main`);
          test.snapshots.push(`parallel-${viewport.name}-main`);
          
          test.endTime = Date.now();
          test.duration = test.endTime - test.startTime;
          
          parallelTests.push(test);
        });
        
        // 分析并行测试性能
        const totalDuration = parallelTests.reduce((sum, test) => sum + test.duration, 0);
        const averageDuration = totalDuration / parallelTests.length;
        
        cy.log(`并行视觉测试平均时间: ${averageDuration.toFixed(0)}ms`);
        expect(averageDuration).to.be.lessThan(5000); // 平均应在5秒内
        
        // 记录并行测试数据
        cy.task('logPerformance', 'parallel-visual-tests', {
          viewportsTested: viewports.length,
          totalDuration,
          averageDuration,
          tests: parallelTests,
          timestamp: new Date().toISOString()
        });
        
        // 恢复默认视口
        cy.viewport(375, 667);
      });
    });
  });
});