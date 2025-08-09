/**
 * 俄罗斯方块游戏核心逻辑
 */
class Tetris {
    constructor(canvasId) {
        // 获取画布和上下文
        this.canvas = document.getElementById(canvasId);
        this.ctx = this.canvas.getContext('2d');
        
        // 游戏配置
        this.cols = 10;
        this.rows = 20;
        this.blockSize = 0; // 将在resize中计算
        
        // 游戏状态
        this.score = 0;
        this.level = 1;
        this.gameOver = false;
        this.isPaused = false;
        
        // 方块形状定义 (I, J, L, O, S, T, Z)
        this.shapes = [
            [[1, 1, 1, 1]],  // I
            [[1, 0, 0], [1, 1, 1]],  // J
            [[0, 0, 1], [1, 1, 1]],  // L
            [[1, 1], [1, 1]],  // O
            [[0, 1, 1], [1, 1, 0]],  // S
            [[0, 1, 0], [1, 1, 1]],  // T
            [[1, 1, 0], [0, 1, 1]]   // Z
        ];
        
        // 方块颜色
        this.colors = [
            '#00FFFF',  // I - 青色
            '#0000FF',  // J - 蓝色
            '#FF7F00',  // L - 橙色
            '#FFFF00',  // O - 黄色
            '#00FF00',  // S - 绿色
            '#800080',  // T - 紫色
            '#FF0000'   // Z - 红色
        ];
        
        // 当前方块
        this.currentShape = null;
        this.currentColor = '';
        this.currentX = 0;
        this.currentY = 0;
        
        // 游戏板
        this.board = [];
        
        // 游戏速度（毫秒）
        this.dropInterval = 1000;
        this.dropCounter = 0;
        this.lastTime = 0;
        
        // 初始化
        this.init();
    }
    
    // 初始化游戏
    init() {
        // 调整画布大小
        this.resize();
        window.addEventListener('resize', () => this.resize());
        
        // 初始化游戏板
        this.resetBoard();
        
        // 生成第一个方块
        this.newShape();
        
        // 开始游戏循环
        requestAnimationFrame(time => this.update(time));
    }
    
    // 调整画布大小
    resize() {
        const containerWidth = this.canvas.parentElement.clientWidth;
        const containerHeight = this.canvas.parentElement.clientHeight;
        
        this.canvas.width = containerWidth;
        this.canvas.height = containerHeight;
        
        // 计算方块大小
        this.blockSize = Math.min(
            Math.floor(containerWidth / this.cols),
            Math.floor(containerHeight / this.rows)
        );
    }
    
    // 重置游戏板
    resetBoard() {
        this.board = Array(this.rows).fill().map(() => Array(this.cols).fill(0));
    }
    
    // 生成新方块
    newShape() {
        const randomIndex = Math.floor(Math.random() * this.shapes.length);
        this.currentShape = this.shapes[randomIndex];
        this.currentColor = this.colors[randomIndex];
        
        // 设置初始位置（居中）
        this.currentX = Math.floor((this.cols - this.currentShape[0].length) / 2);
        this.currentY = 0;
        
        // 检查游戏是否结束
        if (this.collision(0, 0)) {
            this.gameOver = true;
            document.getElementById('game-over').classList.remove('hidden');
            document.getElementById('final-score').textContent = this.score;
        }
    }
    
    // 碰撞检测
    collision(offsetX, offsetY, shape = this.currentShape) {
        for (let y = 0; y < shape.length; y++) {
            for (let x = 0; x < shape[y].length; x++) {
                if (shape[y][x] !== 0) {
                    const newX = this.currentX + x + offsetX;
                    const newY = this.currentY + y + offsetY;
                    
                    // 检查边界
                    if (newX < 0 || newX >= this.cols || newY >= this.rows) {
                        return true;
                    }
                    
                    // 检查已有方块
                    if (newY >= 0 && this.board[newY][newX] !== 0) {
                        return true;
                    }
                }
            }
        }
        return false;
    }
    
    // 旋转方块
    rotate() {
        if (this.gameOver || this.isPaused) return;
        
        // 创建旋转后的形状
        const rotated = [];
        for (let x = 0; x < this.currentShape[0].length; x++) {
            const row = [];
            for (let y = this.currentShape.length - 1; y >= 0; y--) {
                row.push(this.currentShape[y][x]);
            }
            rotated.push(row);
        }
        
        // 检查旋转后是否会碰撞
        if (!this.collision(0, 0, rotated)) {
            this.currentShape = rotated;
        }
    }
    
    // 移动方块
    move(dir) {
        if (this.gameOver || this.isPaused) return;
        
        if (!this.collision(dir, 0)) {
            this.currentX += dir;
        }
    }
    
    // 下落方块
    drop() {
        if (this.gameOver || this.isPaused) return;
        
        if (!this.collision(0, 1)) {
            this.currentY++;
        } else {
            // 固定方块到游戏板
            this.freeze();
            // 检查并清除完整行
            this.clearLines();
            // 生成新方块
            this.newShape();
        }
    }
    
    // 快速下落
    hardDrop() {
        if (this.gameOver || this.isPaused) return;
        
        while (!this.collision(0, 1)) {
            this.currentY++;
        }
        this.drop();
    }
    
    // 固定方块到游戏板
    freeze() {
        for (let y = 0; y < this.currentShape.length; y++) {
            for (let x = 0; x < this.currentShape[y].length; x++) {
                if (this.currentShape[y][x] !== 0) {
                    const boardY = this.currentY + y;
                    if (boardY >= 0) {
                        this.board[boardY][this.currentX + x] = this.currentColor;
                    }
                }
            }
        }
    }
    
    // 清除完整行
    clearLines() {
        let linesCleared = 0;
        
        for (let y = this.rows - 1; y >= 0; y--) {
            let isLineComplete = true;
            
            for (let x = 0; x < this.cols; x++) {
                if (this.board[y][x] === 0) {
                    isLineComplete = false;
                    break;
                }
            }
            
            if (isLineComplete) {
                // 移除该行
                this.board.splice(y, 1);
                // 在顶部添加新行
                this.board.unshift(Array(this.cols).fill(0));
                // 增加计数
                linesCleared++;
                // 重新检查当前行（因为上面的行下移了）
                y++;
            }
        }
        
        // 更新分数
        if (linesCleared > 0) {
            // 分数计算：行数^2 * 100 * 当前等级
            const points = Math.pow(linesCleared, 2) * 100 * this.level;
            this.score += points;
            document.getElementById('score').textContent = this.score;
            
            // 每清除10行提升一个等级
            const totalLines = Math.floor(this.score / (100 * this.level));
            if (totalLines >= 10) {
                this.level++;
                document.getElementById('level').textContent = this.level;
                // 提高游戏速度
                this.dropInterval = Math.max(100, 1000 - (this.level - 1) * 100);
            }
        }
    }
    
    // 绘制游戏
    draw() {
        // 清空画布
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
        
        // 计算游戏区域的偏移量，使其居中
        const offsetX = (this.canvas.width - this.cols * this.blockSize) / 2;
        const offsetY = (this.canvas.height - this.rows * this.blockSize) / 2;
        
        // 绘制游戏板
        for (let y = 0; y < this.rows; y++) {
            for (let x = 0; x < this.cols; x++) {
                if (this.board[y][x] !== 0) {
                    this.drawBlock(
                        offsetX + x * this.blockSize,
                        offsetY + y * this.blockSize,
                        this.board[y][x]
                    );
                }
            }
        }
        
        // 绘制当前方块
        if (this.currentShape) {
            for (let y = 0; y < this.currentShape.length; y++) {
                for (let x = 0; x < this.currentShape[y].length; x++) {
                    if (this.currentShape[y][x] !== 0) {
                        this.drawBlock(
                            offsetX + (this.currentX + x) * this.blockSize,
                            offsetY + (this.currentY + y) * this.blockSize,
                            this.currentColor
                        );
                    }
                }
            }
        }
        
        // 绘制网格
        this.ctx.strokeStyle = '#333';
        this.ctx.lineWidth = 0.5;
        
        for (let y = 0; y <= this.rows; y++) {
            this.ctx.beginPath();
            this.ctx.moveTo(offsetX, offsetY + y * this.blockSize);
            this.ctx.lineTo(offsetX + this.cols * this.blockSize, offsetY + y * this.blockSize);
            this.ctx.stroke();
        }
        
        for (let x = 0; x <= this.cols; x++) {
            this.ctx.beginPath();
            this.ctx.moveTo(offsetX + x * this.blockSize, offsetY);
            this.ctx.lineTo(offsetX + x * this.blockSize, offsetY + this.rows * this.blockSize);
            this.ctx.stroke();
        }
    }
    
    // 绘制单个方块
    drawBlock(x, y, color) {
        this.ctx.fillStyle = color;
        this.ctx.fillRect(x, y, this.blockSize, this.blockSize);
        
        // 绘制边框
        this.ctx.strokeStyle = '#000';
        this.ctx.lineWidth = 1;
        this.ctx.strokeRect(x, y, this.blockSize, this.blockSize);
        
        // 绘制高光效果
        this.ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
        this.ctx.beginPath();
        this.ctx.moveTo(x, y);
        this.ctx.lineTo(x + this.blockSize, y);
        this.ctx.lineTo(x, y + this.blockSize);
        this.ctx.fill();
    }
    
    // 游戏更新
    update(time) {
        const deltaTime = time - this.lastTime;
        this.lastTime = time;
        
        if (!this.gameOver && !this.isPaused) {
            this.dropCounter += deltaTime;
            
            if (this.dropCounter > this.dropInterval) {
                this.drop();
                this.dropCounter = 0;
            }
        }
        
        this.draw();
        requestAnimationFrame(time => this.update(time));
    }
    
    // 重新开始游戏
    restart() {
        this.score = 0;
        document.getElementById('score').textContent = '0';
        
        this.level = 1;
        document.getElementById('level').textContent = '1';
        
        this.dropInterval = 1000;
        this.gameOver = false;
        
        document.getElementById('game-over').classList.add('hidden');
        
        this.resetBoard();
        this.newShape();
    }
    
    // 暂停/继续游戏
    togglePause() {
        this.isPaused = !this.isPaused;
        return this.isPaused;
    }
}

// 当页面加载完成后初始化游戏
document.addEventListener('DOMContentLoaded', () => {
    // 创建游戏实例
    window.tetrisGame = new Tetris('game-canvas');
    
    // 重新开始按钮
    document.getElementById('restart-btn').addEventListener('click', () => {
        window.tetrisGame.restart();
    });
});