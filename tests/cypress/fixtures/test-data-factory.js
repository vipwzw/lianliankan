// 测试数据工厂
class TestDataFactory {
  // 生成游戏棋盘数据
  static generateGameBoard(rows = 8, cols = 12) {
    const totalTiles = rows * cols;
    const tileTypes = ['animal', 'fruit', 'symbol', 'shape', 'color', 'number'];
    
    // 确保每个类型出现偶数次
    const tiles = [];
    for (let i = 0; i < totalTiles; i += 2) {
      const type = tileTypes[Math.floor(Math.random() * tileTypes.length)];
      tiles.push({ id: i, type, matched: false });
      tiles.push({ id: i + 1, type, matched: false });
    }
    
    // 打乱顺序
    for (let i = tiles.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [tiles[i], tiles[j]] = [tiles[j], tiles[i]];
    }
    
    return {
      rows,
      cols,
      tiles,
      totalPairs: totalTiles / 2,
      remainingPairs: totalTiles / 2
    };
  }
  
  // 生成用户测试数据
  static generateUserData(overrides = {}) {
    const baseData = {
      userId: `user_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      nickName: '测试用户',
      avatarUrl: 'https://example.com/avatar.jpg',
      gender: 1,
      city: '上海',
      country: '中国',
      coins: 1000,
      energy: 50,
      level: 5,
      experience: 250,
      props: {
        refresh: 3,
        hint: 5,
        bomb: 2
      },
      gameStats: {
        totalGames: 25,
        wins: 18,
        highestScore: 12500,
        averageScore: 8500,
        totalPlayTime: 3600 // 秒
      }
    };
    
    return { ...baseData, ...overrides };
  }
  
  // 生成游戏状态数据
  static generateGameState(overrides = {}) {
    const baseState = {
      gameId: `game_${Date.now()}`,
      mode: 'classic',
      difficulty: 'normal',
      timeLimit: 300, // 5分钟
      elapsedTime: 0,
      score: 0,
      combo: 0,
      maxCombo: 0,
      moves: 0,
      hintsUsed: 0,
      propsUsed: 0,
      isPaused: false,
      isGameOver: false,
      board: this.generateGameBoard(),
      selectedTiles: [],
      matchedTiles: []
    };
    
    return { ...baseState, ...overrides };
  }
  
  // 生成测试游戏会话
  static generateGameSession(options = {}) {
    const {
      duration = 180, // 3分钟
      moves = 25,
      score = 8500,
      combo = 5
    } = options;
    
    return {
      sessionId: `session_${Date.now()}`,
      startTime: new Date().toISOString(),
      endTime: new Date(Date.now() + duration * 1000).toISOString(),
      duration,
      moves,
      score,
      maxCombo: combo,
      propsUsed: {
        refresh: 1,
        hint: 2,
        bomb: 0
      },
      result: 'win',
      rewards: {
        coins: 150,
        experience: 50,
        items: []
      }
    };
  }
  
  // 生成网络错误数据
  static generateNetworkError(type = 'timeout') {
    const errors = {
      timeout: {
        code: 'NETWORK_TIMEOUT',
        message: '网络请求超时',
        retryable: true
      },
      disconnected: {
        code: 'NETWORK_DISCONNECTED',
        message: '网络连接已断开',
        retryable: true
      },
      serverError: {
        code: 'SERVER_ERROR',
        message: '服务器内部错误',
        retryable: false
      },
      paymentFailed: {
        code: 'PAYMENT_FAILED',
        message: '支付失败',
        retryable: true
      }
    };
    
    return errors[type] || errors.timeout;
  }
  
  // 生成视觉测试数据
  static generateVisualTestData() {
    return {
      viewports: [
        { width: 375, height: 667, name: 'iPhone 12' },
        { width: 768, height: 1024, name: 'iPad' },
        { width: 1920, height: 1080, name: 'Desktop' },
        { width: 320, height: 568, name: 'Small Phone' }
      ],
      pages: [
        { name: 'main-menu', selector: '.main-container' },
        { name: 'game-board', selector: '.game-container' },
        { name: 'pause-menu', selector: '.pause-dialog' },
        { name: 'settings', selector: '.settings-dialog' },
        { name: 'game-over', selector: '.game-over-dialog' }
      ]
    };
  }
  
  // 生成性能测试数据
  static generatePerformanceMetrics() {
    return {
      thresholds: {
        gameStart: 3000, // 3秒
        interaction: 200, // 200ms
        animation: 500, // 500ms
        memory: 200 // 200MB
      },
      measurements: {
        loadTime: null,
        renderTime: null,
        interactionTimes: {},
        animationTimes: {},
        memoryUsage: []
      }
    };
  }
}

// 导出工厂类
if (typeof module !== 'undefined' && module.exports) {
  module.exports = TestDataFactory;
}

// 全局可用
if (typeof window !== 'undefined') {
  window.TestDataFactory = TestDataFactory;
}