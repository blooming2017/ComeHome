// 纯逻辑：不依赖 DOM 或网络，便于在 Node 中直接测试。
(function (root) {
  'use strict';

  const WMO = {
    0: ['晴', 'sun'],
    1: ['大部晴朗', 'partly'],
    2: ['局部多云', 'partly'],
    3: ['阴', 'cloud'],
    45: ['有雾', 'fog'],
    48: ['雾凇', 'fog'],
    51: ['小毛毛雨', 'rain'],
    53: ['毛毛雨', 'rain'],
    55: ['强毛毛雨', 'rain'],
    56: ['冻毛毛雨', 'rain'],
    57: ['强冻毛毛雨', 'rain'],
    61: ['小雨', 'rain'],
    63: ['中雨', 'rain'],
    65: ['大雨', 'rain'],
    66: ['冻雨', 'rain'],
    67: ['强冻雨', 'rain'],
    71: ['小雪', 'snow'],
    73: ['中雪', 'snow'],
    75: ['大雪', 'snow'],
    77: ['米雪', 'snow'],
    80: ['阵雨', 'rain'],
    81: ['中阵雨', 'rain'],
    82: ['强阵雨', 'rain'],
    85: ['阵雪', 'snow'],
    86: ['强阵雪', 'snow'],
    95: ['雷阵雨', 'thunder'],
    96: ['雷阵雨伴冰雹', 'thunder'],
    99: ['强雷暴伴冰雹', 'thunder']
  };

  const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

  function dateKey(date) {
    const d = date instanceof Date ? date : new Date();
    return [
      d.getFullYear(),
      String(d.getMonth() + 1).padStart(2, '0'),
      String(d.getDate()).padStart(2, '0')
    ].join('-');
  }

  function shiftDay(key, offset) {
    const [year, month, day] = key.split('-').map(Number);
    const d = new Date(year, month - 1, day);
    d.setDate(d.getDate() + offset);
    return dateKey(d);
  }

  function isValidDay(key) {
    if (!DATE_RE.test(key)) return false;
    return shiftDay(key, 0) === key;
  }

  // 只保留合法的、不重复的日期，按时间升序排列。
  function validateRecords(value) {
    if (!Array.isArray(value)) return null;
    const unique = [...new Set(value.filter(item => typeof item === 'string' && isValidDay(item)))];
    return unique.sort();
  }

  // 连续打卡天数。今天没打卡时，以昨天为终点（仍能显示已有连续天数）；
  // 昨天也没打卡则返回 0。
  function computeStreak(records, today) {
    const set = new Set(records || []);
    if (!isValidDay(today)) return 0;
    let cursor = today;
    if (!set.has(cursor)) {
      cursor = shiftDay(cursor, -1);
      if (!set.has(cursor)) return 0;
    }
    let count = 0;
    while (set.has(cursor)) {
      count++;
      cursor = shiftDay(cursor, -1);
    }
    return count;
  }

  function describeWeather(code) {
    return WMO[Number(code)] || ['未知天气', 'cloud'];
  }

  function weekdayLabel(key) {
    const [year, month, day] = key.split('-').map(Number);
    return ['周日', '周一', '周二', '周三', '周四', '周五', '周六'][
      new Date(year, month - 1, day).getDay()
    ];
  }

  // 无法联网时的示例数据，结构与 Open-Meteo 响应一致。
  function demoWeather(referenceDate) {
    const base = referenceDate instanceof Date ? referenceDate : new Date();
    const codes = [1, 0, 2, 3, 61, 2, 0];
    const time = [];
    const weatherCode = [];
    const max = [];
    const min = [];
    for (let i = 0; i < 7; i++) {
      const d = new Date(base);
      d.setDate(d.getDate() + i);
      time.push(dateKey(d));
      weatherCode.push(codes[i]);
      max.push(26 - (i % 3));
      min.push(17 - (i % 3));
    }
    return {
      current: {
        temperature_2m: 24,
        relative_humidity_2m: 58,
        apparent_temperature: 25,
        weather_code: 1,
        wind_speed_10m: 12
      },
      daily: {
        time,
        weather_code: weatherCode,
        temperature_2m_max: max,
        temperature_2m_min: min
      }
    };
  }

  function validateForecast(data) {
    if (!data || !data.current || !data.daily) return false;
    const d = data.daily;
    return Array.isArray(d.time) && d.time.length > 0 &&
      Array.isArray(d.weather_code) && d.weather_code.length === d.time.length &&
      Array.isArray(d.temperature_2m_max) && d.temperature_2m_max.length === d.time.length &&
      Array.isArray(d.temperature_2m_min) && d.temperature_2m_min.length === d.time.length &&
      Number.isFinite(data.current.temperature_2m) &&
      Number.isFinite(data.current.weather_code);
  }

  root.weatherLogic = {
    WMO,
    dateKey,
    shiftDay,
    isValidDay,
    validateRecords,
    computeStreak,
    describeWeather,
    weekdayLabel,
    demoWeather,
    validateForecast
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
