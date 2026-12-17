# BrandSelect

品牌选择下拉组件，当前用于草稿箱 AI 批量生成。
注意：ai-social 首页对话已不使用本组件，品牌选择改由 AI Agent 通过 skill/MCP 自动处理。

## 职责

- 内部读取 `useBrandStore`，首次挂载且无数据时自动拉取品牌列表。
- 用户选择写入 store 的 `selectedBrandId` / `selectedBrand`。
- 始终渲染“选择品牌”下拉：无品牌时仅显示“暂无品牌”占位，不提供“创建品牌”入口。

## 使用

```tsx
import { BrandSelect } from '@/components/common/BrandSelect'
// 组件内直接渲染即可，品牌选择写入全局 store
<BrandSelect />
```

## 品牌上下文注入

发送 AI 提示词前，用 `buildBrandContextText(selectedBrand)` 生成品牌指令文本并拼接到提示词前部。

```ts
import { buildBrandContextText } from '@/utils/brand'
import { useBrandStore } from '@/store/brand'

const brandContext = buildBrandContextText(useBrandStore.getState().selectedBrand)
const finalPrompt = brandContext ? `${brandContext}\n\n${prompt}` : prompt
```

## 新增规则

- 依赖品牌列表的新入口，优先复用 `BrandSelect` + `useBrandStore`，不要各自重复拉取品牌。
- 仅单个页面使用的品牌选择逻辑不要放入本组件，放在页面局部实现。
