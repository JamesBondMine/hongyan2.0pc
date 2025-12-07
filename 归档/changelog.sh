#!/bin/bash
WEBHOOK_URL="https://open.feishu.cn/open-apis/bot/v2/hook/04178e57-a3f1-4c83-b6bc-e2fec6e874bc"


# 生成Git提交日志的Markdown格式文本
git log --pretty=format:"- %s [%h] - %an, %ar%n" --abbrev-commit --no-merges > changelog.md


# 从 changelog.md 文件中读取内容，并过滤掉空行
changelog_content=$(grep -v '^[[:space:]]*$' changelog.md)

# 构建卡片消息的JSON内容
json_message='{
  "msg_type": "interactive",
  "card": {
    "elements": [
'

# 遍历 changelog_content 中的每一行并构建 JSON 对象数组
while IFS= read -r line; do
  if [ -n "$line" ]; then  # 检查 content 是否为空
    escaped_line=":玫瑰: ${line//\"/\\\"}"  # 转义双引号
    json_message+=$(cat <<EOF
      {
        "tag": "div",
        "text": {
          "content": "$escaped_line",
          "tag": "lark_md"
        }
      },
EOF
    )
  fi
done <<< "$changelog_content"

# 继续构建 JSON 消息
json_message+='
      {
        "tag": "action",
        "actions": [
         
        ]
      }
    ],
    "header": {
      "title": {
        "content": "更新日志",
        "tag": "plain_text"
      }
    }
  }
}'

# 发送消息到飞书群组
curl -X POST -H "Content-Type: application/json" -d "$json_message" "$WEBHOOK_URL"
