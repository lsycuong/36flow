# brand API

## 模块边界

品牌（Thương hiệu）信息、品牌资产、品牌调性与视觉识别配置。

## 文件清单

- `brand.api.ts`
- `brand.types.ts`

## 接口清单

| 方法                 | 请求                   | 说明             |
| -------------------- | ---------------------- | ---------------- |
| `apiGetBrands`       | `GET v1/brands`        | 品牌列表         |
| `apiGetDefaultBrand` | `GET v1/brands/default`| 默认品牌         |
| `apiGetBrand`        | `GET v1/brands/{id}`   | 品牌详情         |
| `apiCreateBrand`     | `POST v1/brands`       | 创建品牌         |
| `apiUpdateBrand`     | `PUT v1/brands/{id}`   | 更新品牌         |
| `apiDeleteBrand`     | `DELETE v1/brands/{id}`| 删除品牌         |

## 类型清单

| 名称                   | 类型             | 说明                       |
| ---------------------- | ---------------- | -------------------------- |
| `BrandDna`             | `interface`      | 品牌 DNA（愿景/使命/价值观）。 |
| `BrandVisualIdentity`  | `interface`      | 视觉识别（色板/字体/Logo）。   |
| `BrandVo`              | `interface`      | 品牌数据结构。             |
| `BrandCreatePayload`   | `interface`      | 创建品牌请求参数。         |
| `BrandUpdatePayload`   | `interface`      | 更新品牌请求参数。         |

## 常量清单

| 名称 | 类型 | 说明 |
| ---- | ---- | ---- |