const campTitle = document.querySelector("#camp-title");
const campPicker = document.querySelector("#camp-picker");
const campChoices = [...document.querySelectorAll(".camp-choice")];
const storyCn = document.querySelector("#story-cn");
const storyEn = document.querySelector("#story-en");
const readout = document.querySelector("#readout");
const primaryValue = document.querySelector("#primary-value");
const secondaryValue = document.querySelector("#secondary-value");
const hazelPortrait = document.querySelector("#hazel-portrait");
const komichiPortrait = document.querySelector("#komichi-portrait");
const suffixCopy = document.querySelector("#suffix-copy");
const extensionStorage = globalThis.chrome?.storage?.local;
const forceEasterPreview = !extensionStorage &&
  new URLSearchParams(location.search).get("easter") === "1";

// 保留旧函数中的命名，让城市查询逻辑和新界面解耦。
const campInfoElement = readout;
const campInfoValue = secondaryValue;
let clockTimer = null;
let cityLookupVersion = 0;
let activeInfoCamp = null;
let lastCityLookupMinute = null;
let currentCamp = "komichi";
let easterEggActive = false;
let campBeforeEasterEgg = null;

const EASTER_PREVIOUS_CAMP_KEY = "easterPreviousCamp";
const EASTER_SUFFIX_UNTIL_KEY = "easterSuffixUntil";

const CITY_CACHE_MAX_AGE = 30 * 24 * 60 * 60 * 1000;
const CITY_DATA_CACHE_KEY = "world-cities-15000-v2";
const CITY_DATA_URL = "https://raw.githubusercontent.com/joelacus/world-cities/main/world_cities_15000.json";
const CHINESE_NAME_CACHE_MAX_AGE = 180 * 24 * 60 * 60 * 1000;
const NOMINATIM_LAST_REQUEST_KEY = "nominatim-last-request-at";
const NOMINATIM_MIN_INTERVAL = 1100;

const sydneyTimeFormatter = new Intl.DateTimeFormat("zh-CN", {
  timeZone: "Australia/Sydney",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hourCycle: "h23"
});

// 用经度而不是法定时区判断：目标经线上的太阳时始终严格为 04:00。
// 城市只用于把经线换成更直观的地名；精确值以上方经度为准。
const meridianCities = [
  { country: "斐济", city: "苏瓦", longitude: 178.45 },
  { country: "新西兰", city: "惠灵顿", longitude: 174.78 },
  { country: "汤加", city: "努库阿洛法", longitude: -175.2 },
  { country: "萨摩亚", city: "阿皮亚", longitude: -171.75 },
  { country: "新喀里多尼亚", city: "努美阿", longitude: 166.46 },
  { country: "密克罗尼西亚", city: "波纳佩", longitude: 158.21 },
  { country: "澳大利亚", city: "悉尼", longitude: 151.21 },
  { country: "澳大利亚", city: "墨尔本", longitude: 144.96 },
  { country: "日本", city: "东京", longitude: 139.69 },
  { country: "日本", city: "大阪", longitude: 135.5 },
  { country: "日本", city: "福冈", longitude: 130.4 },
  { country: "韩国", city: "首尔", longitude: 126.98 },
  { country: "中国", city: "上海", longitude: 121.47 },
  { country: "中国", city: "香港", longitude: 114.17 },
  { country: "印度尼西亚", city: "雅加达", longitude: 106.83 },
  { country: "泰国", city: "曼谷", longitude: 100.5 },
  { country: "缅甸", city: "仰光", longitude: 96.2 },
  { country: "孟加拉国", city: "达卡", longitude: 90.41 },
  { country: "尼泊尔", city: "加德满都", longitude: 85.32 },
  { country: "印度", city: "金奈", longitude: 80.27 },
  { country: "印度", city: "新德里", longitude: 77.21 },
  { country: "印度", city: "孟买", longitude: 72.88 },
  { country: "阿富汗", city: "喀布尔", longitude: 69.17 },
  { country: "俄罗斯", city: "叶卡捷琳堡", longitude: 60.6 },
  { country: "阿联酋", city: "迪拜", longitude: 55.27 },
  { country: "伊朗", city: "德黑兰", longitude: 51.39 },
  { country: "沙特阿拉伯", city: "利雅得", longitude: 46.71 },
  { country: "格鲁吉亚", city: "第比利斯", longitude: 44.79 },
  { country: "沙特阿拉伯", city: "麦加", longitude: 39.83 },
  { country: "肯尼亚", city: "内罗毕", longitude: 36.82 },
  { country: "埃及", city: "开罗", longitude: 31.24 },
  { country: "土耳其", city: "伊斯坦布尔", longitude: 28.98 },
  { country: "芬兰", city: "赫尔辛基", longitude: 24.94 },
  { country: "南非", city: "开普敦", longitude: 18.42 },
  { country: "意大利", city: "罗马", longitude: 12.5 },
  { country: "瑞士", city: "苏黎世", longitude: 8.54 },
  { country: "法国", city: "巴黎", longitude: 2.35 },
  { country: "西班牙", city: "马德里", longitude: -3.7 },
  { country: "葡萄牙", city: "里斯本", longitude: -9.14 },
  { country: "塞内加尔", city: "达喀尔", longitude: -17.47 },
  { country: "冰岛", city: "雷克雅未克", longitude: -21.94 },
  { country: "葡萄牙", city: "蓬塔德尔加达", longitude: -25.67 },
  { country: "巴西", city: "福塔莱萨", longitude: -38.52 },
  { country: "巴西", city: "里约热内卢", longitude: -43.17 },
  { country: "巴西", city: "圣保罗", longitude: -46.63 },
  { country: "阿根廷", city: "布宜诺斯艾利斯", longitude: -58.38 },
  { country: "加拿大", city: "哈利法克斯", longitude: -63.58 },
  { country: "波多黎各", city: "圣胡安", longitude: -66.11 },
  { country: "美国", city: "波士顿", longitude: -71.06 },
  { country: "美国", city: "纽约", longitude: -74.01 },
  { country: "美国", city: "迈阿密", longitude: -80.19 },
  { country: "古巴", city: "哈瓦那", longitude: -82.37 },
  { country: "墨西哥", city: "梅里达", longitude: -89.62 },
  { country: "美国", city: "新奥尔良", longitude: -90.07 },
  { country: "墨西哥", city: "墨西哥城", longitude: -99.13 },
  { country: "墨西哥", city: "蒙特雷", longitude: -100.32 },
  { country: "墨西哥", city: "圣路易斯波托西", longitude: -100.98 },
  { country: "美国", city: "奥斯汀", longitude: -97.74 },
  { country: "墨西哥", city: "瓜达拉哈拉", longitude: -103.35 },
  { country: "美国", city: "丹佛", longitude: -104.99 },
  { country: "美国", city: "菲尼克斯", longitude: -112.07 },
  { country: "美国", city: "洛杉矶", longitude: -118.24 },
  { country: "墨西哥", city: "蒂华纳", longitude: -117.04 },
  { country: "加拿大", city: "温哥华", longitude: -123.12 },
  { country: "加拿大", city: "怀特霍斯", longitude: -135.06 },
  { country: "美国", city: "安克雷奇", longitude: -149.9 },
  { country: "美国", city: "檀香山", longitude: -157.86 }
];

const camps = {
  hazel: {
    name: "灰泽满 Hazel",
    suffix: "-",
    storyCn: "你那边几点",
    storyEn: "What Time Is It There?"
  },
  komichi: {
    name: "四时小路 Komichi",
    suffix: "+",
    storyCn: "我这里刚好四点",
    storyEn: "It's Exactly Four O'Clock Here."
  }
};

function getFourOClockMeridian(date) {
  const utcMinutes =
    date.getUTCHours() * 60 +
    date.getUTCMinutes() +
    date.getUTCSeconds() / 60 +
    date.getUTCMilliseconds() / 60000;
  const rawLongitude = (4 * 60 - utcMinutes) * 0.25;
  const longitude = ((rawLongitude + 180) % 360 + 360) % 360 - 180;

  return { longitude, city: findNearestCity(longitude, meridianCities) };
}

function findNearestCity(longitude, cities) {
  return cities.reduce((nearest, candidate) => {
    const difference = Math.abs(
      ((candidate.longitude - longitude + 540) % 360) - 180
    );
    return difference < nearest.difference
      ? { ...candidate, difference }
      : nearest;
  }, { ...cities[0], difference: Infinity });
}

function normalizeLongitude(longitude) {
  return ((longitude + 180) % 360 + 360) % 360 - 180;
}

async function readCityCache(key) {
  const extensionStorage = globalThis.chrome?.storage?.local;
  if (extensionStorage) return (await extensionStorage.get(key))[key];

  try {
    return JSON.parse(localStorage.getItem(key));
  } catch {
    return null;
  }
}

async function writeCityCache(key, value) {
  const extensionStorage = globalThis.chrome?.storage?.local;
  if (extensionStorage) {
    await extensionStorage.set({ [key]: value });
    return;
  }

  localStorage.setItem(key, JSON.stringify(value));
}

async function getOnlineMeridianCity(longitude) {
  const cached = await readCityCache(CITY_DATA_CACHE_KEY);

  if (cached?.savedAt > Date.now() - CITY_CACHE_MAX_AGE && cached.cities?.length) {
    return { ...findNearestCity(longitude, cached.cities), source: "cache" };
  }

  const response = await fetch(CITY_DATA_URL);

  if (!response.ok) throw new Error(`城市数据下载失败：${response.status}`);

  const data = await response.json();
  const cities = data
    .filter((item) => item.name && Number.isFinite(Number(item.lng)))
    .map((item) => ({
      country: item.country,
      city: item.name,
      latitude: Number(item.lat),
      longitude: Number(item.lng)
    }));

  if (!cities.length) throw new Error("下载的城市数据为空");

  try {
    await writeCityCache(CITY_DATA_CACHE_KEY, { savedAt: Date.now(), cities });
  } catch (error) {
    // 缓存空间不足不影响本次结果，下一次打开时会重新下载。
    console.warn("城市数据缓存失败：", error);
  }
  return { ...findNearestCity(longitude, cities), source: "network" };
}

function formatCity(city, online = false) {
  if (online) return city.country ? `${city.country} · ${city.city}` : city.city;
  return `${city.country} · ${city.city}`;
}

function cleanChineseName(name) {
  return name?.split(";")[0]?.trim() || "";
}

async function getChineseCityName(city) {
  if (!Number.isFinite(city.latitude) || !Number.isFinite(city.longitude)) return null;

  const cacheKey = `city-zh-${city.country}-${city.city}`;
  const cached = await readCityCache(cacheKey);
  if (cached?.savedAt > Date.now() - CHINESE_NAME_CACHE_MAX_AGE) {
    return { ...cached, source: "cache" };
  }

  // 公共 Nominatim 限制为每秒最多一次。过于频繁时直接保留原名，
  // 不排队、不创建额外定时器，也不会产生悬挂请求。
  const lastRequestAt = Number(await readCityCache(NOMINATIM_LAST_REQUEST_KEY)) || 0;
  if (Date.now() - lastRequestAt < NOMINATIM_MIN_INTERVAL) return null;
  await writeCityCache(NOMINATIM_LAST_REQUEST_KEY, Date.now());

  const params = new URLSearchParams({
    format: "jsonv2",
    lat: String(city.latitude),
    lon: String(city.longitude),
    zoom: "10",
    addressdetails: "1",
    namedetails: "1",
    "accept-language": "zh-CN,zh,en"
  });
  const response = await fetch(`https://nominatim.openstreetmap.org/reverse?${params}`);
  if (!response.ok) throw new Error(`中文地名查询失败：${response.status}`);

  const data = await response.json();
  const names = data.namedetails || {};
  const address = data.address || {};
  const chineseCity = cleanChineseName(
    names["name:zh-Hans"] || names["name:zh-CN"] || names["name:zh"]
  );
  const chineseCountry = cleanChineseName(address.country);
  const localized = {
    savedAt: Date.now(),
    country: chineseCountry || city.country,
    city: chineseCity || city.city,
    originalCity: city.city
  };

  try {
    await writeCityCache(cacheKey, localized);
  } catch (error) {
    console.warn("中文地名缓存失败：", error);
  }
  return { ...localized, source: "network" };
}

function formatLocalizedCity(city) {
  return city.country ? `${city.country} · ${city.city}` : city.city;
}

function showCityLabel(text) {
  const parts = text.split(" · ");
  if (parts.length !== 2) {
    campInfoValue.textContent = text;
    return;
  }

  const separator = document.createElement("span");
  separator.className = "city-separator";
  separator.textContent = "·";
  campInfoValue.replaceChildren(
    document.createTextNode(parts[0]),
    separator,
    document.createTextNode(parts[1])
  );
}

function showKomichiLongitude(longitude) {
  const direction = longitude >= 0 ? "E" : "W";
  const degree = document.createElement("span");
  degree.className = "longitude-degree";
  degree.textContent = `°${direction}`;

  primaryValue.replaceChildren(
    document.createTextNode(Math.abs(longitude).toFixed(2)),
    degree
  );
}

function showCampTitle(campKey, camp) {
  if (campKey !== "komichi") {
    campTitle.textContent = camp.name;
    return;
  }

  const chineseName = document.createElement("span");
  const englishName = document.createElement("span");
  chineseName.className = "camp-name-cn";
  chineseName.textContent = "四时小路";
  englishName.className = "camp-name-en";
  englishName.textContent = "Komichi";
  campTitle.replaceChildren(
    chineseName,
    document.createTextNode(" "),
    englishName
  );
}

function getSydneyClock(date) {
  const values = Object.fromEntries(
    sydneyTimeFormatter
      .formatToParts(date)
      .filter((part) => part.type !== "literal")
      .map((part) => [part.type, part.value])
  );

  if (forceEasterPreview) {
    values.hour = "04";
    values.minute = "00";
  }

  return values;
}

function showEasterTitle() {
  const hazelName = document.createElement("span");
  const link = document.createElement("span");
  const komichiName = document.createElement("span");
  const komichiChineseName = document.createElement("span");
  const komichiEnglishName = document.createElement("span");

  hazelName.className = "easter-name-hazel";
  hazelName.textContent = "灰泽满 Hazel";
  link.className = "easter-name-link";
  link.setAttribute("aria-hidden", "true");
  komichiName.className = "easter-name-komichi";
  komichiChineseName.className = "easter-name-komichi-cn";
  komichiChineseName.textContent = "四时小路";
  komichiEnglishName.className = "easter-name-komichi-en";
  komichiEnglishName.textContent = "Komichi";
  komichiName.replaceChildren(
    komichiChineseName,
    document.createTextNode(" "),
    komichiEnglishName
  );
  campTitle.replaceChildren(hazelName, link, komichiName);
}

function showEasterTime(clock) {
  const hour = document.createElement("span");
  const second = document.createElement("span");

  hour.className = "easter-time-hour";
  hour.textContent = clock.hour;
  second.className = "easter-time-second";
  second.textContent = clock.second;
  primaryValue.replaceChildren(
    hour,
    document.createTextNode(`:${clock.minute}:`),
    second
  );
}

function getEasterMinuteEnd(date) {
  return date.getTime() + (60 - date.getSeconds()) * 1000 - date.getMilliseconds();
}

async function saveEasterSuffixState(selectedCamp, date) {
  const state = {
    [EASTER_PREVIOUS_CAMP_KEY]: selectedCamp,
    [EASTER_SUFFIX_UNTIL_KEY]: getEasterMinuteEnd(date)
  };

  if (extensionStorage) {
    await extensionStorage.set(state);
    return;
  }

  Object.entries(state).forEach(([key, value]) => {
    localStorage.setItem(key, String(value));
  });
}

async function clearEasterSuffixState() {
  if (extensionStorage) {
    await extensionStorage.remove([
      EASTER_PREVIOUS_CAMP_KEY,
      EASTER_SUFFIX_UNTIL_KEY
    ]);
    return;
  }

  localStorage.removeItem(EASTER_PREVIOUS_CAMP_KEY);
  localStorage.removeItem(EASTER_SUFFIX_UNTIL_KEY);
}

function enterEasterEgg(selectedCamp, date) {
  if (!easterEggActive) {
    campBeforeEasterEgg = selectedCamp;
    void saveEasterSuffixState(selectedCamp, date);
  }

  easterEggActive = true;
  document.body.dataset.easterEgg = "true";
  hazelPortrait.hidden = true;
  komichiPortrait.hidden = true;
  storyCn.textContent = "你那边几点？";
  storyEn.textContent = "我在悉尼。";
  showEasterTitle();
  secondaryValue.textContent = "What Time Is It There? — I'm in Sydney.";
  campInfoElement.title = "悉尼当地时间 04:00：灰泽满与四时小路的时间彩蛋";
  suffixCopy.textContent = "发送时自动添加 ±";
}

function exitEasterEgg(selectedCamp) {
  const restoredCamp = camps[campBeforeEasterEgg]
    ? campBeforeEasterEgg
    : selectedCamp;
  const camp = camps[restoredCamp];
  easterEggActive = false;
  campBeforeEasterEgg = null;
  delete document.body.dataset.easterEgg;
  hazelPortrait.hidden = restoredCamp !== "hazel";
  komichiPortrait.hidden = restoredCamp !== "komichi";
  storyCn.textContent = camp.storyCn;
  storyEn.textContent = camp.storyEn;
  showCampTitle(restoredCamp, camp);
  suffixCopy.textContent = `发送时自动添加 ${camp.suffix}`;
  void clearEasterSuffixState();
}

async function showOnlineMeridianCity(longitude, lookupVersion) {
  try {
    const city = await getOnlineMeridianCity(longitude);
    if (lookupVersion !== cityLookupVersion) return;

    showCityLabel(formatCity(city, true));
    campInfoElement.title = "城市数据：GeoNames / joelacus world-cities；中文名：OpenStreetMap Nominatim";

    const localized = await getChineseCityName(city);
    if (!localized || lookupVersion !== cityLookupVersion) return;

    showCityLabel(formatLocalizedCity(localized));
    campInfoElement.title = localized.city !== localized.originalCity
      ? `原名：${localized.originalCity}；城市数据：GeoNames / OpenStreetMap`
      : "城市数据：GeoNames / OpenStreetMap";
  } catch (error) {
    console.warn("在线城市或中文名查询失败，继续使用已有结果：", error);
  }
}

function updateCampInfo(selectedCamp) {
  const now = new Date();
  const sydneyClock = getSydneyClock(now);
  const campChanged = selectedCamp !== activeInfoCamp;

  if (campChanged) {
    activeInfoCamp = selectedCamp;
    lastCityLookupMinute = null;
    cityLookupVersion++;
  }

  const isEasterTime = sydneyClock.hour === "04" && sydneyClock.minute === "00";
  if (isEasterTime) {
    if (!easterEggActive) enterEasterEgg(selectedCamp, now);
    showEasterTime(sydneyClock);
    return;
  }

  if (easterEggActive) exitEasterEgg(selectedCamp);

  if (selectedCamp === "hazel") {
    campInfoElement.removeAttribute("title");
    primaryValue.textContent = sydneyTimeFormatter.format(now);
    showCityLabel("澳大利亚 · 悉尼");
    return;
  }

  if (selectedCamp === "komichi") {
    const { longitude, city } = getFourOClockMeridian(now);
    const currentMinute = Math.floor(now.getTime() / 60000);
    showKomichiLongitude(longitude);

    // 经度高频刷新，但城市数据最多每分钟重新匹配一次。
    if (lastCityLookupMinute !== currentMinute) {
      lastCityLookupMinute = currentMinute;
      const lookupVersion = ++cityLookupVersion;
      showCityLabel(formatCity(city));
      void showOnlineMeridianCity(longitude, lookupVersion);
    }
    return;
  }
}

function scheduleCampInfoUpdate(selectedCamp) {
  window.clearTimeout(clockTimer);
  updateCampInfo(selectedCamp);

  // 四时小路高频刷新经度；灰泽满对齐到下一秒更新时钟。
  const delayUntilNextUpdate = selectedCamp === "komichi"
    ? 200
    : 1000 - (Date.now() % 1000) + 20;
  clockTimer = window.setTimeout(() => {
    scheduleCampInfoUpdate(selectedCamp);
  }, delayUntilNextUpdate);
}

function render(selectedCamp) {
  currentCamp = camps[selectedCamp] ? selectedCamp : "komichi";
  const camp = camps[currentCamp];

  document.body.dataset.camp = currentCamp;
  document.title = camp.name;
  hazelPortrait.hidden = easterEggActive || currentCamp !== "hazel";
  komichiPortrait.hidden = easterEggActive || currentCamp !== "komichi";
  if (!easterEggActive) showCampTitle(currentCamp, camp);
  campChoices.forEach((choice) => {
    choice.setAttribute("aria-selected", String(choice.dataset.camp === currentCamp));
  });
  if (!easterEggActive) {
    storyCn.textContent = camp.storyCn;
    storyEn.textContent = camp.storyEn;
  }
  suffixCopy.textContent = `发送时自动添加 ${easterEggActive ? "±" : camp.suffix}`;
  scheduleCampInfoUpdate(currentCamp);
}

async function saveCamp(selectedCamp) {
  if (extensionStorage) {
    await extensionStorage.set({ selectedCamp });

    const bilibiliTabs = await chrome.tabs.query({
      url: ["*://*.bilibili.com/*"]
    });

    await Promise.allSettled(
      bilibiliTabs
        .filter((tab) => Number.isInteger(tab.id))
        .map((tab) => chrome.scripting.executeScript({
          target: { tabId: tab.id },
          files: ["content.js"]
        }))
    );
    return;
  }

  localStorage.setItem("selectedCamp", selectedCamp);
}

function beginTitleEdit() {
  if (easterEggActive) return;
  campTitle.hidden = true;
  campPicker.hidden = false;
  const activeChoice = campChoices.find((choice) => choice.dataset.camp === currentCamp);
  activeChoice?.focus();
}

function endTitleEdit({ restoreFocus = false } = {}) {
  campPicker.hidden = true;
  campTitle.hidden = false;
  if (restoreFocus) campTitle.focus();
}

campTitle.addEventListener("click", beginTitleEdit);
campTitle.addEventListener("keydown", (event) => {
  if (event.key === "Enter" || event.key === " ") {
    event.preventDefault();
    beginTitleEdit();
  }
});

campChoices.forEach((choice) => {
  choice.addEventListener("click", async () => {
    render(choice.dataset.camp);
    endTitleEdit();
    await saveCamp(currentCamp);
  });
});

campPicker.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    endTitleEdit({ restoreFocus: true });
    return;
  }

  if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
    event.preventDefault();
    const focusedIndex = campChoices.indexOf(document.activeElement);
    const direction = event.key === "ArrowRight" ? 1 : -1;
    const nextIndex = (focusedIndex + direction + campChoices.length) % campChoices.length;
    campChoices[nextIndex].focus();
  }
});

document.addEventListener("pointerdown", (event) => {
  if (!campPicker.hidden && !campPicker.contains(event.target) && event.target !== campTitle) {
    endTitleEdit();
  }
});

if (globalThis.chrome?.storage?.onChanged) {
  chrome.storage.onChanged.addListener((changes, areaName) => {
    const nextCamp = changes.selectedCamp?.newValue;
    if (areaName === "local" && camps[nextCamp] && nextCamp !== currentCamp) {
      render(nextCamp);
    }
  });
}

async function loadCamp() {
  let selectedCamp;
  if (extensionStorage) {
    ({ selectedCamp } = await extensionStorage.get({ selectedCamp: "komichi" }));
  } else {
    selectedCamp = localStorage.getItem("selectedCamp") || "komichi";
  }

  const initialCamp = camps[selectedCamp] ? selectedCamp : "komichi";
  render(initialCamp);
  if (initialCamp !== selectedCamp) await saveCamp(initialCamp);
}

void loadCamp();
