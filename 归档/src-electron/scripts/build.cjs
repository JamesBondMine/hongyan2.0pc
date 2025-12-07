const { writeFileSync } = require("fs")
const path = require("path")
const {
  name,
  version,
  description,
  productName,
  author,
  devDependencies: { electron },
  dependencies,
} = require("../../package.json")
const { format } = require("date-fns")

const newPkg = {
  name,
  version,
  buildData: format(new Date(), "yyyyMMdd"),
  description,
  productName,
  author,
  main: "index.cjs",
  devDependencies: {
    electron,
  },
  dependencies,
}

writeFileSync(path.resolve(__dirname, "../../dist/package.json"), JSON.stringify(newPkg))
