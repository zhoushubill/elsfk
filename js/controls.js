/**
 * 游戏控制逻辑 - 包括触摸、语音和按键控制
 */
document.addEventListener('DOMContentLoaded', () => {
    // 获取游戏实例
    const tetrisGame = window.tetrisGame;
    
    // 控制模式按钮
    const voiceModeBtn = document.getElementById('voice-mode');
    const touchModeBtn = document.getElementById('touch-mode');
    const keyModeBtn = document.getElementById('key-mode');
    
    // 控制区域
    const touchControls = document.querySelector('.touch-controls');
    const voiceControls = document.querySelector('.voice-controls');
    
    // 当前控制模式
    let currentMode = 'touch';
    
    // 语音识别对象
    let recognition = null;
    let isListening = false;
    
    // 初始化触摸控制
    initTouchControls();
    
    // 初始化按键控制
    initKeyControls();
    
    // 模式切换事件
    voiceModeBtn.addEventListener('click', () => switchMode('voice'));
    touchModeBtn.addEventListener('click', () => switchMode('touch'));
    keyModeBtn.addEventListener('click', () => switchMode('key'));
    
    /**
     * 切换控制模式
     */
    function switchMode(mode) {
        
        // 更新按钮状态
        voiceModeBtn.classList.toggle('active', mode === 'voice');
        touchModeBtn.classList.toggle('active', mode === 'touch');
        keyModeBtn.classList.toggle('active', mode === 'key');
        
        // 更新控制区域显示
        touchControls.classList.toggle('hidden', mode !== 'touch');
        voiceControls.classList.toggle('hidden', mode !== 'voice');
        
        // 更新当前模式
        currentMode = mode;
        
        // 处理语音识别
        if (mode === 'voice') {
            initVoiceControls();
        } else if (isListening) {
            stopVoiceRecognition();
        }
    }
    
    /**
     * 初始化触摸控制
     */
    function initTouchControls() {
        // 为每个按钮添加触摸事件（同时支持点击和触摸）
        const controlButtons = {
            'left-btn': () => tetrisGame.move(-1),
            'right-btn': () => tetrisGame.move(1),
            'down-btn': () => tetrisGame.drop(),
            'rotate-btn': () => tetrisGame.rotate(),
            'drop-btn': () => tetrisGame.hardDrop()
        };
        
        // 为每个按钮添加触摸和点击事件
        Object.entries(controlButtons).forEach(([id, action]) => {
            const button = document.getElementById(id);
            if (!button) return;
            
            // 添加触摸事件
            button.addEventListener('touchstart', (e) => {
                e.preventDefault(); // 防止页面滚动
                action();
            });
            
            // 保留点击事件（用于桌面设备）
            button.addEventListener('click', (e) => {
                // 如果是触摸设备触发的点击，则忽略（避免重复触发）
                if (e.pointerType === 'touch') return;
                action();
            });
        });
    }
    
    /**
     * 初始化按键控制
     */
    function initKeyControls() {
        document.addEventListener('keydown', (e) => {
            // 只有在按键模式或游戏结束时才响应按键
            if (currentMode !== 'key' && !tetrisGame.gameOver) return;
            
            switch (e.key) {
                case 'ArrowLeft':
                    tetrisGame.move(-1);
                    break;
                case 'ArrowRight':
                    tetrisGame.move(1);
                    break;
                case 'ArrowDown':
                    tetrisGame.drop();
                    break;
                case 'ArrowUp':
                    tetrisGame.rotate();
                    break;
                case ' ':
                    tetrisGame.hardDrop();
                    break;
                case 'p':
                    tetrisGame.togglePause();
                    break;
            }
        });
    }
    
    /**
     * 初始化语音控制
     */
    function initVoiceControls() {
        // 检查浏览器是否支持语音识别
        if (!('webkitSpeechRecognition' in window) && !('SpeechRecognition' in window)) {
            document.getElementById('voice-status').textContent = '您的浏览器不支持语音识别';
            document.getElementById('voice-command').textContent = '请使用Chrome浏览器或其他支持语音识别的浏览器';
            
            // 显示更详细的错误信息
            console.error('语音识别API不可用');
            alert('您的浏览器不支持语音识别功能。请使用最新版本的Chrome、Edge或Safari浏览器。');
            
            // 自动切换回触摸模式
            setTimeout(() => switchMode('touch'), 100);
            return;
        }
        
        // 创建语音识别对象
        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        recognition = new SpeechRecognition();
        
        // 配置语音识别
        recognition.continuous = true;
        recognition.interimResults = false;
        recognition.lang = 'zh-CN';
        
        // 开始监听
        startVoiceRecognition();
        
        // 语音识别结果处理
        recognition.onresult = (event) => {
            const last = event.results.length - 1;
            const command = event.results[last][0].transcript.trim().toLowerCase();
            
            document.getElementById('voice-command').textContent = `识别到: "${command}"`;
            
            // 处理语音命令
            if (command.includes('左') || command.includes('向左')) {
                tetrisGame.move(-1);
            } else if (command.includes('右') || command.includes('向右')) {
                tetrisGame.move(1);
            } else if (command.includes('下') || command.includes('向下')) {
                tetrisGame.drop();
            } else if (command.includes('旋转') || command.includes('转')) {
                tetrisGame.rotate();
            } else if (command.includes('落下') || command.includes('快速') || command.includes('掉落')) {
                tetrisGame.hardDrop();
            } else if (command.includes('暂停')) {
                tetrisGame.togglePause();
            } else if (command.includes('继续')) {
                if (tetrisGame.isPaused) {
                    tetrisGame.togglePause();
                }
            } else if (command.includes('重新开始') || command.includes('重来')) {
                tetrisGame.restart();
            }
        };
        
        // 错误处理
        recognition.onerror = (event) => {
            console.error('语音识别错误:', event.error);
            
            // 根据错误类型提供更具体的反馈
            let errorMessage = '';
            switch(event.error) {
                case 'not-allowed':
                case 'permission-denied':
                    errorMessage = '麦克风访问被拒绝，请允许浏览器使用麦克风';
                    break;
                case 'no-speech':
                    errorMessage = '未检测到语音，请对着麦克风说话';
                    break;
                case 'audio-capture':
                    errorMessage = '无法捕获音频，请检查麦克风设备';
                    break;
                case 'network':
                    errorMessage = '网络错误，请检查您的网络连接';
                    break;
                case 'aborted':
                    errorMessage = '语音识别已中止';
                    break;
                default:
                    errorMessage = `语音识别错误: ${event.error}`;
            }
            
            document.getElementById('voice-status').textContent = errorMessage;
            
            // 如果不是因为中止而结束，则尝试重新启动
            if (event.error !== 'aborted' && currentMode === 'voice') {
                // 显示重试提示
                document.getElementById('voice-command').textContent = '正在尝试重新启动语音识别...';
                
                setTimeout(() => {
                    if (currentMode === 'voice' && !isListening) {
                        startVoiceRecognition();
                    }
                }, 1000);
            }
        };
        
        // 识别结束时重新启动
        recognition.onend = () => {
            isListening = false;
            
            // 如果仍处于语音模式，则重新启动
            if (currentMode === 'voice') {
                setTimeout(() => {
                    if (currentMode === 'voice' && !isListening) {
                        startVoiceRecognition();
                    }
                }, 500);
            }
        };
    }
    
    /**
     * 开始语音识别
     */
    function startVoiceRecognition() {
        if (recognition && !isListening) {
            try {
                // 请求麦克风权限并启动语音识别
                recognition.start();
                isListening = true;
                document.getElementById('voice-status').textContent = '语音控制已启用 - 正在监听...';
                
                // 提示用户已开始语音识别
                console.log('语音识别已启动');
                
                // 在移动设备上显示额外提示
                if (/Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent)) {
                    document.getElementById('voice-command').textContent = '请允许麦克风访问权限并对着手机说话';
                }
            } catch (error) {
                console.error('启动语音识别失败:', error);
                document.getElementById('voice-status').textContent = '启动语音识别失败: ' + error.message;
                
                // 显示更友好的错误信息
                if (error.name === 'NotAllowedError') {
                    alert('请允许浏览器访问麦克风，否则语音控制功能无法使用。');
                } else {
                    alert('启动语音识别失败。请检查您的麦克风设置，或尝试使用其他浏览器。');
                }
                
                // 自动切换回触摸模式
                setTimeout(() => switchMode('touch'), 100);
            }
        }
    }
    
    /**
     * 停止语音识别
     */
    function stopVoiceRecognition() {
        if (recognition && isListening) {
            try {
                recognition.stop();
                isListening = false;
                document.getElementById('voice-status').textContent = '语音控制已停用';
            } catch (error) {
                console.error('停止语音识别失败:', error);
            }
        }
    }
    
    // 添加触摸滑动控制
    let touchStartX = 0;
    let touchStartY = 0;
    let touchEndX = 0;
    let touchEndY = 0;
    
    // 游戏区域触摸事件
    const gameCanvas = document.getElementById('game-canvas');
    
    gameCanvas.addEventListener('touchstart', (e) => {
        if (currentMode !== 'touch') return;
        
        touchStartX = e.changedTouches[0].screenX;
        touchStartY = e.changedTouches[0].screenY;
    }, false);
    
    gameCanvas.addEventListener('touchend', (e) => {
        if (currentMode !== 'touch') return;
        
        touchEndX = e.changedTouches[0].screenX;
        touchEndY = e.changedTouches[0].screenY;
        handleSwipe();
    }, false);
    
    // 处理滑动手势
    function handleSwipe() {
        const horizontalDiff = touchEndX - touchStartX;
        const verticalDiff = touchEndY - touchStartY;
        
        // 降低滑动阈值，提高响应性
        const threshold = 30; // 降低滑动阈值
        
        // 确定主要方向
        if (Math.abs(horizontalDiff) > Math.abs(verticalDiff)) {
            // 水平滑动
            if (horizontalDiff > threshold) {
                // 向右滑动
                tetrisGame.move(1);
            } else if (horizontalDiff < -threshold) {
                // 向左滑动
                tetrisGame.move(-1);
            }
        } else {
            // 垂直滑动
            if (verticalDiff > threshold) {
                // 向下滑动
                tetrisGame.drop();
            } else if (verticalDiff < -threshold) {
                // 向上滑动
                tetrisGame.rotate();
            }
        }
    }
    
    // 双击屏幕快速下落
    let lastTap = 0;
    gameCanvas.addEventListener('touchend', (e) => {
        if (currentMode !== 'touch') return;
        
        const currentTime = new Date().getTime();
        const tapLength = currentTime - lastTap;
        
        if (tapLength < 300 && tapLength > 0) {
            // 双击
            tetrisGame.hardDrop();
            e.preventDefault();
        }
        
        lastTap = currentTime;
    });
});