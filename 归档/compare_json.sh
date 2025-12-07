# 三个 JSON 文件的路径
file1="./src/i18n/resources/en.json"
file2="./src/i18n/resources/zh-Hans-F.json"
file3="./src/i18n/resources/zh-Hans.json"
file4="./src/i18n/resources/vi.json"
file5="./src/i18n/resources/ru.json"
file6="./src/i18n/resources/sv.json"
file7="./src/i18n/resources/cs.json"

# 错误码国际化的文件路径
errorCodeFile1="./src/i18n/resources/errorcode/en.json"
errorCodeFile2="./src/i18n/resources/errorcode/zh-Hans-F.json"
errorCodeFile3="./src/i18n/resources/errorcode/zh-Hans.json"
errorCodeFile4="./src/i18n/resources/errorcode/vi.json"
errorCodeFile5="./src/i18n/resources/errorcode/ru.json"
errorCodeFile6="./src/i18n/resources/errorcode/sv.json"
errorCodeFile7="./src/i18n/resources/errorcode/cs.json"

# 检查每个文件的字段在其他文件中是否存在
check_fields() {
  local current_file="$1"
  local other_files=("${@:2}")
  
  for file in "${other_files[@]}"; do
    while IFS= read -r field; do
      if ! jq -e ".\"$field\"" "$file" > /dev/null 2>&1; then
        echo "缺少字段在 $file: $field"
      fi
    done <<< "$(jq -r 'keys_unsorted[]' "$current_file")"
  done
}

# 比较所有文件之间的差异
#check_fields "$file1" "$file2" "$file3" "$file4"
#check_fields "$file2" "$file1" "$file3" "$file4"
#check_fields "$file3" "$file1" "$file2" "$file4"
#check_fields "$file4" "$file1" "$file2" "$file3"
#check_fields "$file5" "$file3"
check_fields "$file3" "$file7"
#check_fields "$file7" "$file3"


# 比较错误码国际化的所有文件之间的差异
#check_fields "$errorCodeFile1" "$errorCodeFile2" "$errorCodeFile3" "$errorCodeFile4"
#check_fields "$errorCodeFile2" "$errorCodeFile1" "$errorCodeFile3" "$errorCodeFile4"
#check_fields "$errorCodeFile3" "$errorCodeFile1" "$errorCodeFile2" "$errorCodeFile4"
check_fields "$errorCodeFile3" "$errorCodeFile7"
#check_fields "$errorCodeFile3" "$errorCodeFile6"
#check_fields "$errorCodeFile3" "$errorCodeFile7"
