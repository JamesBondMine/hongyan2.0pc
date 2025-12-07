const isDevMode = process.env["MODE"] === "development"
const isMacOS = process.platform === "darwin"

module.exports = { isDevMode, isMacOS }
