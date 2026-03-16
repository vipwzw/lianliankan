# 界面自动化测试方案

## 测试框架选择

### 1. 前端自动化测试框架
**Cypress** + **Cocos Test Runner**
- **Cypress**: 现代化的前端测试框架，支持真实浏览器测试
- **Cocos Test Runner**: Cocos Creator官方测试工具

### 2. 测试工具栈
```javascript
// package.json测试依赖
{
  "devDependencies": {
    "cypress": "^13.0.0",
    "@cypress/cocos": "^1.0.0",
    "mocha": "^10.0.0",
    "chai": "^4.3.0",
    "sinon": "^15.0.0",
    "cypress-image-snapshot": "^4.0.0",
    "cypress-real-events": "^1.7.0"
  }
}
```

## 自动化测试架构

### 测试目录结构
```
tests/
├── cypress/
│   ├── e2e/                    # 端到端测试
│   │   ├── game-logic.cy.js    # 游戏逻辑测试
│   │   ├── ui-interaction.cy.js # UI交互测试
│   │   └── user-flow.cy.js     # 用户流程测试
│   ├── component/              # 组件测试
│   │   ├── game-board.cy.js    # 游戏棋盘测试
│   │   ├── ui-elements.cy.js   # UI元素测试
│   │   └── popups.cy.js        # 弹窗测试
│   ├── fixtures/               # 测试数据
│   │   ├── users.json
│   │   └── game-states.json
│   ├── plugins/                # Cypress插件
│   │   └── index.js
│   └── support/                # 支持文件
│       ├── commands.js         # 自定义命令
│       └── e2e.js              # 测试配置
├── unit/                       # 单元测试
│   ├── game-logic.test.js      # 游戏逻辑单元测试
│   ├── utils.test.js           # 工具函数测试
│   └── components.test.js      # 组件单元测试
└── visual/                     # 视觉回归测试
    ├── screenshots/            # 基准截图
    └── comparisons/            # 对比结果
```

## 核心测试用例

### 1. 游戏界面自动化测试

#### 1.1 主界面测试
```javascript
// tests/cypress/e2e/main-ui.cy.js
describe('主界面自动化测试', () => {
  beforeEach(() => {
    cy.visitGame() // 自定义命令：访问游戏
  })

  it('应该正确显示游戏标题', () => {
    cy.get('[data-testid="game-title"]')
      .should('be.visible')
      .and('contain.text', '连连看')
  })

  it('应该显示所有游戏模式按钮', () => {
    const gameModes = ['经典模式', '限时挑战', '闯关模式', '好友对战', '合作模式']
    
    gameModes.forEach(mode => {
      cy.get(`[data-testid="mode-${mode}"]`)
        .should('be.visible')
        .and('contain.text', mode)
    })
  })

  it('应该显示用户信息区域', () => {
    cy.get('[data-testid="user-avatar"]').should('be.visible')
    cy.get('[data-testid="user-coins"]').should('be.visible')
    cy.get('[data-testid="user-energy"]').should('be.visible')
  })

  it('应该正确响应按钮点击', () => {
    cy.get('[data-testid="mode-经典模式"]').click()
    cy.url().should('include', '/classic')
    cy.get('[data-testid="game-board"]').should('be.visible')
  })
})
```

#### 1.2 游戏界面测试
```javascript
// tests/cypress/e2e/game-ui.cy.js
describe('游戏界面自动化测试', () => {
  beforeEach(() => {
    cy.visitGame('/classic')
  })

  it('应该正确显示游戏棋盘', () => {
    cy.get('[data-testid="game-board"]')
      .should('be.visible')
      .and('have.css', 'display', 'grid')
    
    // 验证8×12网格
    cy.get('[data-testid="tile"]').should('have.length', 96)
  })

  it('应该显示游戏状态栏', () => {
    cy.get('[data-testid="timer"]').should('be.visible')
    cy.get('[data-testid="score"]').should('be.visible')
    cy.get('[data-testid="combo"]').should('be.visible')
    cy.get('[data-testid="pause-btn"]').should('be.visible')
  })

  it('应该显示道具栏', () => {
    const props = ['refresh', 'hint', 'bomb']
    
    props.forEach(prop => {
      cy.get(`[data-testid="prop-${prop}"]`)
        .should('be.visible')
        .and('not.be.disabled')
    })
  })

  it('应该正确响应图案点击', () => {
    // 找到一对可消除的图案
    cy.findMatchableTiles().then(([tile1, tile2]) => {
      cy.get(tile1).click()
      cy.get(tile1).should('have.class', 'selected')
      
      cy.get(tile2).click()
      // 验证消除动画
      cy.get(tile1).should('not.exist')
      cy.get(tile2).should('not.exist')
    })
  })
})
```

### 2. 弹窗和对话框测试

#### 2.1 暂停菜单测试
```javascript
// tests/cypress/e2e/popups.cy.js
describe('弹窗自动化测试', () => {
  it('应该正确显示和操作暂停菜单', () => {
    cy.visitGame('/classic')
    
    // 点击暂停按钮
    cy.get('[data-testid="pause-btn"]').click()
    cy.get('[data-testid="pause-menu"]').should('be.visible')
    
    // 验证菜单选项
    const options = ['继续游戏', '重新开始', '返回主菜单', '设置']
    options.forEach(option => {
      cy.get(`[data-testid="pause-${option}"]`).should('be.visible')
    })
    
    // 测试继续游戏
    cy.get('[data-testid="pause-继续游戏"]').click()
    cy.get('[data-testid="pause-menu"]').should('not.be.visible')
    
    // 测试返回主菜单
    cy.get('[data-testid="pause-btn"]').click()
    cy.get('[data-testid="pause-返回主菜单"]').click()
    cy.url().should('include', '/home')
  })
})

describe('设置对话框测试', () => {
  it('应该正确操作设置对话框', () => {
    cy.visitGame('/home')
    cy.get('[data-testid="settings-btn"]').click()
    cy.get('[data-testid="settings-dialog"]').should('be.visible')
    
    // 测试音量控制
    cy.get('[data-testid="music-volume"]')
      .invoke('val', 50)
      .trigger('change')
    
    cy.get('[data-testid="sfx-volume"]')
      .invoke('val', 70)
      .trigger('change')
    
    // 测试开关控制
    cy.get('[data-testid="vibration-toggle"]').click()
    cy.get('[data-testid="simplify-effects-toggle"]').click()
    
    // 保存设置
    cy.get('[data-testid="save-settings"]').click()
    cy.get('[data-testid="settings-dialog"]').should('not.be.visible')
  })
})
```

### 3. 用户流程测试

#### 3.1 完整游戏流程测试
```javascript
// tests/cypress/e2e/user-flow.cy.js
describe('完整用户流程自动化测试', () => {
  it('应该完成从登录到游戏的完整流程', () => {
    // 1. 微信登录流程
    cy.mockWechatLogin('test_user_123')
    cy.visitGame('/home')
    
    // 验证登录成功
    cy.get('[data-testid="user-avatar"]').should('be.visible')
    cy.get('[data-testid="user-name"]').should('contain.text', '测试用户')
    
    // 2. 选择游戏模式
    cy.get('[data-testid="mode-经典模式"]').click()
    cy.url().should('include', '/classic')
    
    // 3. 进行游戏
    cy.playGameSession({
      duration: 30, // 30秒
      targetScore: 1000
    })
    
    // 4. 游戏结束
    cy.get('[data-testid="game-over"]').should('be.visible')
    cy.get('[data-testid="final-score"]').should('contain.text', '分')
    
    // 5. 分享成绩
    cy.get('[data-testid="share-btn"]').click()
    cy.get('[data-testid="share-dialog"]').should('be.visible')
    cy.mockWechatShare()
    
    // 6. 返回主菜单
    cy.get('[data-testid="back-to-home"]').click()
    cy.url().should('include', '/home')
  })
})

describe('道具使用流程测试', () => {
  it('应该正确使用所有道具', () => {
    cy.visitGame('/classic')
    
    // 使用提示道具
    cy.get('[data-testid="prop-hint"]').click()
    cy.get('[data-testid="hint-effect"]').should('be.visible')
    
    // 使用刷新道具
    cy.get('[data-testid="prop-refresh"]').click()
    cy.get('[data-testid="refresh-confirm"]').click()
    
    // 使用炸弹道具
    cy.get('[data-testid="prop-bomb"]').click()
    cy.get('[data-testid="tile"]').first().click()
    cy.get('[data-testid="bomb-effect"]').should('be.visible')
  })
})
```

## 视觉回归测试

### 1. 界面截图对比测试
```javascript
// tests/cypress/e2e/visual-regression.cy.js
describe('视觉回归测试', () => {
  it('主界面视觉一致性测试', () => {
    cy.visitGame('/home')
    
    // 截取全屏截图
    cy.screenshot('home-page', {
      capture: 'fullPage',
      overwrite: true
    })
    
    // 与基准截图对比
    cy.compareSnapshot('home-page', 0.01) // 允许1%的差异
  })
  
  it('游戏界面视觉一致性测试', () => {
    cy.visitGame('/classic')
    
    // 截取游戏棋盘
    cy.get('[data-testid="game-board"]').screenshot('game-board')
    cy.compareSnapshot('game-board', 0.02)
    
    // 截取状态栏
    cy.get('[data-testid="status-bar"]').screenshot('status-bar')
    cy.compareSnapshot('status-bar', 0.01)
  })
  
  it('弹窗视觉一致性测试', () => {
    cy.visitGame('/classic')
    
    // 打开暂停菜单
    cy.get('[data-testid="pause-btn"]').click()
    cy.get('[data-testid="pause-menu"]').screenshot('pause-menu')
    cy.compareSnapshot('pause-menu', 0.01)
    
    // 打开设置对话框
    cy.get('[data-testid="settings-btn"]').click()
    cy.get('[data-testid="settings-dialog"]').screenshot('settings-dialog')
    cy.compareSnapshot('settings-dialog', 0.01)
  })
})
```

### 2. 响应式设计测试
```javascript
// tests/cypress/e2e/responsive-test.cy.js
describe('响应式设计自动化测试', () => {
  const devices = [
    { name: 'iPhone 12', width: 390, height: 844 },
    { name: 'iPad', width: 768, height: 1024 },
    { name: 'Desktop', width: 1920, height: 1080 },
    { name: 'Small Mobile', width: 320, height: 568 }
  ]
  
  devices.forEach(device => {
    it(`应该在 ${device.name} 上正确显示`, () => {
      cy.viewport(device.width, device.height)
      cy.visitGame('/home')
      
      // 验证布局适应性
      cy.get('[data-testid="game-modes"]')
        .should('be.visible')
        .and('have.css', 'flex-direction', 
          device.width < 768 ? 'column' : 'row'
        )
      
      // 截屏记录
      cy.screenshot(`home-${device.name.replace(' ', '-')}`)
    })
  })
})
```

## 性能测试自动化

### 1. 界面渲染性能测试
```javascript
// tests/cypress/e2e/performance-test.cy.js
describe('界面性能自动化测试', () => {
  it('应该测量游戏启动时间', () => {
    const startTime = Date.now()
    
    cy.visitGame('/classic', {
      onLoad: () => {
        const loadTime = Date.now() - startTime
        cy.log(`游戏启动时间: ${loadTime}ms`)
        
        // 断言启动时间小于3秒
        expect(loadTime).to.be.lessThan(3000)
      }
    })
  })
  
  it('应该测量界面交互响应时间', () => {
    cy.visitGame('/home')
    
    // 测量按钮点击响应时间
    cy.get('[data-testid="mode-经典模式"]').then($btn => {
      const startTime = Date.now()
      
      cy.wrap($btn).click().then(() => {
        const responseTime = Date.now() - startTime
        cy.log(`按钮点击响应时间: ${responseTime}ms`)
        
        // 断言响应时间小于200ms
        expect(responseTime).to.be.lessThan(200)
      })
    })
  })
  
  it('应该测量动画性能', () => {
    cy.visitGame('/classic')
    
    // 触发消除动画并测量性能
    cy.findMatchableTiles().then(([tile1, tile2]) => {
      const startTime = Date.now()
      
      cy.get(tile1).click()
      cy.get(tile2).click().then(() => {
        const animationTime = Date.now() - startTime
        cy.log(`消除动画时间: ${animationTime}ms`)
        
        // 断言动画时间小于500ms
        expect(animationTime).to.be.lessThan(500)
      })
    })
  })
})
```

## 自动化测试配置

### 1. Cypress配置文件
```javascript
// cypress.config.js
const { defineConfig } = require('cypress')

module.exports = defineConfig({
  projectId: 'lianliankan-game',
  
  e2e: {
    baseUrl: 'http://localhost:3000',
    specPattern: 'tests/cypress/e2e/**/*.cy.{js,jsx,ts,tsx}',
    supportFile: 'tests/cypress/support/e2e.js',
    
    // 测试环境配置
    env: {
      gameApi: 'http://localhost:8080/api',
      wechatMock: true
    },
    
    // 视口设置
    viewportWidth: 1280,
    viewportHeight: 720,
    
    // 视频录制
    video: true,
    videoCompression: 32,
    
    // 截图设置
    screenshotOnRunFailure: true,
    
    // 重试机制
    retries: {
      runMode: 2,
      openMode: 0
    }
  },
  
  component: {
    devServer: {
      framework: 'react',
      bundler: 'webpack'
    }
  }
})
```

### 2. 自定义命令
```javascript
// tests/cypress/support/commands.js
Cypress.Commands.add('visitGame', (path = '/home') => {
  cy.visit(`http://localhost:3000${path}`)
  
  // 等待游戏加载完成
  cy.get('[data-testid="game-loaded"]', { timeout: 10000 })
    .should('be.visible')
})

Cypress.Commands.add('findMatchableTiles', () => {
  // 实现查找可匹配图案的逻辑
  return cy.get('[data-testid="tile"]').then($tiles => {
    const tiles = $tiles.toArray()
    const matchablePairs = []
    
    // 简化版匹配算法
    for (let i = 0; i < tiles.length; i++) {
      for (let j = i + 1; j < tiles.length; j++) {
        if (tiles[i].dataset.type === tiles[j].dataset.type) {
          matchablePairs.push([tiles[i], tiles[j]])
          break
        }
      }
      if (matchablePairs.length > 0) break
    }
    
    return matchablePairs[0] || [tiles[0], tiles[1]]
  })
})

Cypress.Commands.add('playGameSession', (options = {}) => {
  const { duration = 30, targetScore = 1000 } = options
  
  cy.log(`开始游戏会话: ${duration}秒`)
  
  // 模拟游戏过程
  for (let i = 0; i < 10; i++) {
    cy.findMatchableTiles().then(([tile1, tile2]) => {
      cy.get(tile1).click()
      cy.get(tile2).click()
      cy.wait(500) // 等待动画完成
    })
  }
  
  cy.wait(duration * 1000)
})

Cypress.Commands.add('mockWechatLogin', (userId) => {
  cy.intercept('POST', '/api/wechat/login', {
