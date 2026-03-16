const config = require('../config');

class GameLogic {
  constructor(rows = config.game.gridRows, cols = config.game.gridCols, itemTypes = config.game.itemTypes) {
    this.rows = rows;
    this.cols = cols;
    this.itemTypes = itemTypes;
    this.grid = [];
    this.selectedItems = [];
    this.score = 0;
    this.comboCount = 0;
    this.maxCombo = 0;
    this.movesCount = 0;
    this.startTime = Date.now();
  }

  // 初始化游戏网格
  initializeGrid() {
    this.grid = [];
    
    // 创建初始网格
    for (let row = 0; row < this.rows; row++) {
      this.grid[row] = [];
      for (let col = 0; col < this.cols; col++) {
        this.grid[row][col] = this.getRandomItemType();
      }
    }
    
    // 确保有可消除的对
    while (!this.hasValidMatches()) {
      this.shuffleGrid();
    }
    
    return this.grid;
  }

  // 获取随机图案类型
  getRandomItemType() {
    return Math.floor(Math.random() * this.itemTypes) + 1;
  }

  // 检查是否有可消除的对
  hasValidMatches() {
    for (let row = 0; row < this.rows; row++) {
      for (let col = 0; col < this.cols; col++) {
        if (this.grid[row][col] === 0) continue; // 跳过空位置
        
        // 检查水平方向
        if (col < this.cols - 1 && this.grid[row][col] === this.grid[row][col + 1]) {
          if (this.canConnect(row, col, row, col + 1)) {
            return true;
          }
        }
        
        // 检查垂直方向
        if (row < this.rows - 1 && this.grid[row][col] === this.grid[row + 1][col]) {
          if (this.canConnect(row, col, row + 1, col)) {
            return true;
          }
        }
      }
    }
    
    return false;
  }

  // 检查两个位置是否可以连接（连连看核心算法）
  canConnect(row1, col1, row2, col2) {
    // 如果两个位置相同或图案不同，不能连接
    if ((row1 === row2 && col1 === col2) || this.grid[row1][col1] !== this.grid[row2][col2]) {
      return false;
    }
    
    // 检查直线连接（0个拐点）
    if (this.checkStraightLine(row1, col1, row2, col2)) {
      return true;
    }
    
    // 检查一个拐点连接
    if (this.checkOneCorner(row1, col1, row2, col2)) {
      return true;
    }
    
    // 检查两个拐点连接
    if (this.checkTwoCorners(row1, col1, row2, col2)) {
      return true;
    }
    
    return false;
  }

  // 检查直线连接
  checkStraightLine(row1, col1, row2, col2) {
    // 水平直线
    if (row1 === row2) {
      const minCol = Math.min(col1, col2);
      const maxCol = Math.max(col1, col2);
      
      for (let col = minCol + 1; col < maxCol; col++) {
        if (this.grid[row1][col] !== 0) {
          return false;
        }
      }
      return true;
    }
    
    // 垂直直线
    if (col1 === col2) {
      const minRow = Math.min(row1, row2);
      const maxRow = Math.max(row1, row2);
      
      for (let row = minRow + 1; row < maxRow; row++) {
        if (this.grid[row][col1] !== 0) {
          return false;
        }
      }
      return true;
    }
    
    return false;
  }

  // 检查一个拐点连接
  checkOneCorner(row1, col1, row2, col2) {
    // 拐点1：水平然后垂直
    const corner1Row = row1;
    const corner1Col = col2;
    
    if (this.grid[corner1Row][corner1Col] === 0) {
      if (this.checkStraightLine(row1, col1, corner1Row, corner1Col) &&
          this.checkStraightLine(corner1Row, corner1Col, row2, col2)) {
        return true;
      }
    }
    
    // 拐点2：垂直然后水平
    const corner2Row = row2;
    const corner2Col = col1;
    
    if (this.grid[corner2Row][corner2Col] === 0) {
      if (this.checkStraightLine(row1, col1, corner2Row, corner2Col) &&
          this.checkStraightLine(corner2Row, corner2Col, row2, col2)) {
        return true;
      }
    }
    
    return false;
  }

  // 检查两个拐点连接
  checkTwoCorners(row1, col1, row2, col2) {
    // 检查所有可能的中间点
    for (let row = 0; row < this.rows; row++) {
      for (let col = 0; col < this.cols; col++) {
        if (this.grid[row][col] !== 0) continue;
        
        // 如果从起点到中间点可以直线连接
        if (this.checkStraightLine(row1, col1, row, col)) {
          // 检查从中间点到终点是否可以一个拐点连接
          if (this.checkOneCorner(row, col, row2, col2)) {
            return true;
          }
        }
        
        // 如果从起点到中间点可以一个拐点连接
        if (this.checkOneCorner(row1, col1, row, col)) {
          // 检查从中间点到终点是否可以直线连接
          if (this.checkStraightLine(row, col, row2, col2)) {
            return true;
          }
        }
      }
    }
    
    return false;
  }

  // 选择物品
  selectItem(row, col) {
    // 检查位置是否有效
    if (row < 0 || row >= this.rows || col < 0 || col >= this.cols) {
      return { success: false, message: '无效的位置' };
    }
    
    // 检查位置是否有物品
    if (this.grid[row][col] === 0) {
      return { success: false, message: '该位置没有物品' };
    }
    
    const position = { row, col };
    
    // 如果是第一个选择
    if (this.selectedItems.length === 0) {
      this.selectedItems.push(position);
      return { 
        success: true, 
        message: '物品已选择',
        selected: [position],
        canMatch: false
      };
    }
    
    // 如果是第二个选择
    const firstItem = this.selectedItems[0];
    
    // 检查是否选择了同一个位置
    if (firstItem.row === row && firstItem.col === col) {
      this.selectedItems = []; // 取消选择
      return { 
        success: true, 
        message: '选择已取消',
        selected: [],
        canMatch: false
      };
    }
    
    // 检查是否可以连接
    if (this.canConnect(firstItem.row, firstItem.col, row, col)) {
      this.selectedItems.push(position);
      return { 
        success: true, 
        message: '可以连接',
        selected: [firstItem, position],
        canMatch: true
      };
    } else {
      // 不能连接，替换第一个选择
      this.selectedItems = [position];
      return { 
        success: true, 
        message: '不能连接，已选择新物品',
        selected: [position],
        canMatch: false
      };
    }
  }

  // 消除匹配的物品
  matchItems() {
    if (this.selectedItems.length !== 2) {
      return { success: false, message: '需要选择两个物品' };
    }
    
    const [item1, item2] = this.selectedItems;
    
    // 验证是否可以连接
    if (!this.canConnect(item1.row, item1.col, item2.row, item2.col)) {
      return { success: false, message: '物品不能连接' };
    }
    
    // 消除物品
    this.grid[item1.row][item1.col] = 0;
    this.grid[item2.row][item2.col] = 0;
    
    // 计算得分
    const baseScore = 10;
    const distance = Math.abs(item1.row - item2.row) + Math.abs(item1.col - item2.col);
    const comboBonus = this.comboCount * 5;
    const distanceBonus = distance * 2;
    
    const scoreEarned = baseScore + comboBonus + distanceBonus;
    this.score += scoreEarned;
    
    // 更新连击
    this.comboCount++;
    if (this.comboCount > this.maxCombo) {
      this.maxCombo = this.comboCount;
    }
    
    this.movesCount++;
    
    // 重置选择
    this.selectedItems = [];
    
    // 检查游戏是否结束
    const gameFinished = this.isGameFinished();
    
    return {
      success: true,
      message: '物品消除成功',
      scoreEarned,
      totalScore: this.score,
      comboCount: this.comboCount,
      maxCombo: this.maxCombo,
      movesCount: this.movesCount,
      gameFinished,
      eliminated: [item1, item2]
    };
  }

  // 检查游戏是否结束
  isGameFinished() {
    // 检查是否所有物品都已消除
    for (let row = 0; row < this.rows; row++) {
      for (let col = 0; col < this.cols; col++) {
        if (this.grid[row][col] !== 0) {
          return false;
        }
      }
    }
    return true;
  }

  // 洗牌（当没有可消除的对时）
  shuffleGrid() {
    // 收集所有剩余的物品
    const remainingItems = [];
    for (let row = 0; row < this.rows; row++) {
      for (let col = 0; col < this.cols; col++) {
        if (this.grid[row][col] !== 0) {
          remainingItems.push(this.grid[row][col]);
        }
      }
    }
    
    // 随机打乱
    for (let i = remainingItems.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [remainingItems[i], remainingItems[j]] = [remainingItems[j], remainingItems[i]];
    }
    
    // 重新填充网格
    let index = 0;
    for (let row = 0; row < this.rows; row++) {
      for (let col = 0; col < this.cols; col++) {
        if (this.grid[row][col] !== 0) {
          this.grid[row][col] = remainingItems[index];
          index++;
        }
      }
    }
    
    // 重置连击
    this.comboCount = 0;
    
    return this.grid;
  }

  // 使用提示道具
  getHint() {
    for (let row1 = 0; row1 < this.rows; row1++) {
      for (let col1 = 0; col1 < this.cols; col1++) {
        if (this.grid[row1][col1] === 0) continue;
        
        for (let row2 = 0; row2 < this.rows; row2++) {
          for (let col2 = 0; col2 < this.cols; col2++) {
            if (this.grid[row2][col2] === 0) continue;
            if (row1 === row2 && col1 === col2) continue;
            
            if (this.grid[row1][col1] === this.grid[row2][col2]) {
              if (this.canConnect(row1, col1, row2, col2)) {
                return {
                  success: true,
                  hint: [
                    { row: row1, col: col1 },
                    { row: row2, col: col2 }
                  ]
                };
              }
            }
          }
        }
      }
    }
    
    return { success: false, message: '没有可提示的匹配' };
  }

  // 使用刷新道具
  refreshGrid() {
    // 保存当前状态
    const currentState = this.grid.map(row => [...row]);
    
    // 尝试多次洗牌，直到有可消除的对
    let attempts = 0;
    const maxAttempts = 10;
    
    while (attempts < maxAttempts) {
      this.shuffleGrid();
      if (this.hasValidMatches()) {
        return {
          success: true,
          oldGrid: currentState,
          newGrid: this.grid
        };
      }
      attempts++;
    }
    
    // 如果多次洗牌后仍然没有可消除的对，恢复原状
    this.grid = currentState;
    return {
      success: false,
      message: '刷新失败，请稍后再试'
    };
  }

  // 使用炸弹道具
  useBomb(row, col) {
    // 检查位置是否有效
    if (row < 0 || row >= this.rows || col < 0 || col >= this.cols) {
      return { success: false, message: '无效的位置' };
    }
    
    // 检查位置是否有物品
    if (this.grid[row][col] === 0) {
      return { success: false, message: '该位置没有物品' };
    }
    
    // 消除物品
    const eliminated = [{ row, col }];
    this.grid[row][col] = 0;
    
    // 计算得分
    const scoreEarned = 5;
    this.score += scoreEarned;
    
    // 重置连击
    this.comboCount = 0;
    
    return {
      success: true,
      message: '炸弹使用成功',
      scoreEarned,
      totalScore: this.score,
      eliminated
    };
  }

  // 获取游戏状态
  getGameState() {
    const now = Date.now();
    const duration = Math.floor((now - this.startTime) / 1000); // 秒
    
    return {
      grid: this.grid,
      score: this.score,
      comboCount: this.comboCount,
      maxCombo: this.maxCombo,
      movesCount: this.movesCount,
      duration,
      selectedItems: this.selectedItems,
      gameFinished: this.isGameFinished(),
      hasValidMatches: this.hasValidMatches()
    };
  }

  // 从状态恢复游戏
  static fromState(state) {
    const game = new GameLogic(state.rows || config.game.gridRows, state.cols || config.game.gridCols);
    game.grid = state.grid || [];
    game.score = state.score || 0;
    game.comboCount = state.comboCount || 0;
    game.maxCombo = state.maxCombo || 0;
    game.movesCount = state.movesCount || 0;
    game.selectedItems = state.selectedItems || [];
    game.startTime = state.startTime ? new Date(state.startTime) : Date.now();
    
    return game;
  }
}

module.exports = GameLogic;