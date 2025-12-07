OS := $(shell uname)
electron-builder := "node_modules/.bin/electron-builder"
CONFIG_FILE := src/services/java/navigation-service/networkBaseConfig.ts
BACKUP_FILE := $(CONFIG_FILE).backup

# 函数：备份配置文件
define backup_config
	@echo "备份配置文件..."
	cp $(CONFIG_FILE) $(BACKUP_FILE)
endef

# 函数：恢复配置文件
define restore_config
	echo "恢复配置文件..."; \
	mv $(BACKUP_FILE) $(CONFIG_FILE)
endef

# 函数：设置环境类型
define set_env_type
	@echo "设置环境类型为: $(1)"
	sed -i.tmp 's/export const DEFAULT_NETWORK_TYPE: EnvType = EnvType\.[A-Z_]*[A-Z_]/export const DEFAULT_NETWORK_TYPE: EnvType = EnvType.$(1)/' $(CONFIG_FILE)
	rm -f $(CONFIG_FILE).tmp
endef

all: clean rebuild build copy-info package
build_mac: clean rebuild build copy-info build-mac
build_win: clean rebuild build copy-info build-win
build_mac_win: clean rebuild build copy-info build-mac_win

clean:
	@echo "Cleaning up..."
	rm -rf ./dist/*
	rm -rf ./src-electron/dist/*

rebuild:
	@echo "Re-building code..."
	npm run install:app

build:
	@echo "Compiling code..."
	npm run build

copy-info:
	@echo "Generating software info..."
	node ./src-electron/scripts/build.cjs

	@echo "Copying necessary files..."
	cp -r ./src-electron/src/* ./dist/
	cp -r ./src-electron/icons/* ./dist/

package:
	@echo "Packaging app..."

# MacOS ARM64 架构打包用
# ifeq ($(OS), Darwin)
# 	@echo "Current OS is MacOS, packaging MacOS and Windows apps..."
# 	$(electron-builder) --mac  --x64 --arm64 --config=./src-electron/builder.config.json
# endif

# 正常打包
ifeq ($(OS), Darwin)
	@echo "Current OS is MacOS, packaging MacOS and Windows apps..."
	$(electron-builder) --mac --win --x64 --arm64 --config=./src-electron/builder.config.json
else
	@echo "Current OS is not MacOS, packaging Windows app only..."
	$(electron-builder) --win --x64 --arm64 --config=./src-electron/builder.config.json
endif


build-mac:
	@echo "building mac 64 code..."

ifeq ($(OS), Darwin)
	@echo "Current OS is MacOS, packaging MacOS apps..."
	$(electron-builder) --mac --arm64 --config=./src-electron/builder.config.json
else
	@echo "Current OS is not MacOS, packaging Windows app only..."
	$(electron-builder) --win --x64 --config=./src-electron/builder.config.json
endif

build-win:
	@echo "building windows 64 code..."

ifeq ($(OS), Darwin)
	@echo "Current OS is MacOS, packaging Windows apps..."
	$(electron-builder) --win --x64 --config=./src-electron/builder.config.json
else
	@echo "Current OS is not MacOS, packaging Windows app only..."
	$(electron-builder) --win --x64 --config=./src-electron/builder.config.json
endif

build-mac_win:
	@echo "building mac 64 and windows 64 code..."
ifeq ($(OS), Darwin)
	@echo "Current OS is MacOS, packaging MacOS and Windows apps..."
	$(electron-builder) --mac --win --x64 --config=./src-electron/builder.config.json
else
	@echo "Current OS is not MacOS, packaging Windows app only..."
	$(electron-builder) --win --x64 --config=./src-electron/builder.config.json
endif

# ==================== 环境构建目标 ====================

# 测试环境构建
build_test: clean rebuild
	$(call backup_config)
	$(call set_env_type,TEST)
	@if $(MAKE) build copy-info package; then \
		$(call restore_config); \
	else \
		$(call restore_config); \
		exit 1; \
	fi

build_test_mac: clean rebuild
	$(call backup_config)
	$(call set_env_type,TEST)
	@if $(MAKE) build copy-info build-mac; then \
		$(call restore_config); \
	else \
		$(call restore_config); \
		exit 1; \
	fi

build_test_win: clean rebuild
	$(call backup_config)
	$(call set_env_type,TEST)
	@if $(MAKE) build copy-info build-win; then \
		$(call restore_config); \
	else \
		$(call restore_config); \
		exit 1; \
	fi

build_test_all: clean rebuild
	$(call backup_config)
	$(call set_env_type,TEST)
	@if $(MAKE) build copy-info package; then \
		$(call restore_config); \
	else \
		$(call restore_config); \
		exit 1; \
	fi

# 公共环境构建
build_public: clean rebuild
	$(call backup_config)
	$(call set_env_type,PUBLIC)
	@if $(MAKE) build copy-info package; then \
		$(call restore_config); \
	else \
		$(call restore_config); \
		exit 1; \
	fi

build_public_mac: clean rebuild
	$(call backup_config)
	$(call set_env_type,PUBLIC)
	@if $(MAKE) build copy-info build-mac; then \
		$(call restore_config); \
	else \
		$(call restore_config); \
		exit 1; \
	fi

build_public_win: clean rebuild
	$(call backup_config)
	$(call set_env_type,PUBLIC)
	@if $(MAKE) build copy-info build-win; then \
		$(call restore_config); \
	else \
		$(call restore_config); \
		exit 1; \
	fi

build_public_all: clean rebuild
	$(call backup_config)
	$(call set_env_type,PUBLIC)
	@if $(MAKE) build copy-info package; then \
		$(call restore_config); \
	else \
		$(call restore_config); \
		exit 1; \
	fi

# 独立环境构建
build_independent: clean rebuild
	$(call backup_config)
	$(call set_env_type,INDEPENDENT)
	@if $(MAKE) build copy-info package; then \
		$(call restore_config); \
	else \
		$(call restore_config); \
		exit 1; \
	fi

build_independent_mac: clean rebuild
	$(call backup_config)
	$(call set_env_type,INDEPENDENT)
	@if $(MAKE) build copy-info build-mac; then \
		$(call restore_config); \
	else \
		$(call restore_config); \
		exit 1; \
	fi

build_independent_win: clean rebuild
	$(call backup_config)
	$(call set_env_type,INDEPENDENT)
	@if $(MAKE) build copy-info build-win; then \
		$(call restore_config); \
	else \
		$(call restore_config); \
		exit 1; \
	fi

build_independent_all: clean rebuild
	$(call backup_config)
	$(call set_env_type,INDEPENDENT)
	@if $(MAKE) build copy-info package; then \
		$(call restore_config); \
	else \
		$(call restore_config); \
		exit 1; \
	fi

# 检查配置命令
check_config:
	@echo "当前配置文件内容："
	@echo "=================="
	@grep "DEFAULT_NETWORK_TYPE" $(CONFIG_FILE)
	@echo "=================="

# 测试环境配置修改
test_config_test:
	$(call backup_config)
	$(call set_env_type,TEST)
	@echo "修改后的配置："
	@grep "DEFAULT_NETWORK_TYPE" $(CONFIG_FILE)
	$(call restore_config)
	@echo "已恢复原始配置"

test_config_public:
	$(call backup_config)
	$(call set_env_type,PUBLIC)
	@echo "修改后的配置："
	@grep "DEFAULT_NETWORK_TYPE" $(CONFIG_FILE)
	$(call restore_config)
	@echo "已恢复原始配置"

test_config_independent:
	$(call backup_config)
	$(call set_env_type,INDEPENDENT)
	@echo "修改后的配置："
	@grep "DEFAULT_NETWORK_TYPE" $(CONFIG_FILE)
	$(call restore_config)
	@echo "已恢复原始配置"

# 显示帮助信息
help:
	@echo "可用的构建目标："
	@echo ""
	@echo "原有目标："
	@echo "  all                - 构建所有平台 (默认环境)"
	@echo "  build_mac         - 构建 Mac 版本 (默认环境)"
	@echo "  build_win         - 构建 Windows 版本 (默认环境)"
	@echo "  build_mac_win     - 构建 Mac 和 Windows 版本 (默认环境)"
	@echo ""
	@echo "测试环境构建："
	@echo "  build_test        - 测试环境构建所有平台"
	@echo "  build_test_mac    - 测试环境构建 Mac 版本"
	@echo "  build_test_win    - 测试环境构建 Windows 版本"
	@echo "  build_test_all    - 测试环境构建 Mac 和 Windows 版本"
	@echo ""
	@echo "公共环境构建："
	@echo "  build_public      - 公共环境构建所有平台"
	@echo "  build_public_mac  - 公共环境构建 Mac 版本"
	@echo "  build_public_win  - 公共环境构建 Windows 版本"
	@echo "  build_public_all  - 公共环境构建 Mac 和 Windows 版本"
	@echo ""
	@echo "独立环境构建："
	@echo "  build_independent     - 独立环境构建所有平台"
	@echo "  build_independent_mac - 独立环境构建 Mac 版本"
	@echo "  build_independent_win - 独立环境构建 Windows 版本"
	@echo "  build_independent_all - 独立环境构建 Mac 和 Windows 版本"
	@echo ""
	@echo "检查和测试命令："
	@echo "  check_config           - 检查当前配置文件"
	@echo "  test_config_test       - 测试修改为 TEST 环境"
	@echo "  test_config_public     - 测试修改为 PUBLIC 环境"
	@echo "  test_config_independent - 测试修改为 INDEPENDENT 环境"
	@echo ""
	@echo "其他："
	@echo "  help              - 显示此帮助信息"

.PHONY: all build_mac build_win build_mac_win clean rebuild build copy-info package build-mac build-win build-mac_win \
        build_test build_test_mac build_test_win build_test_all \
        build_public build_public_mac build_public_win build_public_all \
        build_independent build_independent_mac build_independent_win build_independent_all \
        check_config test_config_test test_config_public test_config_independent \
        help
