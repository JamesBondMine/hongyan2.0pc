# Store

与业务无关的状态储存，以 slice 组织。通过 thunk 函数的副作用更新 store 中的状态。

- 依赖 `@reduxjs/toolkit` 提供的创建 slice 的方法
- 依赖 `~/utils` 提供的 EntityID 比较器
