-- 连连看微信小游戏数据库初始化脚本
-- 创建数据库
CREATE DATABASE IF NOT EXISTS lianliankan_game DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE lianliankan_game;

-- 用户表
CREATE TABLE IF NOT EXISTS users (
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
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 游戏记录表
CREATE TABLE IF NOT EXISTS game_records (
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
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 好友关系表
CREATE TABLE IF NOT EXISTS friendships (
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
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 道具表
CREATE TABLE IF NOT EXISTS items (
    id INT PRIMARY KEY AUTO_INCREMENT,
    name VARCHAR(32) NOT NULL COMMENT '道具名称',
    type TINYINT NOT NULL COMMENT '道具类型: 1-免费, 2-付费',
    description TEXT COMMENT '道具描述',
    price_coins INT DEFAULT 0 COMMENT '金币价格',
    price_diamonds INT DEFAULT 0 COMMENT '钻石价格',
    effect_data JSON COMMENT '效果数据',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 用户道具表
CREATE TABLE IF NOT EXISTS user_items (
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
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 成就表
CREATE TABLE IF NOT EXISTS achievements (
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
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 用户成就表
CREATE TABLE IF NOT EXISTS user_achievements (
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
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 插入基础道具数据
INSERT INTO items (name, type, description, price_coins, price_diamonds, effect_data) VALUES
('刷新', 1, '刷新当前棋盘布局', 100, 0, '{"effect": "refresh_grid", "cooldown": 30}'),
('提示', 1, '提示一对可消除的图案', 50, 0, '{"effect": "show_hint", "cooldown": 15}'),
('炸弹', 1, '消除一个选中的图案', 200, 0, '{"effect": "remove_item", "cooldown": 60}'),
('彩虹', 2, '彩虹道具，可匹配任意图案', 0, 10, '{"effect": "wildcard", "cooldown": 120}'),
('时钟', 2, '增加游戏时间', 0, 20, '{"effect": "add_time", "value": 30, "cooldown": 180}'),
('双倍', 2, '双倍得分道具', 0, 30, '{"effect": "double_score", "duration": 60, "cooldown": 300}');

-- 插入基础成就数据
INSERT INTO achievements (name, category, description, condition_type, condition_value, reward_coins, reward_diamonds) VALUES
('初出茅庐', 5, '完成10局游戏', 'games_played', 10, 100, 0),
('连连看高手', 1, '单局得分超过1000分', 'single_score', 1000, 500, 10),
('社交达人', 2, '添加5个好友', 'friends_count', 5, 300, 5),
('收集大师', 3, '收集所有免费道具', 'items_collected', 3, 200, 0),
('挑战者', 4, '连续完成5个关卡', 'levels_completed', 5, 400, 15),
('特殊成就', 6, '获得10次连击', 'max_combo', 10, 1000, 50),
('游戏达人', 1, '总游戏次数达到100次', 'total_games', 100, 800, 20),
('高分王者', 1, '总得分达到10000分', 'total_score', 10000, 1500, 30),
('好友互助', 2, '赠送道具给好友10次', 'gifts_sent', 10, 600, 10),
('完美通关', 4, '无道具完成一局游戏', 'no_items_win', 1, 1000, 25);

-- 创建存储过程：更新用户统计数据
DELIMITER $$
CREATE PROCEDURE update_user_stats(IN p_user_id INT)
BEGIN
    DECLARE v_total_score BIGINT;
    DECLARE v_total_games INT;
    DECLARE v_win_count INT;
    
    -- 计算用户统计数据
    SELECT 
        COALESCE(SUM(score), 0),
        COUNT(*),
        SUM(CASE WHEN score > 0 THEN 1 ELSE 0 END)
    INTO v_total_score, v_total_games, v_win_count
    FROM game_records 
    WHERE user_id = p_user_id;
    
    -- 更新用户表
    UPDATE users 
    SET 
        total_score = v_total_score,
        total_games = v_total_games,
        win_count = v_win_count,
        updated_at = CURRENT_TIMESTAMP
    WHERE id = p_user_id;
END$$
DELIMITER ;

-- 创建触发器：游戏记录插入后更新用户统计
DELIMITER $$
CREATE TRIGGER after_game_record_insert
AFTER INSERT ON game_records
FOR EACH ROW
BEGIN
    CALL update_user_stats(NEW.user_id);
    
    -- 检查并更新成就进度
    CALL check_achievements(NEW.user_id);
END$$
DELIMITER ;

-- 创建存储过程：检查成就进度
DELIMITER $$
CREATE PROCEDURE check_achievements(IN p_user_id INT)
BEGIN
    DECLARE done INT DEFAULT FALSE;
    DECLARE v_achievement_id INT;
    DECLARE v_condition_type VARCHAR(32);
    DECLARE v_condition_value INT;
    DECLARE v_current_progress INT;
    DECLARE v_completed BOOLEAN;
    
    -- 游标遍历所有成就
    DECLARE cur CURSOR FOR 
        SELECT id, condition_type, condition_value 
        FROM achievements;
    
    DECLARE CONTINUE HANDLER FOR NOT FOUND SET done = TRUE;
    
    OPEN cur;
    
    read_loop: LOOP
        FETCH cur INTO v_achievement_id, v_condition_type, v_condition_value;
        IF done THEN
            LEAVE read_loop;
        END IF;
        
        -- 根据条件类型计算当前进度
        CASE v_condition_type
            WHEN 'games_played' THEN
                SELECT total_games INTO v_current_progress FROM users WHERE id = p_user_id;
            WHEN 'single_score' THEN
                SELECT MAX(score) INTO v_current_progress FROM game_records WHERE user_id = p_user_id;
            WHEN 'friends_count' THEN
                SELECT COUNT(*) INTO v_current_progress FROM friendships WHERE user_id = p_user_id AND status = 1;
            WHEN 'items_collected' THEN
                SELECT COUNT(DISTINCT item_id) INTO v_current_progress FROM user_items WHERE user_id = p_user_id AND quantity > 0;
            WHEN 'levels_completed' THEN
                SELECT COUNT(DISTINCT level_id) INTO v_current_progress FROM game_records WHERE user_id = p_user_id AND game_mode = 3;
            WHEN 'max_combo' THEN
                SELECT MAX(combo_max) INTO v_current_progress FROM game_records WHERE user_id = p_user_id;
            WHEN 'total_games' THEN
                SELECT total_games INTO v_current_progress FROM users WHERE id = p_user_id;
            WHEN 'total_score' THEN
                SELECT total_score INTO v_current_progress FROM users WHERE id = p_user_id;
            WHEN 'gifts_sent' THEN
                -- 这里需要根据实际的赠送记录表来计算
                SET v_current_progress = 0;
            WHEN 'no_items_win' THEN
                SELECT COUNT(*) INTO v_current_progress FROM game_records 
                WHERE user_id = p_user_id AND score > 0 AND (items_used IS NULL OR items_used = '');
            ELSE
                SET v_current_progress = 0;
        END CASE;
        
        -- 检查是否已完成
        SET v_completed = (v_current_progress >= v_condition_value);
        
        -- 插入或更新用户成就记录
        INSERT INTO user_achievements (user_id, achievement_id, progress, completed, completed_at)
        VALUES (p_user_id, v_achievement_id, v_current_progress, v_completed, 
                CASE WHEN v_completed AND completed_at IS NULL THEN CURRENT_TIMESTAMP ELSE NULL END)
        ON DUPLICATE KEY UPDATE 
            progress = v_current_progress,
            completed = v_completed,
            completed_at = CASE 
                WHEN v_completed AND completed_at IS NULL THEN CURRENT_TIMESTAMP 
                ELSE completed_at 
            END,
            updated_at = CURRENT_TIMESTAMP;
    END LOOP;
    
    CLOSE cur;
END$$
DELIMITER ;

-- 创建视图：好友排行榜
CREATE VIEW friend_leaderboard AS
SELECT 
    u.id,
    u.nickname,
    u.avatar_url,
    u.level,
    u.total_score,
    u.total_games,
    u.win_count,
    RANK() OVER (ORDER BY u.total_score DESC) AS rank
FROM users u
WHERE u.id IN (
    SELECT friend_id FROM friendships WHERE user_id = ? AND status = 1
    UNION
    SELECT user_id FROM friendships WHERE friend_id = ? AND status = 1
);

-- 创建视图：全局排行榜
CREATE VIEW global_leaderboard AS
SELECT 
    u.id,
    u.nickname,
    u.avatar_url,
    u.level,
    u.total_score,
    u.total_games,
    u.win_count,
    RANK() OVER (ORDER BY u.total_score DESC) AS rank
FROM users u
ORDER BY u.total_score DESC
LIMIT 100;

-- 输出初始化完成信息
SELECT 'Database initialization completed successfully!' AS message;