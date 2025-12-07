const { Menu } = require("electron")
const { isDevMode, isMacOS } = require("./consts.cjs")

const pkg = require(isDevMode ? "../../package.json" : "./package.json")

const needDevTools = isDevMode || process.env["I_NEED_DEVELOPER_TOOLS"] === "1"

const menus = {
  dev: needDevTools
    ? {
        label: "我是开发者",
        submenu: [{ label: "打开/关闭调试工具", role: "toggleDevTools" }],
      }
    : null,
  edit: isMacOS
    ? {
        label: "编辑",
        role: "editMenu",
        submenu: [
          { label: "撤销", role: "undo" },
          { label: "重做", role: "redo" },
          { type: "separator" },
          { label: "剪切", role: "cut" },
          { label: "复制", role: "copy" },
          { label: "粘贴", role: "paste" },
          { label: "删除", role: "delete" },
          { label: "全选", role: "selectAll" },
          { type: "separator" },
        ],
      }
    : null,
  mac: isMacOS
    ? {
        label: pkg.productName,
        role: "appMenu",
        submenu: [
          { label: `关于${pkg.productName}`, role: "about" },
          { type: "separator" },
          { label: "服务", role: "services" },
          { type: "separator" },
          { label: "隐藏阅译", role: "hide" },
          { label: "隐藏其他窗口", role: "hideOthers" },
          { label: "显示全部窗口", role: "unhide" },
          { type: "separator" },
          { label: `退出${pkg.productName}`, role: "quit" },
        ],
      }
    : null,
}

function getMenus() {
  return Menu.buildFromTemplate([menus.mac, menus.edit, menus.dev].filter((item) => item != null))
}

module.exports = getMenus
