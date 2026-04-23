const cityInput = document.getElementById("cityInput");
const searchBtn = document.getElementById("searchBtn");

const messageBox = document.getElementById("messageBox");
const loadingBox = document.getElementById("loadingBox");
const currentWeather = document.getElementById("currentWeather");
const forecastSection = document.getElementById("forecastSection");
const forecastGrid = document.getElementById("forecastGrid");

const locationText = document.getElementById("locationText");
const temperatureText = document.getElementById("temperatureText");
const descriptionText = document.getElementById("descriptionText");
const weatherEmoji = document.getElementById("weatherEmoji");
const feelsLikeText = document.getElementById("feelsLikeText");
const windText = document.getElementById("windText");
const humidityText = document.getElementById("humidityText");
const minMaxText = document.getElementById("minMaxText");

function showMessage(text) {
  messageBox.textContent = text;
  messageBox.classList.remove("hidden");
}

function hideMessage() {
  messageBox.classList.add("hidden");
  messageBox.textContent = "";
}

function showLoading() {
  loadingBox.classList.remove("hidden");
}

function hideLoading() {
  loadingBox.classList.add("hidden");
}

function getWeatherDescription(code) {
  const map = {
    0: "Klarer Himmel",
    1: "Überwiegend klar",
    2: "Teilweise bewölkt",
    3: "Bewölkt",
    45: "Neblig",
    48: "Raureif-Nebel",
    51: "Leichter Nieselregen",
    53: "Mäßiger Nieselregen",
    55: "Starker Nieselregen",
    61: "Leichter Regen",
    63: "Mäßiger Regen",
    65: "Starker Regen",
    66: "Leichter gefrierender Regen",
    67: "Starker gefrierender Regen",
    71: "Leichter Schneefall",
    73: "Mäßiger Schneefall",
    75: "Starker Schneefall",
    77: "Schneegriesel",
    80: "Leichte Regenschauer",
    81: "Mäßige Regenschauer",
    82: "Heftige Regenschauer",
    85: "Leichte Schneeschauer",
    86: "Starke Schneeschauer",
    95: "Gewitter",
    96: "Gewitter mit leichtem Hagel",
    99: "Gewitter mit starkem Hagel"
  };

  return map[code] || "Unbekanntes Wetter";
}

function getWeatherEmoji(code, isDay = true) {
  if (code === 0) return isDay ? "☀️" : "🌙";
  if ([1, 2].includes(code)) return isDay ? "🌤️" : "☁️";
  if (code === 3) return "☁️";
  if ([45, 48].includes(code)) return "🌫️";
  if ([51, 53, 55, 61, 63, 65, 80, 81, 82].includes(code)) return "🌧️";
  if ([66, 67, 95, 96, 99].includes(code)) return "⛈️";
  if ([71, 73, 75, 77, 85, 86].includes(code)) return "❄️";
  return "🌤️";
}

function getWeatherTheme(code, isDay = true) {
  if (!isDay) return "weather-night";
  if (code === 0 || code === 1) return "weather-sunny";
  if ([2, 3, 45, 48].includes(code)) return "weather-cloudy";
  if (
    [51, 53, 55, 61, 63, 65, 66, 67, 80, 81, 82, 95, 96, 99].includes(code)
  ) {
    return "weather-rainy";
  }
  return "weather-default";
}

function applyTheme(themeClass) {
  document.body.className = "";
  document.body.classList.add(themeClass);
}

function formatDayLabel(dateString, index) {
  if (index === 0) return "Heute";
  if (index === 1) return "Morgen";

  const date = new Date(dateString);
  return date.toLocaleDateString("de-DE", { weekday: "long" });
}

function createForecastCard(dayLabel, code, max, min) {
  const card = document.createElement("div");
  card.className = "forecast-card";

  const desc = getWeatherDescription(code);
  const emoji = getWeatherEmoji(code, true);

  card.innerHTML = `
    <p class="forecast-day">${dayLabel}</p>
    <div class="forecast-emoji">${emoji}</div>
    <div class="forecast-temp">${Math.round(max)}° / ${Math.round(min)}°</div>
    <div class="forecast-desc">${desc}</div>
  `;

  return card;
}

async function geocodeCity(city) {
  const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=de&format=json`;
  const response = await fetch(url);

  if (!response.ok) {
    throw new Error("Geocoding fehlgeschlagen.");
  }

  const data = await response.json();

  if (!data.results || data.results.length === 0) {
    throw new Error("Stadt nicht gefunden.");
  }

  return data.results[0];
}

async function fetchWeather(lat, lon) {
  const url =
    `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}` +
    `&current=temperature_2m,relative_humidity_2m,apparent_temperature,is_day,weather_code,wind_speed_10m` +
    `&daily=weather_code,temperature_2m_max,temperature_2m_min` +
    `&timezone=auto`;

  const response = await fetch(url);

  if (!response.ok) {
    throw new Error("Wetterdaten konnten nicht geladen werden.");
  }

  return response.json();
}

function renderWeather(place, weatherData) {
  const current = weatherData.current;
  const daily = weatherData.daily;

  const weatherCode = current.weather_code;
  const isDay = current.is_day === 1;

  locationText.textContent = `${place.name}${place.country ? ", " + place.country : ""}`;
  temperatureText.textContent = `${Math.round(current.temperature_2m)}°C`;
  descriptionText.textContent = getWeatherDescription(weatherCode);
  weatherEmoji.textContent = getWeatherEmoji(weatherCode, isDay);
  feelsLikeText.textContent = `${Math.round(current.apparent_temperature)}°C`;
  windText.textContent = `${Math.round(current.wind_speed_10m)} km/h`;
  humidityText.textContent = `${Math.round(current.relative_humidity_2m)}%`;
  minMaxText.textContent = `${Math.round(daily.temperature_2m_max[0])}° / ${Math.round(daily.temperature_2m_min[0])}°`;

  applyTheme(getWeatherTheme(weatherCode, isDay));

  forecastGrid.innerHTML = "";

  for (let i = 0; i < 3; i++) {
    const card = createForecastCard(
      formatDayLabel(daily.time[i], i),
      daily.weather_code[i],
      daily.temperature_2m_max[i],
      daily.temperature_2m_min[i]
    );
    forecastGrid.appendChild(card);
  }

  currentWeather.classList.remove("hidden");
  forecastSection.classList.remove("hidden");
}

async function searchWeather() {
  const city = cityInput.value.trim();

  if (!city) {
    showMessage("Bitte gib eine Stadt ein.");
    return;
  }

  hideMessage();
  showLoading();
  currentWeather.classList.add("hidden");
  forecastSection.classList.add("hidden");

  try {
    const place = await geocodeCity(city);
    const weatherData = await fetchWeather(place.latitude, place.longitude);
    renderWeather(place, weatherData);
  } catch (error) {
    showMessage(error.message || "Etwas ist schiefgelaufen.");
  } finally {
    hideLoading();
  }
}

searchBtn.addEventListener("click", searchWeather);

cityInput.addEventListener("keydown", function (event) {
  if (event.key === "Enter") {
    searchWeather();
  }
});

// Start mit Duisburg
window.addEventListener("load", function () {
  cityInput.value = "Duisburg";
  searchWeather();
});