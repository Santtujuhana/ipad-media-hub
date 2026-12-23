/* iPad Media Hub — ES2020 compatible with iPadOS 16 Safari */
(function () {
  'use strict';

  var TIMEZONE = 'Europe/Helsinki';
  var WEATHER_LAT = 62.4167;
  var WEATHER_LON = 25.95;
  var WEATHER_CACHE_KEY = 'mediaHubWeatherV1';
  var WEATHER_REFRESH_MS = 15 * 60 * 1000;
  var LAUNCH_FALLBACK_MS = 1500;

  /* ---------------- Clock Module ---------------- */
  var clockHmEl = document.getElementById('clock-hm');
  var clockSecEl = document.getElementById('clock-sec');
  var tzBadgeEl = document.getElementById('tz-badge');
  var dateFiEl = document.getElementById('date-fi');
  var dateEnEl = document.getElementById('date-en');

  var timeFormatter = new Intl.DateTimeFormat('en-GB', {
    timeZone: TIMEZONE,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false
  });

  var tzFormatter = new Intl.DateTimeFormat('en-GB', {
    timeZone: TIMEZONE,
    timeZoneName: 'short'
  });

  var dateFiFormatter = new Intl.DateTimeFormat('fi-FI', {
    timeZone: TIMEZONE,
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  });

  var dateEnFormatter = new Intl.DateTimeFormat('en-US', {
    timeZone: TIMEZONE,
    weekday: 'long',
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  });

  function capitalizeFirst(str) {
    if (!str) {
      return '';
    }
    return str.charAt(0).toUpperCase() + str.slice(1);
  }

  function updateClock() {
    var now = new Date();
    var parts = timeFormatter.formatToParts(now);
    var hour = '00';
    var minute = '00';
    var second = '00';

    for (var i = 0; i < parts.length; i++) {
      if (parts[i].type === 'hour') {
        hour = parts[i].value === '24' ? '00' : parts[i].value;
      } else if (parts[i].type === 'minute') {
        minute = parts[i].value;
      } else if (parts[i].type === 'second') {
        second = parts[i].value;
      }
    }

    clockHmEl.textContent = hour + ':' + minute;
    clockSecEl.textContent = ':' + second;

    var tzParts = tzFormatter.formatToParts(now);
    var tzLabel = 'EET';
    for (var j = 0; j < tzParts.length; j++) {
      if (tzParts[j].type === 'timeZoneName') {
        tzLabel = tzParts[j].value;
        break;
      }
    }
    tzBadgeEl.textContent = tzLabel;

    dateFiEl.textContent = capitalizeFirst(dateFiFormatter.format(now));
    dateEnEl.textContent = dateEnFormatter.format(now);
  }

  updateClock();
  setInterval(updateClock, 500);

  /* ---------------- Weather Module (Open-Meteo, Laukaa) ---------------- */
  var weatherIconEl = document.getElementById('weather-icon');
  var weatherTempEl = document.getElementById('weather-temp');
  var weatherConditionEl = document.getElementById('weather-condition');
  var weatherHiloEl = document.getElementById('weather-hilo');
  var weatherExtraEl = document.getElementById('weather-extra');
  var weatherUpdatedEl = document.getElementById('weather-updated');
  var weatherRefreshBtn = document.getElementById('weather-refresh');

  function getWeatherSvg(kind, isDay) {
    if (kind === 'clear') {
      if (isDay) {
        return (
          '<svg viewBox="0 0 64 64" width="52" height="52">' +
          '<circle cx="32" cy="32" r="13" fill="#fbbf24" />' +
          '<g stroke="#fcd34d" stroke-width="3.2" stroke-linecap="round">' +
          '<line x1="32" y1="7" x2="32" y2="13" />' +
          '<line x1="32" y1="51" x2="32" y2="57" />' +
          '<line x1="7" y1="32" x2="13" y2="32" />' +
          '<line x1="51" y1="32" x2="57" y2="32" />' +
          '<line x1="14.3" y1="14.3" x2="18.6" y2="18.6" />' +
          '<line x1="45.4" y1="45.4" x2="49.7" y2="49.7" />' +
          '<line x1="49.7" y1="14.3" x2="45.4" y2="18.6" />' +
          '<line x1="18.6" y1="45.4" x2="14.3" y2="49.7" />' +
          '</g></svg>'
        );
      }
      return (
        '<svg viewBox="0 0 64 64" width="50" height="50">' +
        '<path d="M40 12a18 18 0 1 0 12 31.4A15 15 0 0 1 40 12z" fill="#cbd5e1" />' +
        '<circle cx="46" cy="18" r="2" fill="#e2e8f0" />' +
        '<circle cx="51" cy="26" r="1.4" fill="#94a3b8" />' +
        '</svg>'
      );
    }

    if (kind === 'partly-cloudy') {
      var sunOrMoon = isDay
        ? '<circle cx="24" cy="22" r="9.5" fill="#fbbf24" />'
        : '<path d="M26 12a10 10 0 1 0 7 17.2A8.5 8.5 0 0 1 26 12z" fill="#cbd5e1" />';
      return (
        '<svg viewBox="0 0 64 64" width="54" height="54">' +
        sunOrMoon +
        '<path d="M22 46h23a9 9 0 0 0 1-17.9A12 12 0 0 0 22.8 25a9.5 9.5 0 0 0-.8 21z" fill="#e2e8f0" />' +
        '</svg>'
      );
    }

    if (kind === 'cloudy') {
      return (
        '<svg viewBox="0 0 64 64" width="54" height="54">' +
        '<path d="M18 40h26a8 8 0 0 0 .8-16A10.5 10.5 0 0 0 24.5 22a8.5 8.5 0 0 0-6.5 18z" fill="#64748b" opacity="0.65" />' +
        '<path d="M17 48h28a9 9 0 0 0 1-17.9A11.5 11.5 0 0 0 24.1 27a9.5 9.5 0 0 0-7.1 21z" fill="#cbd5e1" />' +
        '</svg>'
      );
    }

    if (kind === 'fog') {
      return (
        '<svg viewBox="0 0 64 64" width="54" height="54">' +
        '<path d="M17 34h28a8.5 8.5 0 0 0 .8-17A11 11 0 0 0 24.5 15a9 9 0 0 0-7.5 19z" fill="#cbd5e1" />' +
        '<g stroke="#94a3b8" stroke-width="3.2" stroke-linecap="round">' +
        '<line x1="14" y1="42" x2="48" y2="42" />' +
        '<line x1="19" y1="49" x2="45" y2="49" />' +
        '</g></svg>'
      );
    }

    if (kind === 'rain') {
      return (
        '<svg viewBox="0 0 64 64" width="54" height="54">' +
        '<path d="M17 36h28a8.5 8.5 0 0 0 .9-16.9A11 11 0 0 0 24.4 16a9 9 0 0 0-7.4 20z" fill="#cbd5e1" />' +
        '<g stroke="#38bdf8" stroke-width="3.2" stroke-linecap="round">' +
        '<line x1="22" y1="42" x2="18.5" y2="51" />' +
        '<line x1="33" y1="42" x2="29.5" y2="51" />' +
        '<line x1="44" y1="42" x2="40.5" y2="51" />' +
        '</g></svg>'
      );
    }

    if (kind === 'snow') {
      return (
        '<svg viewBox="0 0 64 64" width="54" height="54">' +
        '<path d="M17 36h28a8.5 8.5 0 0 0 .9-16.9A11 11 0 0 0 24.4 16a9 9 0 0 0-7.4 20z" fill="#e2e8f0" />' +
        '<g fill="#7dd3fc">' +
        '<circle cx="21" cy="46" r="3" />' +
        '<circle cx="32" cy="50" r="3" />' +
        '<circle cx="43" cy="46" r="3" />' +
        '</g></svg>'
      );
    }

    // storm
    return (
      '<svg viewBox="0 0 64 64" width="54" height="54">' +
      '<path d="M17 35h28a8.5 8.5 0 0 0 .9-16.9A11 11 0 0 0 24.4 15a9 9 0 0 0-7.4 20z" fill="#94a3b8" />' +
      '<polygon points="33,36 24,48 31,48 28,57 41,43 33,43" fill="#fbbf24" />' +
      '</svg>'
    );
  }

  function decodeWeatherCode(code) {
    if (code === 0) return { label: 'Clear sky', kind: 'clear' };
    if (code === 1) return { label: 'Mostly clear', kind: 'partly-cloudy' };
    if (code === 2) return { label: 'Partly cloudy', kind: 'partly-cloudy' };
    if (code === 3) return { label: 'Overcast', kind: 'cloudy' };
    if (code === 45 || code === 48) return { label: 'Foggy', kind: 'fog' };
    if (code >= 51 && code <= 57) return { label: 'Drizzle', kind: 'rain' };
    if (code >= 61 && code <= 65) return { label: 'Rain', kind: 'rain' };
    if (code === 66 || code === 67) return { label: 'Freezing rain', kind: 'rain' };
    if (code >= 71 && code <= 77) return { label: 'Snow', kind: 'snow' };
    if (code >= 80 && code <= 82) return { label: 'Rain showers', kind: 'rain' };
    if (code === 85 || code === 86) return { label: 'Snow showers', kind: 'snow' };
    if (code >= 95) return { label: 'Thunderstorm', kind: 'storm' };
    return { label: 'Cloudy', kind: 'cloudy' };
  }

  function formatShortTime(ts) {
    var d = new Date(ts);
    var parts = timeFormatter.formatToParts(d);
    var h = '00';
    var m = '00';
    for (var i = 0; i < parts.length; i++) {
      if (parts[i].type === 'hour') h = parts[i].value === '24' ? '00' : parts[i].value;
      if (parts[i].type === 'minute') m = parts[i].value;
    }
    return h + ':' + m;
  }

  function renderWeather(data, isCached) {
    if (!data || !data.current || !data.daily) {
      return;
    }

    var currentTemp = Math.round(data.current.temperature_2m);
    var feelsLike = Math.round(data.current.apparent_temperature);
    var windMs = Number(data.current.wind_speed_10m).toFixed(1);
    var highTemp = Math.round(data.daily.temperature_2m_max[0]);
    var lowTemp = Math.round(data.daily.temperature_2m_min[0]);
    var code = Number(data.current.weather_code);
    var isDay = Number(data.current.is_day) === 1;
    var info = decodeWeatherCode(code);

    weatherIconEl.innerHTML = getWeatherSvg(info.kind, isDay);
    weatherTempEl.textContent = currentTemp + '°C';
    weatherConditionEl.textContent = info.label;
    weatherHiloEl.textContent = '↑ ' + highTemp + '° / ↓ ' + lowTemp + '°';
    weatherExtraEl.textContent = feelsLike + '° · ' + windMs + ' m/s';

    var updatedTs = data._fetchedAt || Date.now();
    weatherUpdatedEl.textContent = (isCached ? 'Cached ' : 'Updated ') + formatShortTime(updatedTs);
  }

  function loadCachedWeather() {
    try {
      var raw = localStorage.getItem(WEATHER_CACHE_KEY);
      if (!raw) return null;
      return JSON.parse(raw);
    } catch (err) {
      return null;
    }
  }

  function saveCachedWeather(data) {
    try {
      localStorage.setItem(WEATHER_CACHE_KEY, JSON.stringify(data));
    } catch (err) {
      // ignore storage quota errors
    }
  }

  var weatherInFlight = false;

  function fetchWeather() {
    if (weatherInFlight) {
      return;
    }
    weatherInFlight = true;
    weatherRefreshBtn.classList.add('is-loading');

    var url =
      'https://api.open-meteo.com/v1/forecast' +
      '?latitude=' + WEATHER_LAT +
      '&longitude=' + WEATHER_LON +
      '&current=temperature_2m,apparent_temperature,weather_code,is_day,wind_speed_10m' +
      '&daily=temperature_2m_max,temperature_2m_min' +
      '&wind_speed_unit=ms' +
      '&timezone=Europe%2FHelsinki' +
      '&forecast_days=1';

    fetch(url, { cache: 'no-store' })
      .then(function (response) {
        if (!response.ok) {
          throw new Error('Weather request failed: ' + response.status);
        }
        return response.json();
      })
      .then(function (data) {
        data._fetchedAt = Date.now();
        saveCachedWeather(data);
        renderWeather(data, false);
      })
      .catch(function () {
        var cached = loadCachedWeather();
        if (cached) {
          renderWeather(cached, true);
          weatherUpdatedEl.textContent = 'Offline · Cached ' + formatShortTime(cached._fetchedAt || Date.now());
        } else {
          weatherConditionEl.textContent = 'Weather unavailable';
          weatherUpdatedEl.textContent = 'Tap refresh to retry';
        }
      })
      .finally(function () {
        weatherInFlight = false;
        weatherRefreshBtn.classList.remove('is-loading');
      });
  }

  var initialCachedWeather = loadCachedWeather();
  if (initialCachedWeather) {
    renderWeather(initialCachedWeather, true);
  }
  fetchWeather();
  setInterval(fetchWeather, WEATHER_REFRESH_MS);

  weatherRefreshBtn.addEventListener('click', function () {
    fetchWeather();
  });

  /* ---------------- Countdown Timer Module ---------------- */
  var timerCardEl = document.getElementById('timer-card');
  var timerStateEl = document.getElementById('timer-state');
  var timerProgressEl = document.getElementById('timer-progress');
  var timerDisplayEl = document.getElementById('timer-display');
  var timerToggleBtn = document.getElementById('timer-toggle');
  var timerResetBtn = document.getElementById('timer-reset');
  var presetButtons = document.querySelectorAll('.preset-btn');

  var DEFAULT_PRESET_SECONDS = 600; // 10 minutes
  var selectedDurationMs = DEFAULT_PRESET_SECONDS * 1000;
  var remainingMs = selectedDurationMs;
  var endTimestamp = null;
  var timerInterval = null;
  var timerRunning = false;
  var timerDone = false;
  var audioCtx = null;

  function unlockAudio() {
    try {
      var Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      if (!audioCtx) {
        audioCtx = new Ctx();
      }
      if (audioCtx.state === 'suspended') {
        audioCtx.resume();
      }
    } catch (err) {
      // audio is optional
    }
  }

  function playDoneChime() {
    try {
      if (!audioCtx) {
        unlockAudio();
      }
      if (!audioCtx) return;

      var now = audioCtx.currentTime;
      var notes = [587.33, 880.0, 1174.66]; // gentle D5 -> A5 -> D6 chime
      for (var i = 0; i < notes.length; i++) {
        var osc = audioCtx.createOscillator();
        var gain = audioCtx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(notes[i], now + i * 0.22);

        gain.gain.setValueAtTime(0.0001, now + i * 0.22);
        gain.gain.exponentialRampToValueAtTime(0.14, now + i * 0.22 + 0.04);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.22 + 0.75);

        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start(now + i * 0.22);
        osc.stop(now + i * 0.22 + 0.8);
      }
    } catch (err) {
      // audio chime failure should never block timer UI
    }
  }

  function formatDuration(ms) {
    var totalSeconds = Math.max(0, Math.ceil(ms / 1000));
    var mins = Math.floor(totalSeconds / 60);
    var secs = totalSeconds % 60;
    var mm = mins < 10 ? '0' + mins : String(mins);
    var ss = secs < 10 ? '0' + secs : String(secs);
    return mm + ':' + ss;
  }

  function syncTimerUi() {
    timerDisplayEl.textContent = formatDuration(remainingMs);
    var pct = selectedDurationMs > 0 ? Math.max(0, Math.min(100, (remainingMs / selectedDurationMs) * 100)) : 0;
    timerProgressEl.style.width = pct.toFixed(2) + '%';

    timerCardEl.classList.toggle('is-running', timerRunning);
    timerCardEl.classList.toggle('is-done', timerDone);
    timerToggleBtn.classList.toggle('is-paused-mode', timerRunning);

    if (timerDone) {
      timerStateEl.textContent = 'Done!';
      timerToggleBtn.textContent = 'Start';
    } else if (timerRunning) {
      timerStateEl.textContent = 'Running';
      timerToggleBtn.textContent = 'Pause';
    } else if (remainingMs < selectedDurationMs && remainingMs > 0) {
      timerStateEl.textContent = 'Paused';
      timerToggleBtn.textContent = 'Resume';
    } else {
      timerStateEl.textContent = 'Ready';
      timerToggleBtn.textContent = 'Start';
    }
  }

  function stopTimerLoop() {
    if (timerInterval !== null) {
      clearInterval(timerInterval);
      timerInterval = null;
    }
  }

  function tickTimer() {
    if (!timerRunning || endTimestamp === null) {
      return;
    }
    remainingMs = Math.max(0, endTimestamp - Date.now());
    if (remainingMs <= 0) {
      remainingMs = 0;
      timerRunning = false;
      timerDone = true;
      endTimestamp = null;
      stopTimerLoop();
      playDoneChime();
    }
    syncTimerUi();
  }

  function setActivePresetButton(seconds) {
    for (var i = 0; i < presetButtons.length; i++) {
      var btn = presetButtons[i];
      var isMatch = Number(btn.getAttribute('data-seconds')) === seconds;
      btn.classList.toggle('is-active', isMatch);
    }
  }

  for (var p = 0; p < presetButtons.length; p++) {
    presetButtons[p].addEventListener('click', function () {
      unlockAudio();
      var seconds = Number(this.getAttribute('data-seconds'));
      stopTimerLoop();
      timerRunning = false;
      timerDone = false;
      endTimestamp = null;
      selectedDurationMs = seconds * 1000;
      remainingMs = selectedDurationMs;
      setActivePresetButton(seconds);
      syncTimerUi();
    });
  }

  timerToggleBtn.addEventListener('click', function () {
    unlockAudio();
    if (timerRunning) {
      // Pause
      remainingMs = endTimestamp !== null ? Math.max(0, endTimestamp - Date.now()) : remainingMs;
      timerRunning = false;
      endTimestamp = null;
      stopTimerLoop();
      syncTimerUi();
      return;
    }

    // Start / Resume
    if (remainingMs <= 0) {
      remainingMs = selectedDurationMs;
    }
    timerDone = false;
    timerRunning = true;
    endTimestamp = Date.now() + remainingMs;
    stopTimerLoop();
    timerInterval = setInterval(tickTimer, 200);
    syncTimerUi();
  });

  timerResetBtn.addEventListener('click', function () {
    stopTimerLoop();
    timerRunning = false;
    timerDone = false;
    endTimestamp = null;
    remainingMs = selectedDurationMs;
    syncTimerUi();
  });

  syncTimerUi();

  /* ---------------- Smart iOS App Launcher Module ---------------- */
  var launchStatusEl = document.getElementById('launch-status');
  var launchStatusTextEl = document.getElementById('launch-status-text');
  var mediaTiles = document.querySelectorAll('.media-tile');

  var activeLaunchTimer = null;
  var activeStatusResetTimer = null;
  var activeCleanupFn = null;

  function setLaunchStatus(text, mode) {
    launchStatusTextEl.textContent = text;
    launchStatusEl.classList.remove('is-launching', 'is-fallback');
    if (mode === 'launching') {
      launchStatusEl.classList.add('is-launching');
    } else if (mode === 'fallback') {
      launchStatusEl.classList.add('is-fallback');
    }
  }

  function clearLaunchingTiles() {
    for (var i = 0; i < mediaTiles.length; i++) {
      mediaTiles[i].classList.remove('is-launching');
    }
  }

  function scheduleStatusReset(delayMs) {
    if (activeStatusResetTimer !== null) {
      clearTimeout(activeStatusResetTimer);
    }
    activeStatusResetTimer = setTimeout(function () {
      setLaunchStatus('Ready to launch', 'ready');
      activeStatusResetTimer = null;
    }, delayMs);
  }

  function launchMediaApp(tile, name, appUrl, webUrl) {
    // Cancel any previous pending fallback attempt
    if (activeCleanupFn) {
      activeCleanupFn();
    }
    if (activeStatusResetTimer !== null) {
      clearTimeout(activeStatusResetTimer);
      activeStatusResetTimer = null;
    }

    var appOpened = false;
    var finished = false;

    function cleanup() {
      if (finished) return;
      finished = true;
      if (activeLaunchTimer !== null) {
        clearTimeout(activeLaunchTimer);
        activeLaunchTimer = null;
      }
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('pagehide', onAppSwitch);
      window.removeEventListener('blur', onAppSwitch);
      tile.classList.remove('is-launching');
      if (activeCleanupFn === cleanup) {
        activeCleanupFn = null;
      }
    }

    function onAppSwitch() {
      if (appOpened) return;
      appOpened = true;
      cleanup();
      setLaunchStatus('Opened ' + name, 'ready');
      scheduleStatusReset(2500);
    }

    function onVisibilityChange() {
      if (document.hidden) {
        onAppSwitch();
      }
    }

    activeCleanupFn = cleanup;
    clearLaunchingTiles();
    tile.classList.add('is-launching');
    setLaunchStatus('Opening ' + name + '…', 'launching');

    document.addEventListener('visibilitychange', onVisibilityChange);
    window.addEventListener('pagehide', onAppSwitch);
    window.addEventListener('blur', onAppSwitch);

    // Attempt native iOS app URL scheme
    try {
      window.location.href = appUrl;
    } catch (err) {
      // fall through to web fallback timer
    }

    // If still visible after 1.5s, fall back to the web URL
    activeLaunchTimer = setTimeout(function () {
      if (appOpened || document.hidden) {
        cleanup();
        return;
      }
      cleanup();
      setLaunchStatus('Opening ' + name + ' in browser…', 'fallback');
      var win = window.open(webUrl, '_blank', 'noopener,noreferrer');
      if (!win) {
        window.location.href = webUrl;
      }
      scheduleStatusReset(3000);
    }, LAUNCH_FALLBACK_MS);
  }

  for (var m = 0; m < mediaTiles.length; m++) {
    mediaTiles[m].addEventListener('click', function () {
      var name = this.getAttribute('data-name') || 'App';
      var appUrl = this.getAttribute('data-app-url') || '';
      var webUrl = this.getAttribute('data-web-url') || '';
      launchMediaApp(this, name, appUrl, webUrl);
    });
  }

  /* ---------------- Service Worker Registration ---------------- */
  if ('serviceWorker' in navigator) {
    var proto = window.location.protocol;
    var host = window.location.hostname;
    if (proto === 'https:' || host === 'localhost' || host === '127.0.0.1') {
      window.addEventListener('load', function () {
        navigator.serviceWorker.register('./sw.js').catch(function () {
          // silently ignore registration failure
        });
      });
    }
  }
})();
