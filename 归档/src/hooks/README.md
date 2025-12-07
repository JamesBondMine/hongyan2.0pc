# Hooks

这个目录用于储存业务方面的 hooks，类似 MVC 中的控制器。Dispatcher hook 通过 API 或数据库 thunk 函数更新 store 中的状态，而 getter hook 用来 store 中的状态。

- 依赖 `react` 中的 hooks 和 `~/store`，不应有组件。
- 应用中的组件可以调用这些 hooks 来查询状态或实现副作用。
