# AGENTS.md

## Playwright 正确测试方式（已验证）

1. 先确保 `3000` 端口没有僵死监听进程；若有非本项目进程占用或服务无响应，先释放端口再测。  
2. 启动 Web 服务后先探活，再跑 E2E：  
   - 启动：`npm run dev -- --port 3000`  
   - 探活：`http://127.0.0.1:3000/` 必须返回 `200`（不是 `400`/超时）。  
3. 运行命令：`npx playwright test tests/e2e/routes.spec.ts --project=chromium`。  
4. `share` 相关用例是有状态的，执行前先重置：访问 `/share/circle/demo-token?reset=1`。  
5. 选择器避免歧义：`share` 链接使用精确匹配（`exact: true`），避免和 `revoke share` 冲突。  
6. 手动拉起服务时，测试结束后关闭对应 dev 进程，避免后续回归互相污染。  
