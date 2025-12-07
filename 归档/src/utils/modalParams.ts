interface GlobalModalParamsProps {
  usersSelection?: any
}

let globalModalParams: GlobalModalParamsProps = {}

function changeGlobalModalParams<K extends keyof GlobalModalParamsProps>(key: K, values: GlobalModalParamsProps[K]) {
  globalModalParams = {}
  globalModalParams[key] = values
}

function getGlobalModalParams<K extends keyof GlobalModalParamsProps>(key: K) {
  return globalModalParams[key]
}

export { changeGlobalModalParams, getGlobalModalParams }
