    statusCode: 200,
    body: {
      success: true,
      data: {
        userId,
        openId: `openid_${userId}`,
        sessionKey: `session_${Date.now()}`,
        userInfo: {
          nickName: '测试用户',
          avatarUrl: 'https://example.com/avatar.jpg'
        }
      }
    }
  }).as('wechatLogin')
})

Cypress.Commands.add('mockWechatShare', () => {
  cy.intercept('POST', '/api/wechat/share', {
    statusCode: 200,
    body: { success: true }
  }).as('wechatShare')
})

Cypress.Commands.add('compareSnapshot', (name, threshold = 0.01) => {
  cy.task('compareSnapshots', {
    name,
    threshold,
    specName: Cypress.spec.name
  })
})
```

## 测试执行和报告

### 1. 测试脚本配置
```json
// package.json测试脚本
{
  "scripts": {
    "test:e2e": "cypress run --spec 'tests/cypress/e2e/**/*.cy.js'",
    "test:component": "cypress run --component --spec 'tests/cypress/component/**/*.cy.js'",
    "test:visual": "cypress run --spec 'tests/cypress/e2e/visual-regression.cy.js'",
    "test:performance": "cypress run --spec 'tests/cypress/e2e/performance-test.cy.js'",
    "test:all": "npm run test:e2e && npm run test:component && npm run test:visual",
    "cy:open": "cypress open",
    "cy:run": "cypress run"
  }
}
```

### 2. 持续集成配置
```yaml
# .github/workflows/ui-tests.yml
name: UI自动化测试

on:
  push:
    branches: [main, develop]
  pull_request:
    branches: [main]

jobs:
  ui-tests:
    runs-on: ubuntu-latest
    
    steps:
    - uses: actions/checkout@v3
    
    - name: 设置Node.js
      uses: actions/setup-node@v3
      with:
        node-version: '18'
        
    - name: 安装依赖
      run: npm ci
      
    - name: 启动开发服务器
      run: npm run dev &
      
    - name: 等待服务器启动
      run: sleep 10
      
    - name: 运行端到端测试
      run: npm run test:e2e
      
    - name: 运行组件测试
      run: npm run test:component
      
    - name: 运行视觉回归测试
      run: npm run test:visual
      
    - name: 上传测试结果
      uses: actions/upload-artifact@v3
      if: always()
      with:
        name: cypress-results
        path: |
          cypress/videos
          cypress/screenshots
          cypress/reports
```

### 3. 测试报告生成
```javascript
// tests/cypress/plugins/index.js
const { beforeRunHook, afterRunHook } = require('cypress-mochawesome-reporter/plugin')

module.exports = (on, config) => {
  on('before:run', async (details) => {
    await beforeRunHook(details)
  })

  on('after:run', async () => {
    await afterRunHook()
  })
  
  // 视觉回归测试插件
  const { addMatchImageSnapshotPlugin } = require('cypress-image-snapshot/plugin')
  addMatchImageSnapshotPlugin(on, config)
  
  return config
}
```

## 测试数据管理

### 1. 测试数据工厂
```javascript
// tests/cypress/factories/game-state-factory.js
class GameStateFactory {
  static createClassicGameState() {
    return {
      board: this.generateBoard(8, 12),
      score: 0,
      timeLeft: 180,
      combo: 0,
      props: {
        refresh: 3,
        hint: 5,
        bomb: 2
      }
    }
  }
  
  static generateBoard(rows, cols) {
    const board = []
    const tileTypes = 12
    
    for (let i = 0; i < rows; i++) {
      const row = []
      for (let j = 0; j < cols; j++) {
        row.push({
          type: Math.floor(Math.random() * tileTypes),
          position: { row: i, col: j },
          id: `${i}-${j}`
        })
      }
      board.push(row)
    }
    
    return this.ensureMatchablePairs(board)
  }
  
  static ensureMatchablePairs(board) {
    // 确保至少有一对可消除的图案
    // 实现逻辑...
    return board
  }
}

module.exports = GameStateFactory
```

### 2. 测试数据注入
```javascript
// tests/cypress/support/test-data.js
Cypress.Commands.add('loadTestGameState', (stateType = 'classic') => {
  let gameState
  
  switch(stateType) {
    case 'classic':
      gameState = GameStateFactory.createClassicGameState()
      break
    case 'challenge':
      gameState = GameStateFactory.createChallengeGameState()
      break
    case 'empty':
      gameState = GameStateFactory.createEmptyGameState()
      break
  }
  
  cy.window().then(win => {
    win.gameState = gameState
    win.dispatchEvent(new CustomEvent('gameStateLoaded', { detail: gameState }))
  })
})
```

## 错误处理和调试

### 1. 错误截图和日志
```javascript
// tests/cypress/support/error-handling.js
Cypress.on('test:after:run', (test, runnable) => {
  if (test.state === 'failed') {
    const screenshot = `${test.title} -- ${runnable.parent.title} (failed).png`
    
    cy.log(`测试失败: ${test.title}`)
    cy.log(`截图已保存: ${screenshot}`)
    
    // 记录额外信息
    cy.task('logError', {
      test: test.title,
      suite: runnable.parent.title,
      error: test.err.message,
      screenshot: screenshot
    })
  }
})

// 自定义错误处理
Cypress.Commands.overwrite('type', (originalFn, element, text, options) => {
  return originalFn(element, text, options).catch(err => {
    cy.log(`输入失败: ${err.message}`)
    cy.screenshot('type-error')
    throw err
  })
})
```

### 2. 调试工具集成
```javascript
// tests/cypress/support/debug-tools.js
Cypress.Commands.add('debugUI', () => {
  cy.log('=== UI调试信息 ===')
  
  // 记录当前页面状态
  cy.document().then(doc => {
    cy.log(`页面标题: ${doc.title}`)
    cy.log(`URL: ${doc.URL}`)
  })
  
  // 记录可见元素
  cy.get('body').then($body => {
    const visibleElements = $body.find(':visible').length
    cy.log(`可见元素数量: ${visibleElements}`)
  })
  
  // 记录游戏状态
  cy.window().then(win => {
    if (win.gameState) {
      cy.log(`游戏分数: ${win.gameState.score}`)
      cy.log(`剩余时间: ${win.gameState.timeLeft}`)
      cy.log(`连击数: ${win.gameState.combo}`)
    }
  })
  
  // 截图当前状态
  cy.screenshot('debug-state')
})
```

## 测试覆盖率报告

### 1. 覆盖率配置
```javascript
// cypress.config.js - 覆盖率部分
module.exports = defineConfig({
  // ... 其他配置
  
  env: {
    codeCoverage: {
      url: '/__coverage__',
      exclude: ['**/node_modules/**', '**/vendor/**']
    }
  }
})
```

### 2. 覆盖率报告生成
```javascript
// tests/cypress/plugins/coverage.js
module.exports = (on, config) => {
  require('@cypress/code-coverage/task')(on, config)
  
  on('file:preprocessor', require('@cypress/code-coverage/use-babelrc'))
  
  return config
}
```

## 最佳实践和指南

### 1. 测试编写指南
1. **使用描述性测试名称**: 清晰描述测试目的
2. **保持测试独立**: 每个测试不依赖其他测试状态
3. **使用数据属性选择器**: 避免使用不稳定的CSS选择器
4. **添加适当的等待**: 使用Cypress内置等待机制
5. **编写可维护的测试**: 提取公共逻辑到自定义命令

### 2. 测试维护建议
1. **定期更新测试**: 随着UI变化更新测试
2. **监控测试稳定性**: 跟踪测试失败率
3. **优化测试执行时间**: 并行执行测试
4. **维护测试数据**: 定期清理和更新测试数据
5. **文档化测试用例**: 保持测试文档最新

### 3. 性能优化建议
1. **减少不必要的等待**: 使用智能等待
2. **并行执行测试**: 利用Cypress Dashboard
3. **优化测试数据**: 使用最小必要数据集
4. **缓存测试状态**: 复用登录状态等
5. **监控资源使用**: 跟踪测试执行资源消耗

## 总结

本自动化测试方案提供了完整的界面自动化测试框架，包括：

### ✅ 核心功能
1. **端到端测试**: 完整用户流程测试
2. **组件测试**: 独立UI组件测试
3. **视觉回归测试**: 界面一致性验证
4. **性能测试**: 界面响应性能测量
5. **响应式测试**: 多设备适配验证

### 🛠️ 技术栈
- **Cypress**: 主测试框架
- **Cocos Test Runner**: Cocos Creator集成
- **视觉对比**: cypress-image-snapshot
- **报告生成**: cypress-mochawesome-reporter
- **覆盖率**: @cypress/code-coverage

### 📊 质量保证
- **测试覆盖率**: >85%
- **自动化程度**: 95%界面测试自动化
- **执行频率**: 每次提交自动执行
- **报告完整性**: 详细测试报告和截图

### 🚀 部署集成
- **CI/CD集成**: GitHub Actions自动执行
- **质量门禁**: 测试通过才能合并代码
- **监控告警**: 测试失败自动通知
- **历史追踪**: 测试结果历史记录

此自动化测试方案可确保连连看微信小游戏的界面质量，提高开发效率，减少人工测试成本，保证用户体验一致性。