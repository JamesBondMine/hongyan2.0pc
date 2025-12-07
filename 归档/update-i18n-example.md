# 国际化文件更新工具使用说明

## 功能介绍

`update-i18n.cjs` 是一个批量更新国际化文件的工具，支持两种类型：

1. **普通国际化**：更新 `src/i18n/resources/*.json` 文件
2. **错误码国际化**：更新 `src/i18n/resources/errorcode/*.json` 文件

## 使用方法

### 1. 更新普通国际化

在 `update-i18n.cjs` 文件底部，修改 `normalI18nData` 对象：

```javascript
const normalI18nData = {
    "置顶消息不存在": "置顶消息不存在\t置頂訊息不存在\tPinned message not found\t...",
    "新的翻译键": "中文简体\t中文繁体\t英文\t印尼语\t...",
}
```

### 2. 更新错误码国际化

在 `update-i18n.cjs` 文件底部，修改 `errorcodeI18nData` 对象：

```javascript
const errorcodeI18nData = {
    "99999": "操作失败，请稍后重试\t操作失敗，請稍後重試\tOperation failed, please try again later\t...",
    "10001": "系统繁忙\t系統繁忙\tSystem busy\t...",
}
```

### 3. 运行脚本

```bash
node update-i18n.cjs
```

## 数据格式说明

### 语言顺序

翻译文本需要按以下顺序提供（使用 `\t` 分隔）：

1. zh-Hans.json - 中文简体
2. zh-Hans-F.json - 中文繁体
3. en.json - 英文
4. yin-Ni.json - 印尼语
5. vi.json - 越南语
6. ru.json - 俄语
7. 阿拉伯语 (ar)
8. 法语 (fr)
9. 吉尔吉斯语 (ky)
10. 乌兹别克语 (uz)
11. fa.json - 波斯语
12. 印地语 (hi)
13. es.json - 西班牙语
14. 土耳其语 (tr)
15. 孟加拉语 (bn)
16. 葡萄牙语_巴西 (pt)
17. 韩语 (ko)
18. hr.json - 克罗地亚语
19. de.json - 德语
20. sv.json - 瑞典语
21. cs.json - 捷克语

### 示例

#### 普通国际化示例

```javascript
const normalI18nData = {
    "发送成功": "发送成功\t發送成功\tSent successfully\tBerhasil dikirim\tGửi thành công\t...",
    "接收失败": "接收失败\t接收失敗\tReceive failed\tGagal menerima\tNhận thất bại\t..."
}
```

#### 错误码国际化示例

```javascript
const errorcodeI18nData = {
    "40001": "获取用户信息失败\t獲取用戶信息失敗\tFailed to obtain user information\tGagal mendapatkan informasi pengguna\t...",
    "40002": "用户ID不能为空\t用戶ID不能為空\tUser ID cannot be empty\tID pengguna tidak boleh kosong\t..."
}
```

## 注意事项

1. ✅ 如果键（key）已存在，会更新其值
2. ✅ 如果键（key）不存在，会自动添加
3. ⚠️ 请确保翻译文本的数量与语言数量一致（21个）
4. ⚠️ 使用 `\t`（Tab）作为分隔符，不要使用空格
5. 💡 可以同时更新普通国际化和错误码国际化
6. 💡 如果不需要更新某个类型，将对应的对象置空即可

## 运行示例

```bash
# 运行更新
node update-i18n.cjs

# 输出示例：
# ============================================================
# 📋 国际化文件更新工具
# ============================================================
# 🚀 开始更新普通国际化文件...
# 
# 📄 处理: zh-Hans.json
#   ➕ 置顶消息不存在: 新增 -> "置顶消息不存在"
# ✅ 已更新: zh-Hans.json
# ...
```

## 快速开始

1. 打开 `update-i18n.cjs` 文件
2. 找到文件底部的 `normalI18nData` 或 `errorcodeI18nData`
3. 添加或修改需要更新的数据
4. 运行 `node update-i18n.cjs`
5. 检查输出，确认更新成功

