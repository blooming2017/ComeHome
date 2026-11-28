// 运行：node weather/test.js
const assert = require('node:assert/strict');
require('./logic.js');
const logic = globalThis.weatherLogic;

// 日期键使用本地日期。
assert.equal(logic.dateKey(new Date(2026, 0, 5)), '2026-01-05');
assert.equal(logic.shiftDay('2026-03-01', -1), '2026-02-28');
assert.equal(logic.shiftDay('2024-03-01', -1), '2024-02-29');
assert.equal(logic.isValidDay('2026-02-30'), false);
assert.equal(logic.isValidDay('2026-02-28'), true);

// 记录校验：去重、排序、拒绝非法日期与长度不一致的输入。
assert.deepEqual(logic.validateRecords(['2026-01-03', '2026-01-01', '2026-01-03']),
  ['2026-01-01', '2026-01-03']);
assert.deepEqual(logic.validateRecords(['2026-01-01', '2026-01-01']), ['2026-01-01']);
assert.deepEqual(logic.validateRecords(['2026-13-01']), []);
assert.equal(logic.validateRecords(null), null);

// 连续打卡：含今天、缺今天、断签、空记录。
const week = ['2026-01-01', '2026-01-02', '2026-01-03', '2026-01-04'];
assert.equal(logic.computeStreak(week, '2026-01-04'), 4);
assert.equal(logic.computeStreak(week, '2026-01-05'), 4);
assert.equal(logic.computeStreak(week, '2026-01-06'), 0);
assert.equal(logic.computeStreak([], '2026-01-04'), 0);
assert.equal(logic.computeStreak(['2026-01-01'], '2026-01-03'), 0);

// 天气码映射与示例数据结构。
assert.deepEqual(logic.describeWeather(0), ['晴', 'sun']);
assert.deepEqual(logic.describeWeather(95), ['雷阵雨', 'thunder']);
assert.deepEqual(logic.describeWeather(999), ['未知天气', 'cloud']);
const demo = logic.demoWeather(new Date(2026, 0, 5));
assert.equal(logic.validateForecast(demo), true);
assert.equal(demo.daily.time[0], '2026-01-05');
assert.equal(demo.daily.time.length, 7);

console.log('全部通过：天气打卡逻辑测试');
