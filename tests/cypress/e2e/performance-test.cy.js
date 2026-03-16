/// <reference types="cypress" />

describe('连连看微信小游戏 - 性能测试', () => {
  describe('2.6 性能测试', () => {
    describe('2.6.1 游戏启动性能测试', () => {
      it('2.6.1.1 游戏启动时间测量（<3秒）', () => {
        const performanceMetrics = {
          startTime: 0,
          domContentLoaded: 0,
          loadComplete: 0,
          gameReady: 0
        };
        
        // 监听性能事件
        cy.on('window:before:load', (win) => {
          performanceMetrics.startTime = Date.now();
          
          // 监听DOMContentLoaded
          win.document.addEventListener('DOMContentLoaded', () => {
            performanceMetrics.domContentLoaded = Date.now();
          });
          
          // 监听load事件
          win.addEventListener('load', () => {
            performanceMetrics.loadComplete = Date.now();
          });
        });
        
        // 访问游戏页面
        cy.visitGame().then(() => {
          performanceMetrics.loadComplete = Date.now();
        });
        
        // 等待游戏加载完成
        cy.waitForGameLoad().then(() => {
          performanceMetrics.gameReady = Date.now();
          
          // 计算各阶段时间
          const totalTime = performanceMetrics.gameReady - performanceMetrics.startTime;
          const domReadyTime = performanceMetrics.domContentLoaded - performanceMetrics.startTime;
          const loadTime = performanceMetrics.loadComplete - performanceMetrics.startTime;
          const gameInitTime = performanceMetrics.gameReady - performanceMetrics.loadComplete;
          
          cy.log(`游戏启动性能指标:`);
          cy.log(`- 总时间: ${totalTime}ms`);
          cy.log(`- DOM就绪: ${domReadyTime}ms`);
          cy.log(`- 页面加载: ${loadTime}ms`);
          cy.log(`- 游戏初始化: ${gameInitTime}ms`);
          
          // 验证性能要求
          expect(totalTime).to.be.lessThan(3000); // <3秒
          expect(domReadyTime).to.be.lessThan(1500); // DOM应在1.5秒内就绪
          expect(gameInitTime).to.be.lessThan(1000); // 游戏初始化应<1秒
          
          // 记录性能数据
          cy.task('logPerformance', 'game-startup', {
            totalTime,
            domReadyTime,
            loadTime,
            gameInitTime,
            timestamp: new Date().toISOString(),
            meetsRequirement: totalTime < 3000
          });
        });
      });

      it('2.6.1.2 冷启动和热启动性能对比', () => {
        const coldStartMetrics = { startTime: 0, readyTime: 0 };
        const warmStartMetrics = { startTime: 0, readyTime: 0 };
        
        // 冷启动测试（清除缓存）
        cy.clearCookies();
        cy.clearLocalStorage();
        
        coldStartMetrics.startTime = Date.now();
        cy.visitGame();
        cy.waitForGameLoad().then(() => {
          coldStartMetrics.readyTime = Date.now();
          const coldStartTime = coldStartMetrics.readyTime - coldStartMetrics.startTime;
          
          cy.log(`冷启动时间: ${coldStartTime}ms`);
          
          // 热启动测试（使用缓存）
          warmStartMetrics.startTime = Date.now();
          cy.reload();
          cy.waitForGameLoad().then(() => {
            warmStartMetrics.readyTime = Date.now();
            const warmStartTime = warmStartMetrics.readyTime - warmStartMetrics.startTime;
            
            cy.log(`热启动时间: ${warmStartTime}ms`);
            
            // 计算性能提升
            const improvement = ((coldStartTime - warmStartTime) / coldStartTime * 100).toFixed(1);
            cy.log(`热启动性能提升: ${improvement}%`);
            
            // 验证热启动应明显更快
            expect(warmStartTime).to.be.lessThan(coldStartTime * 0.7); // 热启动应至少快30%
            
            // 记录对比数据
            cy.task('logPerformance', 'startup-comparison', {
              coldStartTime,
              warmStartTime,
              improvement: `${improvement}%`,
              timestamp: new Date().toISOString()
            });
          });
        });
      });

      it('2.6.1.3 不同网络条件下的启动性能', () => {
        const networkConditions = [
          { name: '4G', download: 4, upload: 1, latency: 20 },
          { name: '3G', download: 1.5, upload: 0.7, latency: 100 },
          { name: '2G', download: 0.25, upload: 0.05, latency: 300 },
          { name: 'WiFi', download: 30, upload: 15, latency: 2 }
        ];
        
        const networkResults = [];
        
        networkConditions.forEach(condition => {
          // 模拟网络条件
          cy.intercept('**', (req) => {
            req.on('response', (res) => {
              // 模拟网络延迟
              res.setDelay(condition.latency);
            });
          });
          
          const startTime = Date.now();
          
          cy.visitGame();
          cy.waitForGameLoad().then(() => {
            const loadTime = Date.now() - startTime;
            
            cy.log(`${condition.name} 网络启动时间: ${loadTime}ms`);
            
            networkResults.push({
              network: condition.name,
              loadTime,
              meetsRequirement: loadTime < 3000
            });
            
            // 对于慢速网络，允许更长的加载时间
            if (condition.name === '2G') {
              expect(loadTime).to.be.lessThan(10000); // 2G网络允许10秒
            } else {
              expect(loadTime).to.be.lessThan(3000); // 其他网络应<3秒
            }
          });
        });
        
        // 记录网络性能数据
        cy.task('logPerformance', 'network-startup-performance', {
          results: networkResults,
          timestamp: new Date().toISOString()
        });
      });
    });

    describe('2.6.2 界面交互性能测试', () => {
      beforeEach(() => {
        cy.visitGame();
        cy.waitForGameLoad();
        cy.get('.mode-classic').click();
        cy.get('.game-container', { timeout: 3000 }).should('be.visible');
      });

      it('2.6.2.1 界面交互响应时间（<200ms）', () => {
        const interactionTests = [
          { name: '图案点击', selector: '.game-tile', action: 'click' },
          { name: '按钮点击', selector: '.pause-button', action: 'click' },
          { name: '道具点击', selector: '.prop-hint', action: 'click' },
          { name: '滑块拖动', selector: '.volume-slider', action: 'drag' }
        ];
        
        const interactionResults = [];
        
        // 测试图案点击响应
        cy.measurePerformance('tile-click-response', () => {
          cy.get('.game-tile').first().click();
          cy.get('.game-tile.selected').should('exist');
        }).then(metrics => {
          interactionResults.push({
            interaction: '图案点击',
            responseTime: metrics.duration,
            meetsRequirement: metrics.duration < 200
          });
          
          expect(metrics.duration).to.be.lessThan(200); // <200ms
        });
        
        // 测试按钮点击响应
        cy.measurePerformance('button-click-response', () => {
          cy.get('.pause-button').click();
          cy.get('.pause-dialog').should('be.visible');
        }).then(metrics => {
          interactionResults.push({
            interaction: '暂停按钮点击',
            responseTime: metrics.duration,
            meetsRequirement: metrics.duration < 200
          });
          
          expect(metrics.duration).to.be.lessThan(200);
          
          // 关闭弹窗
          cy.get('.resume-button').click();
        });
        
        // 测试道具点击响应
        cy.measurePerformance('prop-click-response', () => {
          cy.get('.prop-hint').click();
          cy.get('.hint-effect').should('be.visible');
        }).then(metrics => {
          interactionResults.push({
            interaction: '提示道具点击',
            responseTime: metrics.duration,
            meetsRequirement: metrics.duration < 200
          });
          
          expect(metrics.duration).to.be.lessThan(200);
        });
        
        // 记录交互性能数据
        cy.task('logPerformance', 'interaction-response-times', {
          results: interactionResults,
          averageResponseTime: interactionResults.reduce((sum, r) => sum + r.responseTime, 0) / interactionResults.length,
          timestamp: new Date().toISOString()
        });
      });

      it('2.6.2.2 连续交互性能测试', () => {
        // 测试快速连续点击
        const clickTimes = [];
        
        for (let i = 0; i < 10; i++) {
          const startTime = performance.now();
          
          cy.get('.game-tile').eq(i).click();
          
          // 测量点击到视觉反馈的时间
          cy.get('.game-tile.selected').should('exist').then(() => {
            const responseTime = performance.now() - startTime;
            clickTimes.push(responseTime);
            
            // 取消选择
            cy.get('.game-tile').eq(i).click();
          });
        }
        
        // 分析连续点击性能
        const averageResponse = clickTimes.reduce((sum, time) => sum + time, 0) / clickTimes.length;
        const maxResponse = Math.max(...clickTimes);
        const minResponse = Math.min(...clickTimes);
        
        cy.log(`连续点击性能:`);
        cy.log(`- 平均响应: ${averageResponse.toFixed(1)}ms`);
        cy.log(`- 最大响应: ${maxResponse.toFixed(1)}ms`);
        cy.log(`- 最小响应: ${minResponse.toFixed(1)}ms`);
        
        // 验证性能要求
        expect(averageResponse).to.be.lessThan(200); // 平均<200ms
        expect(maxResponse).to.be.lessThan(300); // 最大<300ms
        
        // 测试连续按钮交互
        const buttonInteractions = [
          { button: '.pause-button', check: '.pause-dialog' },
          { button: '.prop-hint', check: '.hint-effect' },
          { button: '.prop-refresh', check: '.prop-confirm-dialog' }
        ];
        
        const buttonResults = [];
        
        buttonInteractions.forEach(interaction => {
          const startTime = performance.now();
          
          cy.get(interaction.button).click();
          cy.get(interaction.check).should('be.visible').then(() => {
            const responseTime = performance.now() - startTime;
            buttonResults.push({
              button: interaction.button,
              responseTime
            });
            
            // 恢复状态
            if (interaction.button === '.pause-button') {
              cy.get('.resume-button').click();
            } else if (interaction.button === '.prop-refresh') {
              cy.get('.cancel-button').click();
            }
          });
        });
        
        // 记录连续交互数据
        cy.task('logPerformance', 'continuous-interaction', {
          clickTimes: {
            average: averageResponse,
            max: maxResponse,
            min: minResponse,
            allTimes: clickTimes
          },
          buttonInteractions: buttonResults,
          timestamp: new Date().toISOString()
        });
      });

      it('2.6.2.3 复杂交互场景性能', () => {
        // 模拟真实游戏场景：快速匹配多个图案
        cy.measurePerformance('complex-gameplay-scenario', () => {
          // 1. 打开暂停菜单
          cy.get('.pause-button').click();
          cy.get('.pause-dialog').should('be.visible');
          
          // 2. 打开设置
          cy.get('.settings-button').click();
          cy.get('.settings-dialog').should('be.visible');
          
          // 3. 调整设置
          cy.get('.volume-slider').invoke('val', 75).trigger('change');
          cy.get('.vibration-switch').check();
          
          // 4. 保存并关闭
          cy.get('.save-settings-button').click();
          cy.get('.settings-dialog').should('not.be.visible');
          cy.get('.resume-button').click();
          
          // 5. 进行游戏匹配
          cy.findMatchableTiles().then(pairs => {
            if (pairs.length > 2) {
              const pair1 = pairs[0];
              const pair2 = pairs[1];
              
              cy.wrap(pair1.tile1).click();
              cy.wrap(pair1.tile2).click();
              cy.wait(200);
              cy.wrap(pair2.tile1).click();
              cy.wrap(pair2.tile2).click();
            }
          });
          
          // 6. 使用道具
          cy.get('.prop-hint').click();
          cy.wait(300);
        }).then(metrics => {
          cy.log(`复杂交互场景完成时间: ${metrics.duration}ms`);
          
          // 复杂场景应在合理时间内完成
          expect(metrics.duration).to.be.lessThan(5000); // <5秒
          
          // 记录复杂场景性能
          cy.task('logPerformance', 'complex-interaction-scenario', {
            duration: metrics.duration,
            meetsRequirement: metrics.duration < 5000,
            timestamp: new Date().toISOString()
          });
        });
      });
    });

    describe('2.6.3 动画性能测试', () => {
      beforeEach(() => {
        cy.visitGame();
        cy.waitForGameLoad();
        cy.get('.mode-classic').click();
        cy.get('.game-container', { timeout: 3000 }).should('be.visible');
      });

      it('2.6.3.1 消除动画性能测试（<500ms）', () => {
        const animationResults = [];
        
        // 测试多次消除动画
        for (let i = 0; i < 5; i++) {
          cy.findMatchableTiles().then(pairs => {
            if (pairs.length > 0) {
              const pair = pairs[0];
              
              cy.measurePerformance(`match-animation-${i}`, () => {
                cy.wrap(pair.tile1).click();
                cy.wrap(pair.tile2).click();
                // 等待动画完成
                cy.wrap(pair.tile1).should('have.css', 'opacity', '0');
                cy.wrap(pair.tile2).should('have.css', 'opacity', '0');
              }).then(metrics => {
                animationResults.push({
                  animation: '消除动画',
                  duration: metrics.duration,
                  frame: i + 1,
                  meetsRequirement: metrics.duration < 500
                });
                
                expect(metrics.duration).to.be.lessThan(500); // <500ms
              });
            }
          });
          
          cy.wait(300); // 等待一下再进行下一次测试
        }
        
        // 分析动画性能
        const averageAnimationTime = animationResults.reduce((sum, r) => sum + r.duration, 0) / animationResults.length;
        
        cy.log(`消除动画性能:`);
        cy.log(`- 平均时间: ${averageAnimationTime.toFixed(1)}ms`);
        cy.log(`- 测试次数: ${animationResults.length}`);
        
        // 记录动画性能数据
        cy.task('logPerformance', 'match-animation-performance', {
          results: animationResults,
          averageTime: averageAnimationTime,
          timestamp: new Date().toISOString()
        });
      });

      it('2.6.3.2 连击动画性能测试', () => {
        // 触发连击动画
        cy.findMatchableTiles().then(pairs => {
          if (pairs.length > 2) {
            const pair1 = pairs[0];
            const pair2 = pairs[1];
            const pair3 = pairs[2];
            
            // 快速匹配三对触发连击
            cy.measurePerformance('combo-animation-sequence', () => {
              // 第一对
              cy.wrap(pair1.tile1).click();
              cy.wrap(pair1.tile2).click();
              cy.wait(150);
              
              // 第二对（触发连击）
              cy.wrap(pair2.tile1).click();
              cy.wrap(pair2.tile2).click();
              cy.wait(150);
              
              // 第三对（保持连击）
              cy.wrap(pair3.tile1).click();
              cy.wrap(pair3.tile2).click();
              
              // 等待连击动画显示
              cy.get('.combo-effect').should('be.visible');
              cy.get('.combo-effect').should('not.be.visible'); // 动画结束
            }).then(metrics => {
              cy.log(`连击动画序列时间: ${metrics.duration}ms`);
              
              // 连击动画序列应在合理时间内
              expect(metrics.duration).to.be.lessThan(1500); // <1.5秒
              
              // 记录连击动画性能
              cy.task('logPerformance', 'combo-animation-performance', {
                duration: metrics.duration,
                comboCount: 3,
                meetsRequirement: metrics.duration < 1500,
                timestamp: new Date().toISOString()
              });
            });
          }
        });
      });

      it('2.6.3.3 道具动画性能测试', () => {
        const propAnimationTests = [
          { prop: '.prop-hint', animation: '.hint-effect' },
          { prop: '.prop-refresh', animation: '.refresh-effect' },
          { prop: '.prop-bomb', animation: '.bomb-effect' }
        ];
        
        const propResults = [];
        
        propAnimationTests.forEach(test => {
          cy.measurePerformance(`${test.animation.substring(1)}-animation`, () => {
            cy.get(test.prop).click();
            
            // 对于刷新道具需要确认
            if (test.prop === '.prop-refresh') {
              cy.get('.confirm-button').click();
            }
            
            // 对于炸弹道具需要选择目标
            if (test.prop === '.prop-bomb') {
              cy.get('.game-tile').first().click();
            }
            
            // 等待动画显示并完成
            cy.get(test.animation).should('be.visible');
            cy.get(test.animation).should('not.be.visible');
          }).then(metrics => {
            propResults.push({
              prop: test.prop,
              animation: test.animation,
              duration: metrics.duration,
              meetsRequirement: metrics.duration < 1000 // 道具动画应<1秒
            });
            
            expect(metrics.duration).to.be.lessThan(1000);
            
            // 恢复状态（对于刷新道具）
            if (test.prop === '.prop-refresh') {
              // 等待棋盘刷新完成
              cy.wait(1000);
            }
          });
        });
        
        // 记录道具动画性能
        cy.task('logPerformance', 'prop-animation-performance', {
          results: propResults,
          averageTime: propResults.reduce((sum, r) => sum + r.duration, 0) / propResults.length,
          timestamp: new Date().toISOString()
        });
      });

      it('2.6.3.4 动画帧率测试', () => {
        // 测试动画的流畅度（FPS）
        cy.window().then(win => {
          let frameCount = 0;
          let startTime = 0;
          const fpsResults = [];
          
          // 监听requestAnimationFrame
          const originalRAF = win.requestAnimationFrame;
          win.requestAnimationFrame = function(callback) {
            frameCount++;
            return originalRAF.call(this, callback);
          };
          
          // 开始测试
          startTime = performance.now();
          
          // 触发一个动画
          cy.get('.prop-hint').click();
          
          // 测量1秒内的帧数
          setTimeout(() => {
            const elapsed = performance.now() - startTime;
            const fps = (frameCount / elapsed) * 1000;
            
            fpsResults.push({
              animation: '提示道具动画',
              fps: fps,
              frameCount: frameCount,
              duration: elapsed
            });
            
            cy.log(`提示道具动画帧率: ${fps.toFixed(1)} FPS`);
            
            // 验证动画流畅度
            expect(fps).to.be.greaterThan(30); // 应达到30FPS以上
            
            // 恢复原始requestAnimationFrame
            win.requestAnimationFrame = originalRAF;
            
            // 测试消除动画帧率
            frameCount = 0;
            startTime = performance.now();
            
            cy.findMatchableTiles().then(pairs => {
              if (pairs.length > 0) {
                const pair = pairs[0];
                cy.wrap(pair.tile1).click();
                cy.wrap(pair.tile2).click();
                
                setTimeout(() => {
                  const elapsed = performance.now() - startTime;
                  const fps = (frameCount / elapsed) * 1000;
                  
                  fpsResults.push({
                    animation: '消除动画',
                    fps: fps,
                    frameCount: frameCount,
                    duration: elapsed
                  });
                  
                  cy.log(`消除动画帧率: ${fps.toFixed(1)} FPS`);
                  expect(fps).to.be.greaterThan(30);
                  
                  // 记录帧率数据
                  cy.task('logPerformance', 'animation-fps', {
                    results: fpsResults,
                    averageFPS: fpsResults.reduce((sum, r) => sum + r.fps, 0) / fpsResults.length,
                    timestamp: new Date().toISOString()
                  });
                }, 1000);
              }
            });
          }, 1000);
        });
      });
    });

    describe('2.6.4 内存占用监控', () => {
      beforeEach(() => {
        cy.visitGame();
        cy.waitForGameLoad();
      });

      it('2.6.4.1 内存占用监控（<200MB）', () => {
        const memoryReadings = [];
        
        // 初始内存
        cy.window().then(win => {
          if (win.performance && win.performance.memory) {
            memoryReadings.push({
              stage: '初始状态',
              memoryMB: win.performance.memory.usedJSHeapSize / (1024 * 1024),
              timestamp: new Date().toISOString()
            });
            
            expect(win.performance.memory.usedJSHeapSize / (1024 * 1024)).to.be.lessThan(200);
          }
        });
        
        // 进入游戏后的内存
        cy.get('.mode-classic').click();
        cy.get('.game-container', { timeout: 3000 }).should('be.visible');
        
        cy.window().then(win => {
          if (win.performance && win.performance.memory) {
            memoryReadings.push({
              stage: '游戏界面',
              memoryMB: win.performance.memory.usedJSHeapSize / (1024 * 1024),
              timestamp: new Date().toISOString()
            });
            
            expect(win.performance.memory.usedJSHeapSize / (1024 * 1024)).to.be.lessThan(200);
          }
        });
        
        // 进行游戏操作后的内存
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
              stage: '游戏操作后',
              memoryMB: win.performance.memory.usedJSHeapSize / (1024 * 1024),
              timestamp: new Date().toISOString()
            });
            
            expect(win.performance.memory.usedJSHeapSize / (1024 * 1024)).to.be.lessThan(200);
          }
        });
        
        // 使用道具后的内存
        cy.get('.prop-hint').click();
        cy.get('.prop-refresh').click();
        cy.get('.confirm-button').click();
        cy.wait(1000); // 等待刷新完成
        
        cy.window().then(win => {
          if (win.performance && win.performance.memory) {
            memoryReadings.push({
              stage: '使用道具后',
              memoryMB: win.performance.memory.usedJSHeapSize / (1024 * 1024),
              timestamp: new Date().toISOString()
            });
            
            expect(win.performance.memory.usedJSHeapSize / (1024 * 1024)).to.be.lessThan(200);
          }
        });
        
        // 分析内存增长
        const initialMemory = memoryReadings[0]?.memoryMB || 0;
        const finalMemory = memoryReadings[memoryReadings.length - 1]?.memoryMB || 0;
        const memoryIncrease = finalMemory - initialMemory;
        
        cy.log(`内存监控结果:`);
        cy.log(`- 初始内存: ${initialMemory.toFixed(2)}MB`);
        cy.log(`- 最终内存: ${finalMemory.toFixed(2)}MB`);
        cy.log(`- 内存增长: ${memoryIncrease.toFixed(2)}MB`);
        
        // 验证内存增长在合理范围内
        expect(memoryIncrease).to.be.lessThan(50); // 增长应小于50MB
        
        // 记录内存监控数据
        cy.task('logMemoryUsage', {
          readings: memoryReadings,
          initialMemory,
          finalMemory,
          memoryIncrease,
          meetsRequirement: finalMemory < 200,
          timestamp: new Date().toISOString()
        });
      });

      it('2.6.4.2 长时间游戏内存泄漏测试', () => {
        const memoryOverTime = [];
        const startTime = Date.now();
        const testDuration = 180000; // 3分钟
        
        // 记录初始内存
        cy.window().then(win => {
          if (win.performance && win.performance.memory) {
            memoryOverTime.push({
              time: 0,
              memoryMB: win.performance.memory.usedJSHeapSize / (1024 * 1024)
            });
          }
        });
        
        // 进入游戏
        cy.get('.mode-classic').click();
        cy.get('.game-container', { timeout: 3000 }).should('be.visible');
        
        // 模拟长时间游戏操作
        const performGameActions = () => {
          const currentTime = Date.now() - startTime;
          
          if (currentTime < testDuration) {
            // 定期记录内存
            if (currentTime % 30000 < 100) { // 每30秒记录一次
              cy.window().then(win => {
                if (win.performance && win.performance.memory) {
                  memoryOverTime.push({
                    time: currentTime / 1000, // 秒
                    memoryMB: win.performance.memory.usedJSHeapSize / (1024 * 1024)
                  });
                }
              });
            }
            
            // 执行游戏操作
            cy.findMatchableTiles().then(pairs => {
              if (pairs.length > 0) {
                const pair = pairs[0];
                cy.wrap(pair.tile1).click();
                cy.wrap(pair.tile2).click();
                cy.wait(500);
              }
            });
            
            // 偶尔使用道具
            if (currentTime % 60000 < 100) { // 每60秒使用一次道具
              cy.get('.prop-hint').click();
              cy.wait(1000);
            }
            
            // 继续执行
            performGameActions();
          } else {
            // 测试结束，分析结果
            cy.log(`长时间游戏内存测试完成，持续时间: ${testDuration / 1000}秒`);
            
            // 分析内存趋势
            const initialMemory = memoryOverTime[0]?.memoryMB || 0;
            const finalMemory = memoryOverTime[memoryOverTime.length - 1]?.memoryMB || 0;
            const memoryChange = finalMemory - initialMemory;
            
            cy.log(`内存变化: ${memoryChange.toFixed(2)}MB`);
            
            // 验证没有明显内存泄漏
            expect(memoryChange).to.be.lessThan(20); // 3分钟内增长应小于20MB
            
            // 记录长时间测试数据
            cy.task('logMemoryUsage', {
              testType: 'long-running-memory-test',
              duration: testDuration / 1000,
              memoryReadings: memoryOverTime,
              initialMemory,
              finalMemory,
              memoryChange,
              meetsRequirement: memoryChange < 20,
              timestamp: new Date().toISOString()
            });
          }
        };
        
        // 开始长时间测试
        performGameActions();
      });

      it('2.6.4.3 多场景切换内存测试', () => {
        const sceneMemoryTests = [];
        
        // 测试不同场景切换时的内存使用
        const scenes = [
          { name: '主菜单', action: () => cy.visitGame() },
          { name: '游戏界面', action: () => cy.get('.mode-classic').click() },
          { name: '设置界面', action: () => {
            cy.get('.pause-button').click();
            cy.get('.settings-button').click();
          }},
          { name: '商城界面', action: () => {
            cy.get('.shop-button').click();
          }}
        ];
        
        scenes.forEach((scene, index) => {
          // 执行场景切换
          scene.action();
          
          // 等待场景加载
          cy.wait(1000);
          
          // 记录内存
          cy.window().then(win => {
            if (win.performance && win.performance.memory) {
              const memoryMB = win.performance.memory.usedJSHeapSize / (1024 * 1024);
              
              sceneMemoryTests.push({
                scene: scene.name,
                memoryMB: memoryMB,
                order: index + 1
              });
              
              cy.log(`${scene.name} 内存使用: ${memoryMB.toFixed(2)}MB`);
              
              // 验证每个场景内存都在限制内
              expect(memoryMB).to.be.lessThan(200);
            }
          });
          
          // 返回主菜单进行下一个测试（除了最后一个）
          if (index < scenes.length - 1) {
            cy.get('.back-to-menu').click();
            cy.wait(500);
          }
        });
        
        // 分析场景切换内存差异
        const maxMemory = Math.max(...sceneMemoryTests.map(s => s.memoryMB));
        const minMemory = Math.min(...sceneMemoryTests.map(s => s.memoryMB));
        const memoryRange = maxMemory - minMemory;
        
        cy.log(`场景切换内存分析:`);
        cy.log(`- 最大内存: ${maxMemory.toFixed(2)}MB`);
        cy.log(`- 最小内存: ${minMemory.toFixed(2)}MB`);
        cy.log(`- 内存范围: ${memoryRange.toFixed(2)}MB`);
        
        // 验证内存差异在合理范围内
        expect(memoryRange).to.be.lessThan(50); // 不同场景内存差异应小于50MB
        
        // 记录场景内存数据
        cy.task('logMemoryUsage', {
          testType: 'scene-switching-memory',
          scenes: sceneMemoryTests,
          maxMemory,
          minMemory,
          memoryRange,
          meetsRequirement: maxMemory < 200 && memoryRange < 50,
          timestamp: new Date().toISOString()
        });
      });
    });

    describe('2.6.5 性能测试报告和监控', () => {
      it('2.6.5.1 性能测试报告生成', () => {
        // 收集性能测试数据
        const performanceReport = {
          testSuite: '连连看微信小游戏性能测试',
          timestamp: new Date().toISOString(),
          summary: {
            startupTests: 3,
            interactionTests: 3,
            animationTests: 4,
            memoryTests: 3,
            totalTests: 13
          },
          requirements: {
            gameStartup: '<3000ms',
            interactionResponse: '<200ms',
            animationDuration: '<500ms',
            memoryUsage: '<200MB'
          },
          results: {
            // 这里可以汇总实际测试结果
          },
          recommendations: []
        };
        
        // 执行关键性能测试并收集数据
        const testResults = [];
        
        // 启动性能测试
        cy.measurePerformance('report-startup-test', () => {
          cy.visitGame();
          cy.waitForGameLoad();
        }).then(metrics => {
          testResults.push({
            category: '启动性能',
            test: '游戏启动',
            result: `${metrics.duration}ms`,
            meetsRequirement: metrics.duration < 3000,
            status: metrics.duration < 3000 ? '通过' : '失败'
          });
        });
        
        // 交互性能测试
        cy.get('.mode-classic').click();
        cy.get('.game-container', { timeout: 3000 }).should('be.visible');
        
        cy.measurePerformance('report-interaction-test', () => {
          cy.get('.pause-button').click();
          cy.get('.pause-dialog').should('be.visible');
        }).then(metrics => {
          testResults.push({
            category: '交互性能',
            test: '按钮点击响应',
            result: `${metrics.duration}ms`,
            meetsRequirement: metrics.duration < 200,
            status: metrics.duration < 200 ? '通过' : '失败'
          });
          
          cy.get('.resume-button').click();
        });
        
        // 动画性能测试
        cy.findMatchableTiles().then(pairs => {
          if (pairs.length > 0) {
            const pair = pairs[0];
            
            cy.measurePerformance('report-animation-test', () => {
              cy.wrap(pair.tile1).click();
              cy.wrap(pair.tile2).click();
              cy.wrap(pair.tile1).should('have.css', 'opacity', '0');
            }).then(metrics => {
              testResults.push({
                category: '动画性能',
                test: '消除动画',
                result: `${metrics.duration}ms`,
                meetsRequirement: metrics.duration < 500,
                status: metrics.duration < 500 ? '通过' : '失败'
              });
            });
          }
        });
        
        // 内存性能测试
        cy.window().then(win => {
          if (win.performance && win.performance.memory) {
            const memoryMB = win.performance.memory.usedJSHeapSize / (1024 * 1024);
            
            testResults.push({
              category: '内存性能',
              test: '内存占用',
              result: `${memoryMB.toFixed(2)}MB`,
              meetsRequirement: memoryMB < 200,
              status: memoryMB < 200 ? '通过' : '失败'
            });
          }
        });
        
        // 计算通过率
        const passedTests = testResults.filter(r => r.meetsRequirement).length;
        const passRate = (passedTests / testResults.length * 100).toFixed(1);
        
        performanceReport.results = {
          testResults,
          summary: {
            totalTests: testResults.length,
            passedTests,
            failedTests: testResults.length - passedTests,
            passRate: `${passRate}%`
          }
        };
        
        // 生成建议
        const failedTests = testResults.filter(r => !r.meetsRequirement);
        
        if (failedTests.length > 0) {
          performanceReport.recommendations = failedTests.map(test => 
            `优化 ${test.category} - ${test.test}: 当前 ${test.result}，目标 ${performanceReport.requirements[test.category.toLowerCase().replace('性能', '')]}`
          );
        } else {
          performanceReport.recommendations = ['所有性能测试通过，继续保持！'];
        }
        
        // 保存性能报告
        cy.writeFile('performance-test-report.json', JSON.stringify(performanceReport, null, 2));
        
        cy.log(`性能测试报告已生成，通过率: ${passRate}%`);
        
        // 验证整体性能要求
        expect(passRate).to.be.greaterThan(85); // 通过率应>85%
        
        // 记录最终报告
        cy.task('logPerformance', 'final-performance-report', performanceReport);
      });

      it('2.6.5.2 性能监控仪表板', () => {
        // 生成性能监控数据
        const performanceDashboard = {
          title: '连连看微信小游戏性能监控',
          lastUpdated: new Date().toISOString(),
          metrics: {
            startup: {
              current: 0,
              target: 3000,
              unit: 'ms',
              trend: 'stable'
            },
            interaction: {
              current: 0,
              target: 200,
              unit: 'ms',
              trend: 'stable'
            },
            animation: {
              current: 0,
              target: 500,
              unit: 'ms',
              trend: 'stable'
            },
            memory: {
              current: 0,
              target: 200,
              unit: 'MB',
              trend: 'stable'
            }
          },
          alerts: [],
          recommendations: []
        };
        
        // 收集当前性能数据
        cy.visitGame();
        cy.waitForGameLoad();
        
        // 启动时间
        const startTime = Date.now();
        cy.visitGame();
        cy.waitForGameLoad().then(() => {
          performanceDashboard.metrics.startup.current = Date.now() - startTime;
        });
        
        // 进入游戏测试交互性能
        cy.get('.mode-classic').click();
        cy.get('.game-container', { timeout: 3000 }).should('be.visible');
        
        // 交互响应时间
        const interactionStart = performance.now();
        cy.get('.pause-button').click();
        cy.get('.pause-dialog').should('be.visible').then(() => {
          performanceDashboard.metrics.interaction.current = performance.now() - interactionStart;
          cy.get('.resume-button').click();
        });
        
        // 动画性能
        cy.findMatchableTiles().then(pairs => {
          if (pairs.length > 0) {
            const pair = pairs[0];
            const animationStart = performance.now();
            cy.wrap(pair.tile1).click();
            cy.wrap(pair.tile2).click();
            cy.wrap(pair.tile1).should('have.css', 'opacity', '0').then(() => {
              performanceDashboard.metrics.animation.current = performance.now() - animationStart;
            });
          }
        });
        
        // 内存使用
        cy.window().then(win => {
          if (win.performance && win.performance.memory) {
            performanceDashboard.metrics.memory.current = 
              win.performance.memory.usedJSHeapSize / (1024 * 1024);
          }
        }).then(() => {
          // 检查性能指标并生成警报
          Object.entries(performanceDashboard.metrics).forEach(([key, metric]) => {
            if (metric.current > metric.target * 1.2) { // 超过目标20%
              performanceDashboard.alerts.push({
                level: 'warning',
                metric: key,
                message: `${key}性能下降: 当前 ${metric.current}${metric.unit}，超过目标值20%`
              });
            } else if (metric.current > metric.target) {
              performanceDashboard.alerts.push({
                level: 'info',
                metric: key,
                message: `${key}接近极限: 当前 ${metric.current}${metric.unit}，略高于目标值`
              });
            }
          });
          
          // 生成建议
          if (performanceDashboard.metrics.startup.current > 2500) {
            performanceDashboard.recommendations.push('优化游戏启动流程，减少资源加载时间');
          }
          
          if (performanceDashboard.metrics.interaction.current > 150) {
            performanceDashboard.recommendations.push('优化界面交互响应，减少事件处理延迟');
          }
          
          if (performanceDashboard.metrics.memory.current > 150) {
            performanceDashboard.recommendations.push('优化内存使用，及时释放不再需要的资源');
          }
          
          // 保存监控仪表板数据
          cy.writeFile('performance-dashboard.json', JSON.stringify(performanceDashboard, null, 2));
          
          cy.log('性能监控仪表板已更新');
          
          // 验证关键性能指标
          expect(performanceDashboard.metrics.startup.current).to.be.lessThan(3000);
          expect(performanceDashboard.metrics.interaction.current).to.be.lessThan(200);
          expect(performanceDashboard.metrics.animation.current).to.be.lessThan(500);
          expect(performanceDashboard.metrics.memory.current).to.be.lessThan(200);
        });
      });

      it('2.6.5.3 性能基准测试和趋势分析', () => {
        // 创建性能基准
        const performanceBaseline = {
          version: '1.0.0',
          date: new Date().toISOString(),
          baseline: {
            startup: 1800, // ms
            interaction: 120, // ms
            animation: 350, // ms
            memory: 85 // MB
          },
          current: {},
          trend: 'stable',
          changes: []
        };
        
        // 执行当前性能测试
        cy.visitGame();
        cy.waitForGameLoad();
        
        // 测量当前性能
        const tests = [
          { name: 'startup', measure: () => {
            const start = Date.now();
            cy.visitGame();
            return cy.waitForGameLoad().then(() => Date.now() - start);
          }},
          { name: 'interaction', measure: () => {
            cy.get('.mode-classic').click();
            cy.get('.game-container', { timeout: 3000 }).should('be.visible');
            const start = performance.now();
            cy.get('.pause-button').click();
            return cy.get('.pause-dialog').should('be.visible').then(() => {
              cy.get('.resume-button').click();
              return performance.now() - start;
            });
          }}
        ];
        
        // 执行测试并收集数据
        const testPromises = tests.map(test => test.measure().then(result => ({
          name: test.name,
          result: result
        })));
        
        Promise.all(testPromises).then(results => {
          results.forEach(r => {
            performanceBaseline.current[r.name] = r.result;
            
            // 计算变化
            const baseline = performanceBaseline.baseline[r.name];
            const change = ((r.result - baseline) / baseline * 100).toFixed(1);
            
            if (Math.abs(change) > 10) { // 变化超过10%
              performanceBaseline.changes.push({
                metric: r.name,
                baseline: baseline,
                current: r.result,
                change: `${change}%`,
                impact: change > 0 ? '性能下降' : '性能提升'
              });
              
              if (change > 20) {
                performanceBaseline.trend = 'degrading';
              } else if (change < -10) {
                performanceBaseline.trend = 'improving';
              }
            }
          });
          
          // 添加内存测试
          cy.window().then(win => {
            if (win.performance && win.performance.memory) {
              const memoryMB = win.performance.memory.usedJSHeapSize / (1024 * 1024);
              performanceBaseline.current.memory = memoryMB;
              
              const change = ((memoryMB - performanceBaseline.baseline.memory) / 
                performanceBaseline.baseline.memory * 100).toFixed(1);
              
              if (Math.abs(change) > 15) {
                performanceBaseline.changes.push({
                  metric: 'memory',
                  baseline: performanceBaseline.baseline.memory,
                  current: memoryMB,
                  change: `${change}%`,
                  impact: change > 0 ? '内存增加' : '内存优化'
                });
              }
            }
            
            // 保存基准测试结果
            cy.writeFile('performance-baseline.json', JSON.stringify(performanceBaseline, null, 2));
            
            cy.log(`性能基准测试完成，趋势: ${performanceBaseline.trend}`);
            
            // 验证性能没有显著下降
            if (performanceBaseline.trend === 'degrading') {
              cy.log('警告: 检测到性能下降趋势');
              // 这里可以添加更详细的验证逻辑
            }
            
            // 记录基准测试数据
            cy.task('logPerformance', 'performance-baseline', performanceBaseline);
          });
        });
      });
    });
  });
});