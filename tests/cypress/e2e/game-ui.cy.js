/// <reference types="cypress" />

describe('连连看微信小游戏 - 游戏界面测试', () => {
  beforeEach(() => {
    // 访问游戏并进入经典模式
    cy.visitGame();
    cy.waitForGameLoad();
    cy.get('.mode-classic').click();
    cy.get('.game-container', { timeout: 3000 }).should('be.visible');
  });

  describe('2.2 游戏界面测试', () => {
    it('2.2.1 验证8×12游戏棋盘正确显示', () => {
      // 检查棋盘容器
      cy.get('.game-board')
        .should('be.visible')
        .and('have.class', 'board-8x12');
      
      // 检查棋盘行数
      cy.get('.game-board .board-row').should('have.length', 8);
      
      // 检查每行的格子数
      cy.get('.game-board .board-row').each($row => {
        cy.wrap($row).find('.game-tile').should('have.length', 12);
      });
      
      // 检查总格子数
      cy.get('.game-tile').should('have.length', 96);
      
      // 检查图案显示
      cy.get('.game-tile').each(($tile, index) => {
        cy.wrap($tile)
          .should('be.visible')
          .and('have.attr', 'data-type')
          .and('match', /^(animal|fruit|symbol|shape|color|number)$/);
        
        // 检查图案图片
        cy.wrap($tile).find('img')
          .should('be.visible')
          .and('have.attr', 'src')
          .and('include', '.png');
      });
      
      // 视觉快照
      cy.takeVisualSnapshot('game-board-full');
    });

    it('2.2.2 验证游戏状态栏', () => {
      // 检查计时器
      cy.get('.game-timer')
        .should('be.visible')
        .and('contain.text', '时间');
      
      cy.get('.timer-value')
        .should('be.visible')
        .and('contain.text', '5:00'); // 5分钟初始时间
      
      // 检查分数显示
      cy.get('.game-score')
        .should('be.visible')
        .and('contain.text', '分数');
      
      cy.get('.score-value')
        .should('be.visible')
        .and('contain.text', '0');
      
      // 检查连击数
      cy.get('.game-combo')
        .should('be.visible')
        .and('contain.text', '连击');
      
      cy.get('.combo-value')
        .should('be.visible')
        .and('contain.text', '0');
      
      // 检查暂停按钮
      cy.get('.pause-button')
        .should('be.visible')
        .and('be.enabled')
        .and('have.attr', 'title', '暂停游戏');
      
      // 视觉快照
      cy.takeVisualSnapshot('game-status-bar');
    });

    it('2.2.3 验证道具栏', () => {
      // 检查道具容器
      cy.get('.props-container')
        .should('be.visible');
      
      // 检查刷新道具
      cy.get('.prop-refresh')
        .should('be.visible')
        .and('contain.text', '刷新');
      
      cy.get('.refresh-count')
        .should('be.visible')
        .and('contain.text', '3');
      
      // 检查提示道具
      cy.get('.prop-hint')
        .should('be.visible')
        .and('contain.text', '提示');
      
      cy.get('.hint-count')
        .should('be.visible')
        .and('contain.text', '5');
      
      // 检查炸弹道具
      cy.get('.prop-bomb')
        .should('be.visible')
        .and('contain.text', '炸弹');
      
      cy.get('.bomb-count')
        .should('be.visible')
        .and('contain.text', '2');
      
      // 检查道具按钮状态
      cy.get('.prop-button').each($button => {
        cy.wrap($button)
          .should('be.enabled')
          .and('have.css', 'cursor', 'pointer');
      });
      
      // 视觉快照
      cy.takeVisualSnapshot('game-props-bar');
    });

    it('2.2.4 验证图案点击、选择、消除的完整流程', () => {
      // 查找可匹配的图案对
      cy.findMatchableTiles().then(pairs => {
        expect(pairs).to.have.length.greaterThan(0);
        
        const firstPair = pairs[0];
        
        // 点击第一个图案
        cy.wrap(firstPair.tile1).click();
        
        // 验证选择状态
        cy.wrap(firstPair.tile1)
          .should('have.class', 'selected')
          .and('have.css', 'border-color', 'rgb(255, 0, 0)'); // 红色边框表示选中
        
        // 点击第二个图案
        cy.wrap(firstPair.tile2).click();
        
        // 验证消除动画
        cy.wrap(firstPair.tile1)
          .should('have.class', 'matched')
          .and('have.css', 'opacity', '0');
        
        cy.wrap(firstPair.tile2)
          .should('have.class', 'matched')
          .and('have.css', 'opacity', '0');
        
        // 验证分数更新
        cy.get('.score-value')
          .should('not.contain.text', '0');
        
        // 验证连击数可能更新
        cy.get('.combo-value')
          .invoke('text')
          .then(text => {
            const combo = parseInt(text);
            expect(combo).to.be.at.least(1);
          });
        
        // 视觉快照 - 消除过程
        cy.takeVisualSnapshot('game-tile-matching-process');
      });
    });

    it('2.2.5 验证连击系统和得分计算', () => {
      let totalScore = 0;
      let expectedCombo = 0;
      
      // 进行多次匹配
      cy.findMatchableTiles().then(pairs => {
        const testPairs = pairs.slice(0, 3); // 测试3对
        
        testPairs.forEach((pair, index) => {
          // 记录匹配前的分数
          cy.get('.score-value').invoke('text').then(scoreText => {
            const beforeScore = parseInt(scoreText) || 0;
            
            // 执行匹配
            cy.wrap(pair.tile1).click();
            cy.wrap(pair.tile2).click();
            
            // 等待消除动画
            cy.wait(500);
            
            // 验证分数增加
            cy.get('.score-value').invoke('text').then(newScoreText => {
              const afterScore = parseInt(newScoreText) || 0;
              const scoreIncrease = afterScore - beforeScore;
              
              // 计算预期得分（基础分100 + 连击加成）
              const baseScore = 100;
              const comboBonus = expectedCombo * 20;
              const expectedIncrease = baseScore + comboBonus;
              
              expect(scoreIncrease).to.be.closeTo(expectedIncrease, 10);
              
              // 更新连击数
              expectedCombo++;
              totalScore = afterScore;
              
              // 验证连击显示
              cy.get('.combo-value')
                .should('contain.text', expectedCombo.toString());
              
              // 验证连击特效
              if (expectedCombo >= 3) {
                cy.get('.combo-effect')
                  .should('be.visible')
                  .and('contain.text', `${expectedCombo}连击！`);
              }
            });
          });
          
          // 等待一下再进行下一对
          cy.wait(300);
        });
        
        // 最终验证
        cy.get('.score-value').should('contain.text', totalScore.toString());
        cy.get('.max-combo-value').should('contain.text', expectedCombo.toString());
      });
    });

    it('2.2.6 验证道具使用流程', () => {
      // 测试提示道具
      cy.get('.prop-hint').click();
      
      // 验证提示效果
      cy.get('.hint-effect')
        .should('be.visible')
        .and('have.class', 'highlight-pair');
      
      // 验证提示数量减少
      cy.get('.hint-count')
        .should('contain.text', '4');
      
      // 测试刷新道具
      cy.get('.prop-refresh').click();
      
      // 验证确认弹窗
      cy.get('.prop-confirm-dialog')
        .should('be.visible')
        .and('contain.text', '确认使用刷新道具？');
      
      // 确认使用
      cy.get('.confirm-button').click();
      
      // 验证刷新效果
      cy.get('.refresh-effect')
        .should('be.visible');
      
      // 验证刷新数量减少
      cy.get('.refresh-count')
        .should('contain.text', '2');
      
      // 测试炸弹道具
      cy.get('.prop-bomb').click();
      
      // 选择要消除的图案
      cy.get('.game-tile').first().click();
      
      // 验证炸弹效果
      cy.get('.bomb-effect')
        .should('be.visible');
      
      // 验证炸弹数量减少
      cy.get('.bomb-count')
        .should('contain.text', '1');
      
      // 视觉快照 - 道具使用
      cy.takeVisualSnapshot('game-props-usage');
    });

    it('2.2.7 验证游戏计时器功能', () => {
      // 验证初始时间
      cy.get('.timer-value')
        .should('contain.text', '5:00');
      
      // 等待10秒
      cy.wait(10000);
      
      // 验证时间减少
      cy.get('.timer-value')
        .should('contain.text', '4:50');
      
      // 暂停游戏
      cy.get('.pause-button').click();
      cy.get('.pause-dialog').should('be.visible');
      
      // 等待5秒
      cy.wait(5000);
      
      // 验证时间没有减少（游戏暂停）
      cy.get('.timer-value')
        .should('contain.text', '4:50');
      
      // 继续游戏
      cy.get('.resume-button').click();
      
      // 等待5秒
      cy.wait(5000);
      
      // 验证时间继续减少
      cy.get('.timer-value')
        .should('contain.text', '4:45');
    });

    it('2.2.8 验证游戏棋盘边界情况', () => {
      // 测试无效点击（点击已消除的图案）
      cy.findMatchableTiles().then(pairs => {
        const pair = pairs[0];
        
        // 先消除一对
        cy.wrap(pair.tile1).click();
        cy.wrap(pair.tile2).click();
        cy.wait(500);
        
        // 尝试再次点击已消除的图案
        cy.wrap(pair.tile1).click();
        
        // 验证没有响应
        cy.wrap(pair.tile1).should('not.have.class', 'selected');
        
        // 验证分数没有变化
        cy.get('.score-value').invoke('text').then(score1 => {
          cy.wait(100);
          cy.get('.score-value').invoke('text').then(score2 => {
            expect(score1).to.equal(score2);
          });
        });
      });
      
      // 测试连续点击同一个图案
      cy.get('.game-tile').first().then($tile => {
        cy.wrap($tile).click();
        cy.wrap($tile).click(); // 再次点击
        
        // 验证取消选择
        cy.wrap($tile).should('not.have.class', 'selected');
      });
    });
  });

  describe('2.5 视觉回归测试 - 游戏界面', () => {
    it('2.5.1 游戏界面截图对比', () => {
      // 完整游戏界面
      cy.takeVisualSnapshot('game-ui-full');
      
      // 游戏棋盘特写
      cy.get('.game-board').then($el => {
        cy.wrap($el).takeVisualSnapshot('game-board-detail');
      });
      
      // 状态栏特写
      cy.get('.status-bar').then($el => {
        cy.wrap($el).takeVisualSnapshot('game-status-bar-detail');
      });
      
      // 道具栏特写
      cy.get('.props-bar').then($el => {
        cy.wrap($el).takeVisualSnapshot('game-props-bar-detail');
      });
    });

    it('2.5.2 游戏状态变化截图', () => {
      // 初始状态
      cy.takeVisualSnapshot('game-initial-state');
      
      // 图案选中状态
      cy.get('.game-tile').first().click();
      cy.takeVisualSnapshot('game-tile-selected');
      
      // 图案匹配状态
      cy.findMatchableTiles().then(pairs => {
        if (pairs.length > 0) {
          const pair = pairs[0];
          cy.wrap(pair.tile1).click();
          cy.wrap(pair.tile2).click();
          cy.wait(300);
          cy.takeVisualSnapshot('game-tiles-matched');
        }
      });
      
      // 连击特效状态
      cy.findMatchableTiles().then(pairs => {
        if (pairs.length > 1) {
          // 快速匹配两对触发连击
          const pair1 = pairs[0];
          const pair2 = pairs[1];
          
          cy.wrap(pair1.tile1).click();
          cy.wrap(pair1.tile2).click();
          cy.wait(200);
          cy.wrap(pair2.tile1).click();
          cy.wrap(pair2.tile2).click();
          cy.wait(300);
          
          cy.takeVisualSnapshot('game-combo-effect');
        }
      });
    });
  });

  describe('2.6 性能测试 - 游戏界面', () => {
    it('2.6.1 游戏界面加载性能', () => {
      cy.measurePerformance('game-ui-load', () => {
        cy.get('.mode-classic').click();
        cy.get('.game-container').should('be.visible');
        cy.get('.game-board').should('be.visible');
        cy.get('.game-tile').should('have.length', 96);
      }).then(metrics => {
        expect(metrics.duration).to.be.lessThan(2000); // <2秒
        cy.log(`游戏界面加载时间: ${metrics.duration}ms`);
      });
    });

    it('2.6.2 图案点击响应时间', () => {
      cy.measurePerformance('tile-click-response', () => {
        cy.get('.game-tile').first().click();
        cy.get('.game-tile.selected').should('exist');
      }).then(metrics => {
        expect(metrics.duration).to.be.lessThan(100); // <100ms
      });
    });

    it('2.6.3 消除动画性能', () => {
      cy.findMatchableTiles().then(pairs => {
        if (pairs.length > 0) {
          const pair = pairs[0];
          
          cy.measurePerformance('match-animation', () => {
            cy.wrap(pair.tile1).click();
            cy.wrap(pair.tile2).click();
            // 等待动画完成
            cy.wrap(pair.tile1).should('have.css', 'opacity', '0');
          }).then(metrics => {
            expect(metrics.duration).to.be.lessThan(500); // <500ms
            cy.log(`消除动画时间: ${metrics.duration}ms`);
          });
        }
      });
    });

    it('2.6.4 游戏界面内存占用', () => {
      // 记录初始内存
      let initialMemory = 0;
      
      cy.window().then(win => {
        if (win.performance && win.performance.memory) {
          initialMemory = win.performance.memory.usedJSHeapSize;
        }
      });
      
      // 进行一些游戏操作
      cy.findMatchableTiles().then(pairs => {
        if (pairs.length > 2) {
          // 匹配几对图案
          for (let i = 0; i < 3; i++) {
            if (pairs[i]) {
              cy.wrap(pairs[i].tile1).click();
              cy.wrap(pairs[i].tile2).click();
              cy.wait(300);
            }
          }
        }
      });
      
      // 检查内存增长
      cy.window().then(win => {
        if (win.performance && win.performance.memory) {
          const currentMemory = win.performance.memory.usedJSHeapSize;
          const memoryIncrease = (currentMemory - initialMemory) / (1024 * 1024); // MB
          
          cy.log(`内存增长: ${memoryIncrease.toFixed(2)}MB`);
          expect(memoryIncrease).to.be.lessThan(50); // 增长应小于50MB
          
          cy.task('logMemoryUsage', {
            initial: initialMemory,
            current: currentMemory,
            increase: memoryIncrease,
            timestamp: new Date().toISOString()
          });
        }
      });
    });
  });
});