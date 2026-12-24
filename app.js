/* iPad Media Hub — ES2020 compatible with iPadOS 16 Safari */
(function () {
  'use strict';

  var TIMEZONE = 'Europe/Helsinki';
  var WEATHER_LAT = 62.4167;
  var WEATHER_LON = 25.95;
  var WEATHER_CACHE_KEY = 'mediaHubWeatherV1';
  var WEATHER_REFRESH_MS = 15 * 60 * 1000;
  var LAUNCH_FALLBACK_MS = 1500;
  var VOICE_LANG_KEY = 'mediaHubVoiceLangV1';
  var AI_CONFIG_KEY = 'mediaHubAiConfigV1';
  var POMODORO_FOCUS_SEC = 25 * 60;
  var POMODORO_BREAK_SEC = 5 * 60;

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
          '<svg viewBox="0 0 64 64" width="50" height="50">' +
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
        '<svg viewBox="0 0 64 64" width="48" height="48">' +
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
        '<svg viewBox="0 0 64 64" width="52" height="52">' +
        sunOrMoon +
        '<path d="M22 46h23a9 9 0 0 0 1-17.9A12 12 0 0 0 22.8 25a9.5 9.5 0 0 0-.8 21z" fill="#e2e8f0" />' +
        '</svg>'
      );
    }

    if (kind === 'cloudy') {
      return (
        '<svg viewBox="0 0 64 64" width="52" height="52">' +
        '<path d="M18 40h26a8 8 0 0 0 .8-16A10.5 10.5 0 0 0 24.5 22a8.5 8.5 0 0 0-6.5 18z" fill="#64748b" opacity="0.65" />' +
        '<path d="M17 48h28a9 9 0 0 0 1-17.9A11.5 11.5 0 0 0 24.1 27a9.5 9.5 0 0 0-7.1 21z" fill="#cbd5e1" />' +
        '</svg>'
      );
    }

    if (kind === 'fog') {
      return (
        '<svg viewBox="0 0 64 64" width="52" height="52">' +
        '<path d="M17 34h28a8.5 8.5 0 0 0 .8-17A11 11 0 0 0 24.5 15a9 9 0 0 0-7.5 19z" fill="#cbd5e1" />' +
        '<g stroke="#94a3b8" stroke-width="3.2" stroke-linecap="round">' +
        '<line x1="14" y1="42" x2="48" y2="42" />' +
        '<line x1="19" y1="49" x2="45" y2="49" />' +
        '</g></svg>'
      );
    }

    if (kind === 'rain') {
      return (
        '<svg viewBox="0 0 64 64" width="52" height="52">' +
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
        '<svg viewBox="0 0 64 64" width="52" height="52">' +
        '<path d="M17 36h28a8.5 8.5 0 0 0 .9-16.9A11 11 0 0 0 24.4 16a9 9 0 0 0-7.4 20z" fill="#e2e8f0" />' +
        '<g fill="#7dd3fc">' +
        '<circle cx="21" cy="46" r="3" />' +
        '<circle cx="32" cy="50" r="3" />' +
        '<circle cx="43" cy="46" r="3" />' +
        '</g></svg>'
      );
    }

    return (
      '<svg viewBox="0 0 64 64" width="52" height="52">' +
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

  /* ---------------- Speech Synthesis Helper (Shared) ---------------- */
  var currentLang = 'en-US';
  try {
    var savedLang = localStorage.getItem(VOICE_LANG_KEY);
    if (savedLang === 'fi-FI' || savedLang === 'en-US') {
      currentLang = savedLang;
    }
  } catch (err) {
    currentLang = 'en-US';
  }

  function speak(text) {
    if (!text || !('speechSynthesis' in window)) {
      return;
    }
    try {
      window.speechSynthesis.cancel();
      var utter = new SpeechSynthesisUtterance(text);
      utter.lang = currentLang;
      utter.rate = 1.02;
      utter.pitch = 1.0;

      var voices = window.speechSynthesis.getVoices ? window.speechSynthesis.getVoices() : [];
      var prefix = currentLang.slice(0, 2).toLowerCase();
      for (var i = 0; i < voices.length; i++) {
        if (voices[i].lang && voices[i].lang.toLowerCase().indexOf(prefix) === 0) {
          utter.voice = voices[i];
          break;
        }
      }
      window.speechSynthesis.speak(utter);
    } catch (err) {
      // speech synthesis is optional
    }
  }

  /* ---------------- Countdown Timer & Pomodoro Focus Mode ---------------- */
  var timerCardEl = document.getElementById('timer-card');
  var timerTitleEl = document.getElementById('timer-title');
  var timerStateEl = document.getElementById('timer-state');
  var timerProgressEl = document.getElementById('timer-progress');
  var timerDisplayEl = document.getElementById('timer-display');
  var timerToggleBtn = document.getElementById('timer-toggle');
  var timerResetBtn = document.getElementById('timer-reset');
  var normalPresetsWrap = document.getElementById('timer-presets-normal');
  var pomodoroPresetsWrap = document.getElementById('timer-presets-pomodoro');
  var normalPresetButtons = document.querySelectorAll('#timer-presets-normal .preset-btn');
  var pomodoroPhaseButtons = document.querySelectorAll('#timer-presets-pomodoro .pomodoro-phase-btn');
  var focusModeToggleBtn = document.getElementById('focus-mode-toggle');
  var focusModeLabelEl = document.getElementById('focus-mode-label');

  var DEFAULT_PRESET_SECONDS = 600; // 10 minutes
  var selectedNormalSeconds = DEFAULT_PRESET_SECONDS;
  var selectedDurationMs = DEFAULT_PRESET_SECONDS * 1000;
  var remainingMs = selectedDurationMs;
  var endTimestamp = null;
  var timerInterval = null;
  var timerRunning = false;
  var timerDone = false;
  var focusMode = false;
  var pomodoroPhase = 'focus'; // 'focus' | 'break'
  var pomodoroCycle = 1;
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
      var notes = [587.33, 880.0, 1174.66];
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
      // ignore audio failures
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

  function syncPomodoroButtons() {
    for (var i = 0; i < pomodoroPhaseButtons.length; i++) {
      var btn = pomodoroPhaseButtons[i];
      btn.classList.toggle('is-active', btn.getAttribute('data-phase') === pomodoroPhase);
    }
  }

  function setActiveNormalPresetButton(seconds) {
    for (var i = 0; i < normalPresetButtons.length; i++) {
      var btn = normalPresetButtons[i];
      var isMatch = Number(btn.getAttribute('data-seconds')) === seconds;
      btn.classList.toggle('is-active', isMatch);
    }
  }

  function syncTimerUi() {
    timerDisplayEl.textContent = formatDuration(remainingMs);
    var pct = selectedDurationMs > 0 ? Math.max(0, Math.min(100, (remainingMs / selectedDurationMs) * 100)) : 0;
    timerProgressEl.style.width = pct.toFixed(2) + '%';

    timerCardEl.classList.toggle('is-running', timerRunning);
    timerCardEl.classList.toggle('is-done', timerDone);
    timerCardEl.classList.toggle('is-focus-mode', focusMode);
    timerCardEl.classList.toggle('is-break-phase', focusMode && pomodoroPhase === 'break');
    timerToggleBtn.classList.toggle('is-paused-mode', timerRunning);

    if (focusMode) {
      timerTitleEl.textContent = pomodoroPhase === 'focus'
        ? 'Pomodoro · Focus #' + pomodoroCycle
        : 'Pomodoro · Break';
    } else {
      timerTitleEl.textContent = 'Timer';
    }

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
      timerStateEl.textContent = focusMode
        ? (pomodoroPhase === 'focus' ? 'Focus' : 'Break')
        : 'Ready';
      timerToggleBtn.textContent = 'Start';
    }
  }

  function stopTimerLoop() {
    if (timerInterval !== null) {
      clearInterval(timerInterval);
      timerInterval = null;
    }
  }

  function loadPomodoroPhase(phase, autoStart) {
    stopTimerLoop();
    pomodoroPhase = phase;
    timerRunning = false;
    timerDone = false;
    endTimestamp = null;
    selectedDurationMs = (phase === 'focus' ? POMODORO_FOCUS_SEC : POMODORO_BREAK_SEC) * 1000;
    remainingMs = selectedDurationMs;
    syncPomodoroButtons();
    if (autoStart) {
      startOrResumeTimer();
    } else {
      syncTimerUi();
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
      endTimestamp = null;
      stopTimerLoop();
      playDoneChime();

      if (focusMode) {
        if (pomodoroPhase === 'focus') {
          loadPomodoroPhase('break', false);
          var breakMsg = currentLang === 'fi-FI'
            ? 'Keskittymisjakso valmis. Aika viiden minuutin tauolle.'
            : 'Focus complete. Time for a 5 minute break.';
          setVoiceBanner(currentLang === 'fi-FI' ? 'Pomodoro' : 'Pomodoro', breakMsg);
          speak(breakMsg);
        } else {
          pomodoroCycle += 1;
          loadPomodoroPhase('focus', false);
          var focusMsg = currentLang === 'fi-FI'
            ? 'Tauko ohi. Valmis seuraavaan keskittymisjaksoon.'
            : 'Break over. Ready for your next 25 minute focus session.';
          setVoiceBanner(currentLang === 'fi-FI' ? 'Pomodoro' : 'Pomodoro', focusMsg);
          speak(focusMsg);
        }
        return;
      }

      timerDone = true;
    }
    syncTimerUi();
  }

  function startOrResumeTimer() {
    unlockAudio();
    if (timerRunning) {
      return;
    }
    if (remainingMs <= 0) {
      remainingMs = selectedDurationMs;
    }
    timerDone = false;
    timerRunning = true;
    endTimestamp = Date.now() + remainingMs;
    stopTimerLoop();
    timerInterval = setInterval(tickTimer, 200);
    syncTimerUi();
  }

  function pauseTimer() {
    if (!timerRunning) {
      return;
    }
    remainingMs = endTimestamp !== null ? Math.max(0, endTimestamp - Date.now()) : remainingMs;
    timerRunning = false;
    endTimestamp = null;
    stopTimerLoop();
    syncTimerUi();
  }

  function resetTimer() {
    stopTimerLoop();
    timerRunning = false;
    timerDone = false;
    endTimestamp = null;
    remainingMs = selectedDurationMs;
    syncTimerUi();
  }

  function setCustomTimerMinutes(minutes, autoStart) {
    unlockAudio();
    var clamped = Math.max(1, Math.min(180, Math.round(minutes)));
    if (focusMode) {
      setFocusMode(false);
    }
    stopTimerLoop();
    timerRunning = false;
    timerDone = false;
    endTimestamp = null;
    selectedNormalSeconds = clamped * 60;
    selectedDurationMs = selectedNormalSeconds * 1000;
    remainingMs = selectedDurationMs;
    setActiveNormalPresetButton(selectedNormalSeconds);
    if (autoStart) {
      startOrResumeTimer();
    } else {
      syncTimerUi();
    }
  }

  function setFocusMode(enabled) {
    focusMode = Boolean(enabled);
    focusModeToggleBtn.classList.toggle('is-active', focusMode);
    focusModeToggleBtn.setAttribute('aria-checked', focusMode ? 'true' : 'false');
    focusModeLabelEl.textContent = focusMode ? 'Focus On' : 'Focus Mode';
    normalPresetsWrap.hidden = focusMode;
    pomodoroPresetsWrap.hidden = !focusMode;

    if (focusMode) {
      pomodoroCycle = 1;
      loadPomodoroPhase('focus', false);
    } else {
      stopTimerLoop();
      timerRunning = false;
      timerDone = false;
      endTimestamp = null;
      selectedDurationMs = selectedNormalSeconds * 1000;
      remainingMs = selectedDurationMs;
      setActiveNormalPresetButton(selectedNormalSeconds);
      syncTimerUi();
    }
  }

  focusModeToggleBtn.addEventListener('click', function () {
    unlockAudio();
    setFocusMode(!focusMode);
  });

  for (var p = 0; p < normalPresetButtons.length; p++) {
    normalPresetButtons[p].addEventListener('click', function () {
      unlockAudio();
      var seconds = Number(this.getAttribute('data-seconds'));
      stopTimerLoop();
      timerRunning = false;
      timerDone = false;
      endTimestamp = null;
      selectedNormalSeconds = seconds;
      selectedDurationMs = seconds * 1000;
      remainingMs = selectedDurationMs;
      setActiveNormalPresetButton(seconds);
      syncTimerUi();
    });
  }

  for (var q = 0; q < pomodoroPhaseButtons.length; q++) {
    pomodoroPhaseButtons[q].addEventListener('click', function () {
      unlockAudio();
      var phase = this.getAttribute('data-phase') === 'break' ? 'break' : 'focus';
      loadPomodoroPhase(phase, false);
    });
  }

  timerToggleBtn.addEventListener('click', function () {
    if (timerRunning) {
      pauseTimer();
    } else {
      startOrResumeTimer();
    }
  });

  timerResetBtn.addEventListener('click', function () {
    resetTimer();
  });

  syncTimerUi();

  /* ---------------- Night Mode Dim Overlay ---------------- */
  var nightOverlayEl = document.getElementById('night-dim-overlay');
  var nightExitPillEl = document.getElementById('night-exit-pill');

  function setNightMode(enabled) {
    var active = Boolean(enabled);
    nightOverlayEl.classList.toggle('is-active', active);
    nightExitPillEl.hidden = !active;
  }

  nightExitPillEl.addEventListener('click', function () {
    setNightMode(false);
    setVoiceBanner(
      currentLang === 'fi-FI' ? 'Näyttö kirkastettu' : 'Display brightened',
      currentLang === 'fi-FI' ? 'Normaali tila päällä.' : 'Normal mode restored.'
    );
  });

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
      setLaunchStatus('Ready', 'ready');
      activeStatusResetTimer = null;
    }, delayMs);
  }

  function launchMediaApp(tile, name, appUrl, webUrl) {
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

    try {
      window.location.href = appUrl;
    } catch (err) {
      // fall through to web fallback timer
    }

    activeLaunchTimer = setTimeout(function () {
      if (appOpened || document.hidden) {
        cleanup();
        return;
      }
      cleanup();
      setLaunchStatus('Web: ' + name, 'fallback');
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

  function triggerTileByName(matchName) {
    for (var i = 0; i < mediaTiles.length; i++) {
      var tile = mediaTiles[i];
      if ((tile.getAttribute('data-name') || '').toLowerCase() === matchName.toLowerCase()) {
        launchMediaApp(
          tile,
          tile.getAttribute('data-name') || matchName,
          tile.getAttribute('data-app-url') || '',
          tile.getAttribute('data-web-url') || ''
        );
        return true;
      }
    }
    return false;
  }

  /* ---------------- Quick Radio Strip Module ---------------- */
  var radioStripEl = document.getElementById('radio-strip');
  var radioStatusLabelEl = document.getElementById('radio-status-label');
  var radioStopBtn = document.getElementById('radio-stop-btn');
  var radioAudioEl = document.getElementById('radio-audio');
  var radioButtons = document.querySelectorAll('.radio-btn');
  var activeRadioBtn = null;

  function resetRadioUi() {
    for (var i = 0; i < radioButtons.length; i++) {
      radioButtons[i].classList.remove('is-playing');
      radioButtons[i].setAttribute('aria-pressed', 'false');
    }
    activeRadioBtn = null;
    radioStripEl.classList.remove('is-playing');
    radioStatusLabelEl.textContent = 'Radio';
    radioStopBtn.disabled = true;
  }

  function stopRadio() {
    try {
      radioAudioEl.pause();
      radioAudioEl.removeAttribute('src');
      radioAudioEl.load();
    } catch (err) {
      // ignore
    }
    resetRadioUi();
  }

  function openRadioWebFallback(stationName, webUrl) {
    resetRadioUi();
    setLaunchStatus('Web: ' + stationName, 'fallback');
    scheduleStatusReset(3000);
    window.open(webUrl, '_blank', 'noopener,noreferrer');
  }

  function playRadioStation(btn) {
    var stationName = btn.getAttribute('data-station') || 'Radio';
    var streamUrl = btn.getAttribute('data-stream') || '';
    var webUrl = btn.getAttribute('data-web') || '';
    var streamType = btn.getAttribute('data-type') || 'audio';

    if (activeRadioBtn === btn) {
      stopRadio();
      return;
    }

    stopRadio();
    activeRadioBtn = btn;
    btn.classList.add('is-playing');
    btn.setAttribute('aria-pressed', 'true');
    radioStripEl.classList.add('is-playing');
    radioStatusLabelEl.textContent = 'On Air';
    radioStopBtn.disabled = false;
    setLaunchStatus('Playing ' + stationName, 'launching');

    var canPlayHls = Boolean(
      radioAudioEl.canPlayType &&
      (radioAudioEl.canPlayType('application/vnd.apple.mpegurl') || radioAudioEl.canPlayType('application/x-mpegURL'))
    );

    if (streamType === 'hls' && !canPlayHls) {
      openRadioWebFallback(stationName, webUrl);
      return;
    }

    try {
      radioAudioEl.src = streamUrl;
      radioAudioEl.load();
      var playPromise = radioAudioEl.play();
      if (playPromise && typeof playPromise.then === 'function') {
        playPromise
          .then(function () {
            if (activeRadioBtn === btn) {
              setLaunchStatus(stationName, 'ready');
            }
          })
          .catch(function () {
            if (activeRadioBtn === btn) {
              openRadioWebFallback(stationName, webUrl);
            }
          });
      }
    } catch (err) {
      openRadioWebFallback(stationName, webUrl);
    }
  }

  radioAudioEl.addEventListener('error', function () {
    if (!activeRadioBtn) {
      return;
    }
    var stationName = activeRadioBtn.getAttribute('data-station') || 'Radio';
    var webUrl = activeRadioBtn.getAttribute('data-web') || '';
    if (webUrl) {
      openRadioWebFallback(stationName, webUrl);
    } else {
      resetRadioUi();
    }
  });

  for (var r = 0; r < radioButtons.length; r++) {
    radioButtons[r].addEventListener('click', function () {
      unlockAudio();
      playRadioStation(this);
    });
  }

  radioStopBtn.addEventListener('click', function () {
    stopRadio();
    setLaunchStatus('Ready', 'ready');
  });

  function triggerRadioByName(stationName) {
    for (var i = 0; i < radioButtons.length; i++) {
      if ((radioButtons[i].getAttribute('data-station') || '').toLowerCase() === stationName.toLowerCase()) {
        playRadioStation(radioButtons[i]);
        return true;
      }
    }
    return false;
  }

  /* ---------------- Voice Assistant & AI Brain Module ---------------- */
  var voiceBarEl = document.getElementById('voice-bar');
  var voiceMicBtn = document.getElementById('voice-mic-btn');
  var voiceMicLabelEl = document.getElementById('voice-mic-label');
  var voiceHeardEl = document.getElementById('voice-heard');
  var voiceReplyEl = document.getElementById('voice-reply');
  var langButtons = document.querySelectorAll('#voice-lang-toggle .lang-btn');

  var settingsBtn = document.getElementById('settings-btn');
  var settingsKeyDot = document.getElementById('settings-key-dot');
  var settingsModal = document.getElementById('settings-modal');
  var settingsCloseBtn = document.getElementById('settings-close-btn');
  var settingsSaveBtn = document.getElementById('settings-save-btn');
  var settingsClearBtn = document.getElementById('settings-clear-btn');
  var providerButtons = document.querySelectorAll('#ai-provider-group .provider-btn');
  var apiKeyInput = document.getElementById('ai-api-key');
  var apiKeyVisBtn = document.getElementById('ai-key-visibility');
  var apiKeyStatusEl = document.getElementById('ai-key-status');
  var voiceTestForm = document.getElementById('voice-test-form');
  var voiceTestInput = document.getElementById('voice-test-input');

  function setVoiceBanner(heardText, replyText) {
    voiceHeardEl.textContent = heardText;
    voiceReplyEl.textContent = replyText;
  }

  function applyIdleVoiceHint() {
    if (currentLang === 'fi-FI') {
      voiceMicLabelEl.textContent = 'Puhu napauttamalla';
      voiceHeardEl.textContent = 'Ääniavustaja valmiina (FI)';
      voiceReplyEl.textContent = 'Kokeile: "Avaa Netflix", "Aseta ajastin 10 minuuttia", "Yötila"';
    } else {
      voiceMicLabelEl.textContent = 'Tap to Speak';
      voiceHeardEl.textContent = 'Voice Assistant Ready';
      voiceReplyEl.textContent = 'Try: "Open Netflix", "Set a timer for 10 minutes", "Night mode"';
    }
  }

  function syncLangButtons() {
    for (var i = 0; i < langButtons.length; i++) {
      var btn = langButtons[i];
      var active = btn.getAttribute('data-lang') === currentLang;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    }
  }

  for (var l = 0; l < langButtons.length; l++) {
    langButtons[l].addEventListener('click', function () {
      var nextLang = this.getAttribute('data-lang');
      if (nextLang !== 'en-US' && nextLang !== 'fi-FI') {
        return;
      }
      currentLang = nextLang;
      try {
        localStorage.setItem(VOICE_LANG_KEY, currentLang);
      } catch (err) {
        // ignore storage errors
      }
      syncLangButtons();
      applyIdleVoiceHint();
    });
  }

  syncLangButtons();
  applyIdleVoiceHint();

  /* AI Config Storage */
  function loadAiConfig() {
    try {
      var raw = localStorage.getItem(AI_CONFIG_KEY);
      if (!raw) {
        return { provider: 'gemini', apiKey: '' };
      }
      var parsed = JSON.parse(raw);
      return {
        provider: parsed.provider === 'openai' ? 'openai' : 'gemini',
        apiKey: typeof parsed.apiKey === 'string' ? parsed.apiKey.trim() : ''
      };
    } catch (err) {
      return { provider: 'gemini', apiKey: '' };
    }
  }

  var modalProvider = loadAiConfig().provider;

  function syncProviderButtons() {
    for (var i = 0; i < providerButtons.length; i++) {
      var btn = providerButtons[i];
      btn.classList.toggle('is-active', btn.getAttribute('data-provider') === modalProvider);
    }
  }

  function syncAiKeyStatus() {
    var cfg = loadAiConfig();
    var hasKey = Boolean(cfg.apiKey);
    settingsKeyDot.hidden = !hasKey;
    if (hasKey) {
      var name = cfg.provider === 'openai' ? 'OpenAI' : 'Google Gemini';
      apiKeyStatusEl.textContent = name + ' API key saved locally on this device.';
      apiKeyStatusEl.classList.add('is-saved');
    } else {
      apiKeyStatusEl.textContent = 'No API key saved — built-in commands work without one.';
      apiKeyStatusEl.classList.remove('is-saved');
    }
  }

  function openSettingsModal() {
    var cfg = loadAiConfig();
    modalProvider = cfg.provider;
    apiKeyInput.value = cfg.apiKey;
    apiKeyInput.type = 'password';
    apiKeyVisBtn.textContent = 'Show';
    syncProviderButtons();
    syncAiKeyStatus();
    settingsModal.hidden = false;
  }

  function closeSettingsModal() {
    settingsModal.hidden = true;
  }

  settingsBtn.addEventListener('click', openSettingsModal);
  settingsCloseBtn.addEventListener('click', closeSettingsModal);

  settingsModal.addEventListener('click', function (evt) {
    if (evt.target === settingsModal) {
      closeSettingsModal();
    }
  });

  document.addEventListener('keydown', function (evt) {
    if (evt.key === 'Escape' && !settingsModal.hidden) {
      closeSettingsModal();
    }
  });

  for (var pb = 0; pb < providerButtons.length; pb++) {
    providerButtons[pb].addEventListener('click', function () {
      modalProvider = this.getAttribute('data-provider') === 'openai' ? 'openai' : 'gemini';
      syncProviderButtons();
    });
  }

  apiKeyVisBtn.addEventListener('click', function () {
    var showing = apiKeyInput.type === 'text';
    apiKeyInput.type = showing ? 'password' : 'text';
    apiKeyVisBtn.textContent = showing ? 'Show' : 'Hide';
  });

  settingsSaveBtn.addEventListener('click', function () {
    var keyVal = apiKeyInput.value.trim();
    try {
      localStorage.setItem(AI_CONFIG_KEY, JSON.stringify({
        provider: modalProvider,
        apiKey: keyVal
      }));
    } catch (err) {
      // ignore storage errors
    }
    syncAiKeyStatus();
    setVoiceBanner(
      currentLang === 'fi-FI' ? 'Asetukset tallennettu' : 'Settings saved',
      keyVal
        ? (modalProvider === 'openai' ? 'OpenAI AI brain ready.' : 'Google Gemini AI brain ready.')
        : 'Built-in voice commands active.'
    );
    closeSettingsModal();
  });

  settingsClearBtn.addEventListener('click', function () {
    apiKeyInput.value = '';
    try {
      localStorage.removeItem(AI_CONFIG_KEY);
    } catch (err) {
      // ignore
    }
    syncAiKeyStatus();
  });

  syncAiKeyStatus();

  /* Word-to-number parser for EN & FI minutes */
  var WORD_NUMBERS = {
    one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
    eleven: 11, twelve: 12, fifteen: 15, twenty: 20, twentyfive: 25, thirty: 30, fortyfive: 45, sixty: 60,
    yksi: 1, yhden: 1, kaksi: 2, kahden: 2, kolme: 3, kolmen: 3, nelja: 4, 'neljä': 4, 'neljän': 4,
    viisi: 5, viiden: 5, kuusi: 6, kuuden: 6, seitseman: 7, 'seitsemän': 7, kahdeksan: 8, yhdeksan: 9,
    kymmenen: 10, viisitoista: 15, kaksikymmenta: 20, 'kaksikymmentä': 20, kolmekymmenta: 30, 'kolmekymmentä': 30
  };

  function extractMinutes(lowerText) {
    var digitMatch = lowerText.match(/(\d{1,3})\s*(?:min|mins|minute|minutes|minuutti|minuuttia|minuutin|m\b)?/);
    if (digitMatch) {
      return parseInt(digitMatch[1], 10);
    }
    var words = lowerText.replace(/[^a-zäöå0-9\s]/gi, '').split(/\s+/);
    for (var i = 0; i < words.length; i++) {
      if (WORD_NUMBERS[words[i]]) {
        return WORD_NUMBERS[words[i]];
      }
    }
    return null;
  }

  function stripMarkdown(text) {
    return String(text || '')
      .replace(/[*_`#]+/g, '')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function askAiBrain(question) {
    var cfg = loadAiConfig();
    if (!cfg.apiKey) {
      var noKeyMsg = currentLang === 'fi-FI'
        ? 'Ei tunnistettu komentoa. Lisää AI-avain asetuksista (rataskuvake).'
        : 'Command not recognized. Add a Gemini or OpenAI key in Settings.';
      setVoiceBanner('Heard: "' + question + '"', noKeyMsg);
      speak(noKeyMsg);
      return;
    }

    var thinkingMsg = currentLang === 'fi-FI' ? 'Mietitään vastausta…' : 'Thinking…';
    setVoiceBanner('Heard: "' + question + '"', thinkingMsg);

    var sysPrompt = currentLang === 'fi-FI'
      ? 'Olet älykkään kotinäytön ytimekäs ääniavustaja. Vastaa suomeksi lyhyesti 1–2 lauseella ilman markdown-muotoilua.'
      : 'You are a concise smart home display voice assistant. Answer in 1 to 2 short spoken sentences with no markdown formatting.';

    var requestPromise;
    if (cfg.provider === 'openai') {
      requestPromise = fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer ' + cfg.apiKey
        },
        body: JSON.stringify({
          model: 'gpt-4o-mini',
          max_tokens: 120,
          messages: [
            { role: 'system', content: sysPrompt },
            { role: 'user', content: question }
          ]
        })
      }).then(function (res) {
        if (!res.ok) {
          throw new Error('OpenAI error ' + res.status);
        }
        return res.json();
      }).then(function (data) {
        var content = data && data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content;
        if (!content) {
          throw new Error('Empty AI response');
        }
        return stripMarkdown(content);
      });
    } else {
      var geminiUrl =
        'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=' +
        encodeURIComponent(cfg.apiKey);
      requestPromise = fetch(geminiUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: sysPrompt }] },
          contents: [{ parts: [{ text: question }] }]
        })
      }).then(function (res) {
        if (!res.ok) {
          throw new Error('Gemini error ' + res.status);
        }
        return res.json();
      }).then(function (data) {
        var text =
          data &&
          data.candidates &&
          data.candidates[0] &&
          data.candidates[0].content &&
          data.candidates[0].content.parts &&
          data.candidates[0].content.parts[0] &&
          data.candidates[0].content.parts[0].text;
        if (!text) {
          throw new Error('Empty Gemini response');
        }
        return stripMarkdown(text);
      });
    }

    requestPromise
      .then(function (answer) {
        setVoiceBanner('Heard: "' + question + '"', answer);
        speak(answer);
      })
      .catch(function (err) {
        var errMsg = currentLang === 'fi-FI'
          ? 'AI-vastaus epäonnistui. Tarkista API-avain ja yhteys.'
          : 'AI request failed. Check your API key and connection.';
        setVoiceBanner('Heard: "' + question + '"', errMsg + ' (' + err.message + ')');
        speak(errMsg);
      });
  }

  function handleVoiceCommand(rawText) {
    var text = String(rawText || '').trim();
    if (!text) {
      return;
    }
    var lower = text.toLowerCase();
    var isFi = currentLang === 'fi-FI';
    var heardLabel = 'Heard: "' + text + '"';

    // 1. Night / Dim / Bright / Normal UI Mode
    if (
      lower.indexOf('dim screen') !== -1 ||
      lower.indexOf('night mode') !== -1 ||
      lower.indexOf('dark mode') !== -1 ||
      lower.indexOf('yötila') !== -1 ||
      lower.indexOf('yotila') !== -1 ||
      lower.indexOf('himmennä') !== -1 ||
      lower.indexOf('himmenna') !== -1
    ) {
      setNightMode(true);
      var dimReply = isFi ? 'Yötila päällä. Näyttö himmennetty.' : 'Night mode enabled. Screen dimmed.';
      setVoiceBanner(heardLabel, dimReply);
      speak(dimReply);
      return;
    }

    if (
      lower.indexOf('bright mode') !== -1 ||
      lower.indexOf('normal mode') !== -1 ||
      lower.indexOf('brighten') !== -1 ||
      lower.indexOf('lights on') !== -1 ||
      lower.indexOf('kirkas') !== -1 ||
      lower.indexOf('normaali') !== -1
    ) {
      setNightMode(false);
      var brightReply = isFi ? 'Normaali kirkkaus palautettu.' : 'Normal brightness restored.';
      setVoiceBanner(heardLabel, brightReply);
      speak(brightReply);
      return;
    }

    // 2. Desk Focus Mode / Pomodoro
    if (
      lower.indexOf('focus mode') !== -1 ||
      lower.indexOf('pomodoro') !== -1 ||
      lower.indexOf('keskittymistila') !== -1
    ) {
      var turnOff = lower.indexOf('off') !== -1 || lower.indexOf('stop') !== -1 || lower.indexOf('pois') !== -1 || lower.indexOf('sulje') !== -1;
      setFocusMode(!turnOff);
      var focusReply = turnOff
        ? (isFi ? 'Keskittymistila pois päältä.' : 'Desk focus mode turned off.')
        : (isFi ? 'Keskittymistila päällä. Pomodoro 25 minuuttia valmiina.' : 'Desk focus mode on. 25 minute Pomodoro ready.');
      setVoiceBanner(heardLabel, focusReply);
      speak(focusReply);
      return;
    }

    // 3. Timer controls (EN & FI)
    var mentionsTimer = lower.indexOf('timer') !== -1 || lower.indexOf('ajastin') !== -1 || lower.indexOf('ajastimen') !== -1 || lower.indexOf('minute') !== -1 || lower.indexOf('minuutti') !== -1;
    if (mentionsTimer) {
      if (lower.indexOf('pause') !== -1 || lower.indexOf('stop') !== -1 || lower.indexOf('pysäytä') !== -1 || lower.indexOf('pysayta') !== -1 || lower.indexOf('tauko') !== -1) {
        pauseTimer();
        var pauseReply = isFi ? 'Ajastin pysäytetty.' : 'Timer paused.';
        setVoiceBanner(heardLabel, pauseReply);
        speak(pauseReply);
        return;
      }
      if (lower.indexOf('reset') !== -1 || lower.indexOf('nollaa') !== -1 || lower.indexOf('clear') !== -1) {
        resetTimer();
        var resetReply = isFi ? 'Ajastin nollattu.' : 'Timer reset.';
        setVoiceBanner(heardLabel, resetReply);
        speak(resetReply);
        return;
      }
      if (
        lower.indexOf('set') !== -1 ||
        lower.indexOf('aseta') !== -1 ||
        lower.indexOf('laita') !== -1 ||
        /\d/.test(lower)
      ) {
        var mins = extractMinutes(lower);
        if (mins && mins >= 1 && mins <= 180) {
          setCustomTimerMinutes(mins, true);
          var setReply = isFi
            ? 'Ajastin asetettu ' + mins + ' minuutiksi.'
            : 'Timer set for ' + mins + (mins === 1 ? ' minute.' : ' minutes.');
          setVoiceBanner(heardLabel, setReply);
          speak(setReply);
          return;
        }
      }
      if (lower.indexOf('start') !== -1 || lower.indexOf('resume') !== -1 || lower.indexOf('käynnistä') !== -1 || lower.indexOf('kaynnista') !== -1 || lower.indexOf('aloita') !== -1 || lower.indexOf('jatka') !== -1) {
        startOrResumeTimer();
        var startReply = isFi ? 'Ajastin käynnistetty.' : 'Timer started.';
        setVoiceBanner(heardLabel, startReply);
        speak(startReply);
        return;
      }
    }

    // 4. Quick Radio commands
    if (lower.indexOf('stop radio') !== -1 || lower.indexOf('pysäytä radio') !== -1 || lower.indexOf('sulje radio') !== -1) {
      stopRadio();
      var stopRadReply = isFi ? 'Radio pysäytetty.' : 'Radio stopped.';
      setVoiceBanner(heardLabel, stopRadReply);
      speak(stopRadReply);
      return;
    }
    if (lower.indexOf('radio suomi') !== -1) {
      triggerRadioByName('Yle Radio Suomi');
      var rsReply = isFi ? 'Soitetaan Yle Radio Suomi.' : 'Playing Yle Radio Suomi.';
      setVoiceBanner(heardLabel, rsReply);
      speak(rsReply);
      return;
    }
    if (lower.indexOf('radio rock') !== -1) {
      triggerRadioByName('Radio Rock');
      var rrReply = isFi ? 'Soitetaan Radio Rock.' : 'Playing Radio Rock.';
      setVoiceBanner(heardLabel, rrReply);
      speak(rrReply);
      return;
    }
    if (lower.indexOf('suomipop') !== -1) {
      triggerRadioByName('SuomiPop');
      var spReply = isFi ? 'Soitetaan SuomiPop.' : 'Playing SuomiPop.';
      setVoiceBanner(heardLabel, spReply);
      speak(spReply);
      return;
    }

    // 5. Launch Media Apps
    var appMatchers = [
      { keys: ['netflix'], name: 'Netflix' },
      { keys: ['youtube'], name: 'YouTube' },
      { keys: ['spotify'], name: 'Spotify' },
      { keys: ['yle areena', 'areena', 'yle'], name: 'Yle Areena' },
      { keys: ['mtv katsomo', 'katsomo', 'mtv'], name: 'MTV Katsomo' },
      { keys: ['disney+', 'disney plus', 'disney'], name: 'Disney+' }
    ];

    for (var a = 0; a < appMatchers.length; a++) {
      var matcher = appMatchers[a];
      for (var k = 0; k < matcher.keys.length; k++) {
        if (lower.indexOf(matcher.keys[k]) !== -1) {
          triggerTileByName(matcher.name);
          var launchReply = isFi ? 'Avataan ' + matcher.name + '.' : 'Opening ' + matcher.name + '.';
          setVoiceBanner(heardLabel, launchReply);
          speak(launchReply);
          return;
        }
      }
    }

    // 6. Optional AI Brain fallback
    askAiBrain(text);
  }

  voiceTestForm.addEventListener('submit', function (evt) {
    evt.preventDefault();
    var cmd = voiceTestInput.value.trim();
    if (!cmd) {
      return;
    }
    voiceTestInput.value = '';
    closeSettingsModal();
    handleVoiceCommand(cmd);
  });

  /* Web Speech API (webkitSpeechRecognition / SpeechRecognition) */
  var SpeechRecognitionCtor = window.SpeechRecognition || window.webkitSpeechRecognition || null;
  var recognition = null;
  var isListening = false;

  function setListeningUi(active) {
    isListening = active;
    voiceBarEl.classList.toggle('is-listening', active);
    voiceMicBtn.classList.toggle('is-listening', active);
    if (active) {
      voiceMicLabelEl.textContent = currentLang === 'fi-FI' ? 'Kuunnellaan…' : 'Listening…';
    } else {
      voiceMicLabelEl.textContent = currentLang === 'fi-FI' ? 'Puhu napauttamalla' : 'Tap to Speak';
    }
  }

  voiceMicBtn.addEventListener('click', function () {
    unlockAudio();
    if (!SpeechRecognitionCtor) {
      var unsupportedMsg = currentLang === 'fi-FI'
        ? 'Puheentunnistus ei ole tuettu tässä selaimessa. Käytä Asetukset → Testaa komentoa.'
        : 'Speech recognition unavailable here — try Settings → Test a Voice Command.';
      setVoiceBanner('Microphone unavailable', unsupportedMsg);
      return;
    }

    if (isListening && recognition) {
      try {
        recognition.stop();
      } catch (err) {
        // ignore
      }
      setListeningUi(false);
      return;
    }

    try {
      recognition = new SpeechRecognitionCtor();
      recognition.lang = currentLang;
      recognition.interimResults = true;
      recognition.continuous = false;
      recognition.maxAlternatives = 1;

      var finalTranscript = '';

      recognition.onstart = function () {
        setListeningUi(true);
        setVoiceBanner(
          currentLang === 'fi-FI' ? 'Kuunnellaan suomeksi…' : 'Listening in English…',
          currentLang === 'fi-FI' ? 'Sano komento…' : 'Say a command…'
        );
      };

      recognition.onresult = function (event) {
        var interim = '';
        for (var i = event.resultIndex; i < event.results.length; i++) {
          var transcript = event.results[i][0].transcript;
          if (event.results[i].isFinal) {
            finalTranscript += transcript;
          } else {
            interim += transcript;
          }
        }
        var shown = (finalTranscript || interim).trim();
        if (shown) {
          voiceHeardEl.textContent = 'Heard: "' + shown + '"';
        }
      };

      recognition.onerror = function (event) {
        setListeningUi(false);
        var errCode = event && event.error ? event.error : 'unknown';
        var msg = errCode === 'not-allowed' || errCode === 'service-not-allowed'
          ? (currentLang === 'fi-FI' ? 'Mikrofonilupa estetty.' : 'Microphone permission denied.')
          : (currentLang === 'fi-FI' ? 'En kuullut mitään. Kokeile uudelleen.' : 'Could not hear clearly. Tap to try again.');
        setVoiceBanner('Voice error (' + errCode + ')', msg);
      };

      recognition.onend = function () {
        setListeningUi(false);
        var cleaned = finalTranscript.trim();
        if (cleaned) {
          handleVoiceCommand(cleaned);
        }
      };

      recognition.start();
    } catch (err) {
      setListeningUi(false);
      setVoiceBanner('Voice error', 'Unable to start microphone.');
    }
  });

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
