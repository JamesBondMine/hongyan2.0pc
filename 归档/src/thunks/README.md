# Thunks

Thunk 函数用来从数据库以及 API 获取数据并通过副作用更新 Store 中的状态。

- 依赖 `@reduxjs/toolkit` 提供的创建异步 Thunk 函数的方法
- 依赖 `~/entities` 提供的数据类型
- API Thunk 依赖 `~/services` 提供的 API 接口
- DB Thunk 依赖 `~/utils` 提供的数据库对象储存仓库
