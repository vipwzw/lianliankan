# 数据库设计文档

## 数据库架构

### MySQL - 核心业务数据
用于存储用户信息、游戏记录、排行榜等结构化数据。

### MongoDB - 游戏状态和社交数据
用于存储游戏状态、聊天记录、动态数据等非结构化数据。

### Redis - 缓存和会话管理
用于缓存热点数据、用户会话、排行榜实时数据等。

## MySQL表设计

### 用户表 (users)
```sql
CREATE TABLE users (
    id INT PRIMARY KEY AUTO_INCREMENT,
    openid VARCHAR(64) UNIQUE NOT NULL COMMENT '微信openid',
    unionid VARCHAR(64) COMMENT '微信unionid',
    nickname VARCHAR(64) NOT NULL COMMENT '用户昵称',
    avatar_url VARCHAR(512) COMMENT '头像URL',
    gender TINYINT DEFAULT 0 COMMENT '性别: 0-未知, 1-男, 2-女',
    country VARCHAR(32) COMMENT '国家',
    province VARCHAR(32) COMMENT '省份',
    city VARCHAR(32) COMMENT '城市',
    level INT DEFAULT 1 COMMENT '用户等级',
    experience INT DEFAULT 0 COMMENT '经验值',
    coins INT DEFAULT 0 COMMENT '金币数量',
    diamonds INT DEFAULT 0 COMMENT '钻石数量',
    total_score BIGINT DEFAULT 0 COMMENT '总得分',
    total_games INT DEFAULT 0 COMMENT '总游戏次数',
    win_count INT DEFAULT 0 COMMENT '胜利次数',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_openid (openid),
    INDEX idx_level (level),
    INDEX idx_total_score (total_score DESC)
);
```

### 游戏记录表 (game_records)
```sql
CREATE TABLE game_records (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    user_id INT NOT NULL COMMENT '用户ID',
    game_mode TINYINT NOT NULL COMMENT '游戏模式: 1-经典, 2-限时, 3-闯关, 4-对战, 5-合作',
    level_id INT DEFAULT 0 COMMENT '关卡ID（闯关模式使用）',
    score INT NOT NULL COMMENT '本局得分',
    duration INT NOT NULL COMMENT '游戏时长（秒）',
    moves_count INT NOT NULL COMMENT '操作次数',
    combo_max INT DEFAULT 0 COMMENT '最大连击数',
    items_used TEXT COMMENT '使用的道具',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_user_id (user_id),
    INDEX idx_game_mode (game_mode),
    INDEX idx_created_at (created_at DESC)
);
```

### 好友关系表 (friendships)
```sql
CREATE TABLE friendships (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    user_id INT NOT NULL COMMENT '用户ID',
    friend_id INT NOT NULL COMMENT '好友ID',
    status TINYINT DEFAULT 1 COMMENT '状态: 1-好友, 2-已删除',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    UNIQUE KEY uk_user_friend (user_id, friend_id),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (friend_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_user_id (user_id),
    INDEX idx_friend_id (friend_id)
);
```

### 道具表 (items)
```sql
CREATE TABLE items (
    id INT PRIMARY KEY AUTO_INCREMENT,
    name VARCHAR(32) NOT NULL COMMENT '道具名称',
    type TINYINT NOT NULL COMMENT '道具类型: 1-免费, 2-付费',
    description TEXT COMMENT '道具描述',
    price_coins INT DEFAULT 0 COMMENT '金币价格',
    price_diamonds INT DEFAULT 0 COMMENT '钻石价格',
    effect_data JSON COMMENT '效果数据',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

### 用户道具表 (user_items)
```sql
CREATE TABLE user_items (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    user_id INT NOT NULL COMMENT '用户ID',
    item_id INT NOT NULL COMMENT '道具ID',
    quantity INT DEFAULT 0 COMMENT '道具数量',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    UNIQUE KEY uk_user_item (user_id, item_id),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (item_id) REFERENCES items(id) ON DELETE CASCADE,
    INDEX idx_user_id (user_id)
);
```

### 成就表 (achievements)
```sql
CREATE TABLE achievements (
    id INT PRIMARY KEY AUTO_INCREMENT,
    name VARCHAR(64) NOT NULL COMMENT '成就名称',
    category TINYINT NOT NULL COMMENT '成就类别: 1-游戏, 2-社交, 3-收集, 4-挑战, 5-成长, 6-特殊',
    description TEXT COMMENT '成就描述',
    condition_type VARCHAR(32) NOT NULL COMMENT '条件类型',
    condition_value INT NOT NULL COMMENT '条件值',
    reward_coins INT DEFAULT 0 COMMENT '奖励金币',
    reward_diamonds INT DEFAULT 0 COMMENT '奖励钻石',
    icon_url VARCHAR(512) COMMENT '图标URL',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

### 用户成就表 (user_achievements)
```sql
CREATE TABLE user_achievements (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    user_id INT NOT NULL COMMENT '用户ID',
    achievement_id INT NOT NULL COMMENT '成就ID',
    progress INT DEFAULT 0 COMMENT '当前进度',
    completed BOOLEAN DEFAULT FALSE COMMENT '是否完成',
    completed_at TIMESTAMP NULL COMMENT '完成时间',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    UNIQUE KEY uk_user_achievement (user_id, achievement_id),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (achievement_id) REFERENCES achievements(id) ON DELETE CASCADE,
    INDEX idx_user_id (user_id),
    INDEX idx_completed (completed)
);
```

## MongoDB集合设计

### 游戏状态集合 (game_states)
```javascript
{
    _id: ObjectId,
    game_id: String,          // 游戏唯一ID
    user_id: Number,          // 用户ID
    game_mode: Number,        // 游戏模式
    level_id: Number,         // 关卡ID
    grid_data: Array,         // 8×12网格数据
    selected_items: Array,    // 已选中的物品
    score: Number,            // 当前得分
    time_left: Number,        // 剩余时间
    combo_count: Number,      // 当前连击数
    items_available: Object,  // 可用道具
    created_at: Date,
    updated_at: Date
}
```

### 聊天消息集合 (chat_messages)
```javascript
{
    _id: ObjectId,
    room_id: String,          // 聊天室ID
    sender_id: Number,        // 发送者ID
    message_type: String,     // 消息类型: text, image, gift
    content: String,          // 消息内容
    metadata: Object,         // 元数据
    created_at: Date
}
```

### 排行榜缓存集合 (leaderboard_cache)
```javascript
{
    _id: ObjectId,
    leaderboard_type: String, // 排行榜类型: daily, weekly, monthly, all_time
    period: String,           // 时间段标识
    data: Array,              // 排行榜数据
    updated_at: Date
}
```

## Redis键设计

### 用户会话
```
session:{session_id} -> JSON用户数据
```

### 实时排行榜
```
leaderboard:daily -> Sorted Set (score -> user_id)
leaderboard:weekly -> Sorted Set (score -> user_id)
leaderboard:monthly -> Sorted Set (score -> user_id)
```

### 游戏匹配队列
```
matchmaking:{game_mode} -> List of user_ids
```

### 用户在线状态
```
user:online:{user_id} -> timestamp
```

### 道具使用限制
```
item:cooldown:{user_id}:{item_id} -> timestamp
```

## 初始化脚本

创建数据库初始化脚本 `db/init.sql` 用于初始化所有表结构和基础数据。