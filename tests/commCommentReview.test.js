const test = require('node:test')
const assert = require('node:assert/strict')

const {
  COMMENT_TARGET_TYPE_LABELS,
  USER_STATUS_LABELS,
  REGISTER_SOURCE_LABELS,
  GENDER_LABELS,
  IDENTITY_TYPE_LABELS,
  ACTIVITY_PUBLISH_STATE_LABELS,
  ACTIVITY_PHASE_LABELS,
  commentTargetId,
  commentTargetText,
  commentAuthorText,
  userStatusLabel,
  userStatusTag,
  registerSourceLabel,
  genderLabel,
  identityTypeLabel,
  activityPublishState,
  activityPublishStateLabel,
  activityPublishStateTag,
  activityPhaseLabel,
  activityPhaseTag,
  activityDisplayRevision
} = require('../src/utils/comm/commentReview')

test('评论所属对象标识：活动与帖子分别取 bizId，兼容仅回填 postId 的历史行', () => {
  assert.equal(commentTargetId({ bizType: 'POST', bizId: 'P1', postId: 'P1' }), 'P1')
  assert.equal(commentTargetId({ bizType: 'ACTIVITY', bizId: 'A1', postId: null }), 'A1')
  assert.equal(commentTargetId({ bizType: 'POST', bizId: '', postId: 'P2' }), 'P2')
  assert.equal(commentTargetId({ bizType: 'ACTIVITY', bizId: null, postId: null }), '')
  assert.equal(commentTargetId(null), '')
})

test('评论所属对象文案：帖子/活动前缀 + 标识，缺失标识显示 -', () => {
  assert.deepEqual(COMMENT_TARGET_TYPE_LABELS, { POST: '帖子', ACTIVITY: '活动' })
  assert.equal(commentTargetText({ bizType: 'POST', bizId: 'P1' }), '帖子 · P1')
  assert.equal(commentTargetText({ bizType: 'ACTIVITY', bizId: 'A1' }), '活动 · A1')
  // bizType 缺失按帖子口径回退
  assert.equal(commentTargetText({ bizId: 'P1' }), '帖子 · P1')
  assert.equal(commentTargetText({ bizType: 'ACTIVITY', bizId: '' }), '-')
  assert.equal(commentTargetText(null), '-')
})

test('评论人文案：昵称（userId），昵称缺失仅展示 userId', () => {
  assert.equal(commentAuthorText({ userId: 'u1', authorName: '车友小王' }), '车友小王（u1）')
  assert.equal(commentAuthorText({ userId: 'u1', authorName: null }), 'u1')
  assert.equal(commentAuthorText({ userId: 'u1', authorName: '' }), 'u1')
  assert.equal(commentAuthorText({ userId: 'u1' }), 'u1')
  assert.equal(commentAuthorText({ userId: '' }), '-')
  assert.equal(commentAuthorText(null), '-')
})

test('账号状态标签：覆盖 CIAM userStatus 0~5 与未知值', () => {
  assert.deepEqual(USER_STATUS_LABELS, {
    0: '待验证',
    1: '正常',
    2: '已锁定',
    3: '已禁用',
    4: '注销处理中',
    5: '已注销'
  })
  assert.equal(userStatusLabel(1), '正常')
  assert.equal(userStatusLabel(5), '已注销')
  assert.equal(userStatusLabel(99), '未知')
  assert.equal(userStatusLabel(undefined), '未知')
  assert.equal(userStatusTag(1), 'success')
  assert.equal(userStatusTag(3), 'danger')
  assert.equal(userStatusTag(99), 'info')
})

test('注册来源标签：小写与后台大写变体均命中，未知值回退原文', () => {
  assert.equal(registerSourceLabel('mobile'), '手机号注册')
  assert.equal(registerSourceLabel('ADMIN_EMAIL'), '后台邮箱创建')
  assert.equal(registerSourceLabel('unknown_source'), 'unknown_source')
  assert.equal(registerSourceLabel(''), '-')
  assert.equal(registerSourceLabel(null), '-')
  assert.equal(REGISTER_SOURCE_LABELS.app_ios, 'iOS App注册')
})

test('性别与登录标识类型标签', () => {
  assert.deepEqual(GENDER_LABELS, { 0: '未知', 1: '男', 2: '女' })
  assert.equal(genderLabel(1), '男')
  assert.equal(genderLabel(2), '女')
  assert.equal(genderLabel(undefined), '未知')
  assert.equal(identityTypeLabel('mobile'), '手机号')
  assert.equal(identityTypeLabel('local_mobile'), '本机手机号')
  assert.equal(identityTypeLabel('unionpay'), 'unionpay')
  assert.equal(identityTypeLabel(''), '-')
  assert.equal(IDENTITY_TYPE_LABELS.email, '邮箱')
})

test('活动发布状态：优先 publishState，缺省按发布修订推导', () => {
  assert.deepEqual(ACTIVITY_PUBLISH_STATE_LABELS, {
    UNPUBLISHED: '未发布',
    PUBLISHED: '已发布',
    OFFLINE: '已下线'
  })
  assert.equal(activityPublishState({ publishState: 'OFFLINE' }), 'OFFLINE')
  assert.equal(activityPublishState({}), 'UNPUBLISHED')
  assert.equal(activityPublishState({ published: { revisionId: 'r1' } }), 'PUBLISHED')
  assert.equal(activityPublishState({ published: { revisionId: 'r1' }, status: 'OFFLINE' }), 'OFFLINE')
  assert.equal(activityPublishState(null), 'UNPUBLISHED')
  assert.equal(activityPublishStateLabel({ publishState: 'PUBLISHED' }), '已发布')
  assert.equal(activityPublishStateTag({ publishState: 'PUBLISHED' }), 'success')
  assert.equal(activityPublishStateTag({ publishState: 'OFFLINE' }), 'danger')
  assert.equal(activityPublishStateTag({}), 'info')
})

test('活动展示状态标签：未开始/进行中/已结束', () => {
  assert.deepEqual(ACTIVITY_PHASE_LABELS, { UPCOMING: '未开始', ONGOING: '进行中', ENDED: '已结束' })
  assert.equal(activityPhaseLabel('ONGOING'), '进行中')
  assert.equal(activityPhaseLabel('UNKNOWN'), '-')
  assert.equal(activityPhaseTag('UPCOMING'), 'warning')
  assert.equal(activityPhaseTag('ONGOING'), 'success')
  assert.equal(activityPhaseTag('ENDED'), 'info')
  assert.equal(activityPhaseTag('UNKNOWN'), 'info')
})

test('活动展示修订：已发布优先，未发布回退草稿', () => {
  const draft = { revisionId: 'draft' }
  const published = { revisionId: 'published' }
  assert.equal(activityDisplayRevision({ draft, published }).revisionId, 'published')
  assert.equal(activityDisplayRevision({ draft, published: null }).revisionId, 'draft')
  assert.equal(activityDisplayRevision({}), null)
  assert.equal(activityDisplayRevision(null), null)
})
