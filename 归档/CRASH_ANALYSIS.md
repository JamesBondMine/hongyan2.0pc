# 应用崩溃分析与解决方案

## 📊 崩溃类型总结

### 1. GPU 崩溃 (exitCode: -36861)
**原因**: `crashed`  
**退出码**: `-36861`

#### 可能触发场景
- 显卡驱动与 Chromium 渲染引擎不兼容
- 硬件加速导致的渲染错误
- 大量 Canvas/WebGL 操作
- 视频播放或图片渲染失败

#### 解决方案
```javascript
// 在 index.cjs 中添加启动参数
app.commandLine.appendSwitch('disable-gpu'); // 禁用 GPU 加速
app.commandLine.appendSwitch('disable-software-rasterizer'); // 禁用软件光栅化
```

---

### 2. 内存溢出崩溃 (OOM)
**原因**: `oom` (Out of Memory)  
**退出码**: `-536870904` (0xE0000008)

#### 可能触发场景
- 聊天消息加载过多（特别是图片/视频）
- 消息列表未实现虚拟滚动
- 图片未释放，导致内存泄漏
- 长时间运行未清理缓存

#### 内存使用监控
当前应用的内存使用情况会在崩溃日志中记录：
```javascript
memoryInfo: {
  heapUsed: xxx MB,   // 已使用的堆内存
  heapTotal: xxx MB,  // 总堆内存
  rss: xxx MB         // 常驻内存
}
```

---

## 🛠️ 预防措施

### 短期措施（立即可实施）

#### 1. 增加 Node.js 内存限制
在 `index.cjs` 顶部添加：
```javascript
app.commandLine.appendSwitch('js-flags', '--max-old-space-size=4096');
```

#### 2. 定期清理内存
添加定时器，定期触发垃圾回收提示：
```javascript
// 每 10 分钟触发一次
setInterval(() => {
  if (global.gc) {
    global.gc();
    console.log('手动触发垃圾回收');
  }
}, 10 * 60 * 1000);
```

启动时添加参数：
```javascript
app.commandLine.appendSwitch('js-flags', '--expose-gc');
```

#### 3. 监控内存使用
添加内存监控 IPC：
```javascript
ipcMain.handle('getMemoryUsage', () => {
  return {
    process: process.memoryUsage(),
    system: process.getSystemMemoryInfo(),
  };
});
```

---

### 中期措施（需要代码重构）

#### 1. 实现消息列表虚拟滚动
使用 `react-virtualized` 或 `react-window`：
```jsx
import { FixedSizeList } from 'react-window';

<FixedSizeList
  height={600}
  itemCount={messages.length}
  itemSize={80}
  width="100%"
>
  {({ index, style }) => (
    <div style={style}>
      <Message data={messages[index]} />
    </div>
  )}
</FixedSizeList>
```

#### 2. 图片懒加载与释放
```jsx
// 使用 Intersection Observer 实现懒加载
const ImageWithLazyLoad = ({ src }) => {
  const [loaded, setLoaded] = useState(false);
  const imgRef = useRef();

  useEffect(() => {
    const observer = new IntersectionObserver((entries) => {
      if (entries[0].isIntersecting) {
        setLoaded(true);
      }
    });

    if (imgRef.current) {
      observer.observe(imgRef.current);
    }

    return () => observer.disconnect();
  }, []);

  return (
    <img
      ref={imgRef}
      src={loaded ? src : 'placeholder.png'}
      alt=""
    />
  );
};
```

#### 3. 限制消息历史加载数量
```javascript
const MAX_MESSAGES_IN_MEMORY = 500;

function loadMessages(userId) {
  // 只保留最近 500 条消息在内存中
  const messages = getAllMessages(userId).slice(-MAX_MESSAGES_IN_MEMORY);
  return messages;
}
```

---

### 长期措施（架构优化）

#### 1. 消息分页加载
- 实现向上滚动时动态加载历史消息
- 向下滚动时卸载旧消息
- 使用 IndexedDB 存储消息，不全部加载到内存

#### 2. 图片缓存策略
```javascript
// 限制图片缓存大小
const IMAGE_CACHE_SIZE = 100 * 1024 * 1024; // 100MB

// 使用 LRU 缓存算法
class ImageCache {
  constructor(maxSize) {
    this.maxSize = maxSize;
    this.currentSize = 0;
    this.cache = new Map();
  }

  set(key, value) {
    if (this.currentSize + value.size > this.maxSize) {
      this.evict();
    }
    this.cache.set(key, value);
    this.currentSize += value.size;
  }

  evict() {
    // 删除最久未使用的图片
    const firstKey = this.cache.keys().next().value;
    const removed = this.cache.get(firstKey);
    this.cache.delete(firstKey);
    this.currentSize -= removed.size;
  }
}
```

#### 3. Worker 线程处理大文件
对于大图片或文件的处理，使用 Worker 线程：
```javascript
// 在主进程中
const { Worker } = require('worker_threads');

function processLargeImage(imagePath) {
  return new Promise((resolve, reject) => {
    const worker = new Worker('./imageProcessor.js');
    worker.postMessage({ imagePath });
    
    worker.on('message', resolve);
    worker.on('error', reject);
    worker.on('exit', (code) => {
      if (code !== 0) reject(new Error(`Worker stopped with exit code ${code}`));
    });
  });
}
```

---

## 📈 监控与告警

### 添加内存告警机制
```javascript
// 在渲染进程中定期检查内存
setInterval(() => {
  if (performance.memory) {
    const used = performance.memory.usedJSHeapSize;
    const limit = performance.memory.jsHeapSizeLimit;
    const percentage = (used / limit) * 100;

    if (percentage > 80) {
      console.warn('⚠️ 内存使用率过高:', percentage.toFixed(2) + '%');
      // 通知用户清理缓存
      notifyUser('内存使用率较高，建议重启应用');
    }
  }
}, 30000); // 每 30 秒检查一次
```

---

## 🔍 调试技巧

### 1. 启用详细日志
```bash
# Windows
set ELECTRON_ENABLE_LOGGING=1
zero-im.exe

# macOS
ELECTRON_ENABLE_LOGGING=1 /Applications/zero-im.app/Contents/MacOS/zero-im
```

### 2. Chrome DevTools 内存分析
1. 打开开发者工具
2. 进入 Memory 标签
3. 拍摄堆快照 (Heap Snapshot)
4. 对比不同时间点的快照，找出内存泄漏

### 3. 查看崩溃日志
崩溃信息会记录在应用日志中，路径：
- Windows: `%USERPROFILE%\AppData\Roaming\zero-im\logs\`
- macOS: `~/Library/Logs/zero-im/`

---

## ✅ 已实施的优化

目前代码中已经实现：

1. ✅ 详细的崩溃日志记录（包含内存信息）
2. ✅ 针对不同崩溃类型的用户友好提示
3. ✅ 崩溃后的恢复选项（重新加载/关闭）
4. ✅ 多级崩溃监控（主进程、渲染进程、子进程）

---

## 📞 用户报告崩溃时需要收集的信息

1. 崩溃时正在进行的操作
2. 崩溃前加载的消息数量
3. 系统内存大小
4. Windows 版本
5. 显卡型号和驱动版本
6. 应用日志文件
7. 是否在使用远程桌面

---

## 🎯 优先级建议

### 高优先级（立即实施）
- [x] 增加详细崩溃日志
- [ ] 增加 Node.js 内存限制到 4GB
- [ ] 添加内存监控告警

### 中优先级（1-2周内）
- [ ] 实现消息列表虚拟滚动
- [ ] 实现图片懒加载
- [ ] 限制消息历史加载数量

### 低优先级（1个月内）
- [ ] 优化图片缓存策略
- [ ] 使用 Worker 线程处理大文件
- [ ] 实现消息分页加载

---

**更新时间**: 2025-11-21
**文档维护**: 开发团队

