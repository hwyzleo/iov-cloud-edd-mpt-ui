const test = require('node:test')
const assert = require('node:assert/strict')

const { isRuoYiOfficialSiteMenu } = require('../src/utils/menuFilter')

test('识别「若依官网」外链菜单（中文/英文标题）', () => {
  assert.equal(isRuoYiOfficialSiteMenu({ path: '/x', meta: { title: '若依官网' } }), true)
  assert.equal(isRuoYiOfficialSiteMenu({ path: '/x', meta: { title: 'RuoYi Official Website' } }), true)
})

test('识别 ruoyi.vip 外链地址菜单', () => {
  assert.equal(isRuoYiOfficialSiteMenu({ path: 'http://ruoyi.vip', meta: { title: '其他' } }), true)
  assert.equal(isRuoYiOfficialSiteMenu({ path: 'https://www.ruoyi.vip/doc' }), true)
})

test('普通业务菜单不被过滤', () => {
  assert.equal(isRuoYiOfficialSiteMenu({ path: '/system/user', meta: { title: '用户管理' } }), false)
  assert.equal(isRuoYiOfficialSiteMenu({ path: 'https://example.com', meta: { title: '外部链接' } }), false)
  assert.equal(isRuoYiOfficialSiteMenu(null), false)
})
