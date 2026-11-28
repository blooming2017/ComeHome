(function () {
  'use strict';

  const logic = globalThis.weatherLogic;
  const STORAGE_KEY = 'weather-checkin-v1';
  const CITY_KEY = 'weather-checkin-city-v1';
  const DEFAULT_CITY = { name: '北京', latitude: 39.9042, longitude: 116.4074 };
  const QUICK_CITIES = [
    { name: '北京', latitude: 39.9042, longitude: 116.4074 },
    { name: '上海', latitude: 31.2304, longitude: 121.4737 },
    { name: '广州', latitude: 23.1291, longitude: 113.2644 },
    { name: '深圳', latitude: 22.5431, longitude: 114.0579 },
    { name: '成都', latitude: 30.5728, longitude: 104.0668 },
    { name: '杭州', latitude: 30.2741, longitude: 120.1551 }
  ];

  const ui = Object.fromEntries(
    [...document.querySelectorAll('[id]')].map(element => [element.id, element])
  );

  function setStatus(element, text, kind) {
    element.textContent = text;
    element.className = 'status' + (kind ? ' ' + kind : '');
  }

  function icon(kind) {
    const sun = '<circle cx="21" cy="21" r="9" fill="#ffc43d"/>' +
      '<g stroke="#ffc43d" stroke-width="2.6" stroke-linecap="round">' +
      '<path d="M21 4v5M21 33v5M4 21h5M33 21h5M9 9l3.5 3.5M29.5 29.5L33 33M33 9l-3.5 3.5M12.5 29.5L9 33"/></g>';
    const cloud = '<g fill="#eef4fb"><circle cx="24" cy="37" r="10"/>' +
      '<circle cx="38" cy="32" r="13"/><circle cx="48" cy="39" r="9"/>' +
      '<rect x="15" y="39" width="40" height="11" rx="5.5"/></g>';
    const drops = '<g stroke="#4aa3e8" stroke-width="3" stroke-linecap="round">' +
      '<path d="M22 55l-2 5M34 55l-2 5M46 55l-2 5"/></g>';
    const flakes = '<g fill="#8fc9f5"><circle cx="22" cy="56" r="2.5"/>' +
      '<circle cx="34" cy="58" r="2.5"/><circle cx="46" cy="56" r="2.5"/></g>';
    const bolt = '<path d="M36 47l-10 13h7l-3 9 12-15h-7z" fill="#ffc43d"/>';
    const lines = '<g stroke="#a9bccd" stroke-width="2.6" stroke-linecap="round">' +
      '<path d="M16 55h32M20 60h26"/></g>';
    const parts = {
      sun: sun,
      partly: sun + cloud,
      cloud: cloud,
      fog: cloud + lines,
      rain: cloud + drops,
      snow: cloud + flakes,
      thunder: cloud + bolt
    };
    return '<svg viewBox="0 0 64 64" width="100%" height="100%" aria-hidden="true">' +
      (parts[kind] || cloud) + '</svg>';
  }

  function readState() {
    try {
      const raw = JSON.parse(localStorage.getItem(STORAGE_KEY));
      const records = logic.validateRecords(raw && raw.records);
      if (!records) return { records: [], days: {} };
      const savedDays = raw.days;
      const days = savedDays && typeof savedDays === 'object' && !Array.isArray(savedDays) ? savedDays : {};
      return { records, days };
    } catch {
      return { records: [], days: {} };
    }
  }

  function readCity() {
    try {
      const raw = JSON.parse(localStorage.getItem(CITY_KEY));
      if (raw && typeof raw.name === 'string' &&
          Number.isFinite(raw.latitude) && Number.isFinite(raw.longitude)) {
        return raw;
      }
    } catch { /* 使用默认城市 */ }
    return DEFAULT_CITY;
  }

  function save(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* 隐私模式下忽略 */ }
  }

  let state = readState();
  let city = readCity();
  let weather = null;
  let renderedDay = logic.dateKey();
  let current = { temp: null, label: '' };

  function renderWeather() {
    if (!weather) return;
    const c = weather.current;
    const d = weather.daily;
    const [label, kind] = logic.describeWeather(c.weather_code);
    current = { temp: Math.round(c.temperature_2m), label };

    ui.cityName.textContent = city.name;
    ui.dateLabel.textContent = [logic.weekdayLabel(d.time[0]), d.time[0]].join(' · ');
    ui.nowIcon.innerHTML = icon(kind);
    ui.temp.textContent = current.temp;
    ui.condition.textContent = label;
    ui.range.textContent = Math.round(d.temperature_2m_min[0]) + '° ~ ' +
      Math.round(d.temperature_2m_max[0]) + '°';
    ui.feels.textContent = Math.round(c.apparent_temperature) + '°';
    ui.humidity.textContent = Math.round(c.relative_humidity_2m) + '%';
    ui.wind.textContent = Math.round(c.wind_speed_10m) + ' km/h';
  }

  function renderForecast() {
    if (!weather) return;
    const d = weather.daily;
    const highs = d.temperature_2m_max;
    const lows = d.temperature_2m_min;
    const min = Math.min(...lows);
    const max = Math.max(...highs);
    const span = Math.max(1, max - min);
    const todayKey = logic.dateKey();
    const fragment = document.createDocumentFragment();

    d.time.forEach((day, index) => {
      const [label, kind] = logic.describeWeather(d.weather_code[index]);
      const row = document.createElement('div');
      row.className = 'forecast-row';

      const name = document.createElement('span');
      name.className = 'forecast-day';
      name.textContent = day === todayKey ? '今天' :
        day === logic.shiftDay(todayKey, 1) ? '明天' : logic.weekdayLabel(day);

      const iconCell = document.createElement('span');
      iconCell.className = 'forecast-icon';
      iconCell.innerHTML = icon(kind);

      const desc = document.createElement('span');
      desc.className = 'forecast-desc';
      desc.textContent = label;

      const range = document.createElement('span');
      range.className = 'forecast-range';
      const lo = document.createElement('span');
      lo.className = 'lo';
      lo.textContent = Math.round(lows[index]) + '°';
      const bar = document.createElement('span');
      bar.className = 'bar';
      const marker = document.createElement('i');
      marker.style.left = ((highs[index] - min) / span * 100) + '%';
      bar.append(marker);
      const hi = document.createElement('span');
      hi.className = 'hi';
      hi.textContent = Math.round(highs[index]) + '°';
      range.append(lo, bar, hi);

      row.append(name, iconCell, desc, range);
      fragment.append(row);
    });
    ui.forecastList.replaceChildren(fragment);
  }

  function renderCheckin() {
    const today = logic.dateKey();
    const done = state.records.includes(today);
    const streak = logic.computeStreak(state.records, today);

    ui.streak.textContent = streak;
    ui.total.textContent = state.records.length;
    ui.checkinBtn.textContent = done ? '今天已打卡' : '今天打卡';
    ui.checkinBtn.disabled = done;
    ui.checkinBtn.classList.toggle('done', done);

    const fragment = document.createDocumentFragment();
    for (let offset = -6; offset <= 0; offset++) {
      const day = logic.shiftDay(today, offset);
      const checked = state.records.includes(day);
      const cell = document.createElement('div');
      cell.className = 'day' + (checked ? ' checked' : '');
      const b = document.createElement('b');
      b.textContent = Number(day.slice(-2));
      const small = document.createElement('small');
      const snapshot = state.days[day];
      small.textContent = checked && snapshot && Number.isFinite(snapshot.temp)
        ? snapshot.temp + '°' : (checked ? '已打卡' : '未打卡');
      cell.title = day + (checked ? ' 已打卡' : ' 未打卡');
      cell.append(b, small);
      fragment.append(cell);
    }
    ui.history.replaceChildren(fragment);
  }

  async function loadWeather() {
    setStatus(ui.weatherStatus, '正在获取天气…');
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 10000);
    try {
      const params = new URLSearchParams({
        latitude: city.latitude,
        longitude: city.longitude,
        current: 'temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m',
        daily: 'weather_code,temperature_2m_max,temperature_2m_min',
        timezone: 'auto',
        forecast_days: '7'
      });
      const response = await fetch('https://api.open-meteo.com/v1/forecast?' + params, {
        signal: controller.signal
      });
      if (!response.ok) throw new Error('HTTP ' + response.status);
      const data = await response.json();
      if (!logic.validateForecast(data)) throw new Error('数据格式异常');
      weather = data;
      setStatus(ui.weatherStatus, '天气数据已更新');
    } catch {
      weather = logic.demoWeather();
      setStatus(ui.weatherStatus, '网络不可用，当前显示示例天气', 'warn');
    } finally {
      clearTimeout(timer);
    }
    renderWeather();
    renderForecast();
  }

  function applyCity(next) {
    city = { name: next.name, latitude: Number(next.latitude), longitude: Number(next.longitude) };
    save(CITY_KEY, city);
    ui.cityPanel.hidden = true;
    loadWeather();
  }

  function renderQuickCities() {
    const fragment = document.createDocumentFragment();
    for (const item of QUICK_CITIES) {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = item.name;
      button.addEventListener('click', () => applyCity(item));
      fragment.append(button);
    }
    ui.quickCities.replaceChildren(fragment);
  }

  async function searchCity(name) {
    setStatus(ui.cityHint, '正在搜索…');
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    try {
      const params = new URLSearchParams({ name, count: '5', language: 'zh', format: 'json' });
      const response = await fetch('https://geocoding-api.open-meteo.com/v1/search?' + params, {
        signal: controller.signal
      });
      if (!response.ok) throw new Error('HTTP ' + response.status);
      const data = await response.json();
      const results = data.results || [];
      if (!results.length) {
        setStatus(ui.cityHint, '没有找到这个城市，试试其他名称或从常用城市中选择。', 'warn');
        return;
      }
      const fragment = document.createDocumentFragment();
      for (const item of results) {
        const button = document.createElement('button');
        button.type = 'button';
        button.textContent = item.name + (item.admin1 ? ' · ' + item.admin1 : '');
        button.addEventListener('click', () => applyCity(item));
        fragment.append(button);
      }
      ui.quickCities.replaceChildren(fragment);
      setStatus(ui.cityHint, '选择一个结果：');
    } catch {
      setStatus(ui.cityHint, '搜索失败，可直接使用下方常用城市。', 'warn');
    } finally {
      clearTimeout(timer);
    }
  }

  ui.changeCity.addEventListener('click', () => {
    ui.cityPanel.hidden = !ui.cityPanel.hidden;
    if (!ui.cityPanel.hidden) ui.cityInput.focus();
  });
  ui.closeCity.addEventListener('click', () => { ui.cityPanel.hidden = true; });
  ui.cityForm.addEventListener('submit', event => {
    event.preventDefault();
    const name = ui.cityInput.value.trim();
    if (name) searchCity(name);
  });
  ui.locate.addEventListener('click', () => {
    if (!navigator.geolocation) {
      setStatus(ui.cityHint, '当前设备不支持定位，请选择城市。', 'warn');
      return;
    }
    setStatus(ui.cityHint, '正在定位…');
    navigator.geolocation.getCurrentPosition(
      position => applyCity({
        name: '当前位置',
        latitude: position.coords.latitude,
        longitude: position.coords.longitude
      }),
      () => setStatus(ui.cityHint, '定位失败，请手动选择城市。', 'warn'),
      { timeout: 8000 }
    );
  });

  ui.checkinBtn.addEventListener('click', () => {
    const today = logic.dateKey();
    if (renderedDay !== today) refreshDay();
    if (state.records.includes(today)) return;
    state.records.push(today);
    state.records.sort();
    state.days[today] = { temp: current.temp, label: current.label };
    save(STORAGE_KEY, state);
    renderCheckin();
    setStatus(ui.checkinMsg,
      '打卡成功！已连续 ' + logic.computeStreak(state.records, today) + ' 天。');
  });

  window.addEventListener('storage', event => {
    if (event.key === STORAGE_KEY && event.key !== null) {
      state = readState();
      renderCheckin();
    }
    if (event.key === CITY_KEY && event.key !== null) {
      city = readCity();
      loadWeather();
    }
  });

  function refreshDay() {
    const now = logic.dateKey();
    if (now === renderedDay) return;
    renderedDay = now;
    renderForecast();
    renderCheckin();
    setStatus(ui.checkinMsg, '新的一天开始了，记得打卡。');
  }
  window.addEventListener('focus', refreshDay);
  setInterval(refreshDay, 30000);

  renderQuickCities();
  renderCheckin();
  loadWeather();
})();
