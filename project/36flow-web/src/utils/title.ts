/**
 * title.ts - 页面标题工具
 */

export async function getPageTitle(name: string, _lng: string) {
  if (!name) return '36Flow AI'
  if (name.startsWith('36Flow') || name.startsWith('36flow')) {
    return name
  }
  return `36Flow AI - ${name}`
}
