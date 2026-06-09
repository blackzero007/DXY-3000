const express = require('express');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

const DATA_FILE = path.join(__dirname, 'data.json');
const SUTRAS_FILE = path.join(__dirname, 'sutras.json');

let sutras = [];

let data = {
  totalMerits: 0,
  todayMerits: 0,
  lastResetDate: new Date().toDateString(),
  rankings: [],
  userCheckins: {},
  userSkins: {},
  shopItems: [],
  userInventory: {},
  userExchangeRecords: {},
  userEquipment: {},
  userAchievements: {},
  userStats: {}
};

function loadData() {
  try {
    if (fs.existsSync(DATA_FILE)) {
      const raw = fs.readFileSync(DATA_FILE, 'utf8');
      data = JSON.parse(raw);
    }
  } catch (e) {
    console.error('加载数据失败:', e);
  }
  
  if (!data.userCheckins) {
    data.userCheckins = {};
  }
  if (typeof data.totalMerits === 'undefined') {
    data.totalMerits = 0;
  }
  if (typeof data.todayMerits === 'undefined') {
    data.todayMerits = 0;
  }
  if (!data.lastResetDate) {
    data.lastResetDate = new Date().toDateString();
  }
  if (!data.rankings) {
    data.rankings = [];
  }
  if (!data.userSkins) {
    data.userSkins = {};
  }
  if (!data.shopItems) {
    data.shopItems = [];
  }
  if (!data.userInventory) {
    data.userInventory = {};
  }
  if (!data.userExchangeRecords) {
    data.userExchangeRecords = {};
  }
  if (!data.userEquipment) {
    data.userEquipment = {};
  }
  if (!data.userAchievements) {
    data.userAchievements = {};
  }
  if (!data.userStats) {
    data.userStats = {};
  }
  initShopItems();
}

function saveData() {
  try {
    fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));
  } catch (e) {
    console.error('保存数据失败:', e);
  }
}

function checkDailyReset() {
  const today = new Date().toDateString();
  if (data.lastResetDate !== today) {
    data.todayMerits = 0;
    data.rankings = [];
    data.lastResetDate = today;
    saveData();
  }
}

function generateUserId() {
  return 'user_' + Math.random().toString(36).substr(2, 9);
}

function loadSutras() {
  try {
    if (fs.existsSync(SUTRAS_FILE)) {
      const raw = fs.readFileSync(SUTRAS_FILE, 'utf8');
      const sutraData = JSON.parse(raw);
      sutras = sutraData.sutras || [];
    }
  } catch (e) {
    console.error('加载经文数据失败:', e);
  }
}

function getRandomSutra() {
  if (sutras.length === 0) return null;
  const idx = Math.floor(Math.random() * sutras.length);
  return sutras[idx];
}

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

app.get('/api/stats', (req, res) => {
  checkDailyReset();
  res.json({
    totalMerits: data.totalMerits,
    todayMerits: data.todayMerits
  });
});

app.post('/api/knock', (req, res) => {
  checkDailyReset();
  
  const { userId, username, combo } = req.body;
  const uid = userId || generateUserId();
  
  data.totalMerits += 1;
  data.todayMerits += 1;
  
  let userRank = data.rankings.find(r => r.userId === uid);
  if (!userRank) {
    userRank = {
      userId: uid,
      username: username || '匿名修士',
      merits: 0
    };
    data.rankings.push(userRank);
  }
  userRank.merits += 1;
  if (username && userRank.username === '匿名修士') {
    userRank.username = username;
  }
  
  data.rankings.sort((a, b) => b.merits - a.merits);
  data.rankings = data.rankings.slice(0, 100);
  
  const stats = getUserStats(uid);
  stats.totalKnocks += 1;
  
  const now = new Date();
  const hour = now.getHours();
  if (hour >= 0 && hour < 5) {
    stats.nightKnock = true;
  }
  if (hour >= 5 && hour < 7) {
    stats.earlyKnock = true;
  }
  
  if (combo && combo > stats.maxCombo) {
    stats.maxCombo = combo;
  }
  
  const newlyUnlocked = checkAchievements(uid, stats);
  
  saveData();
  
  res.json({
    success: true,
    userId: uid,
    totalMerits: data.totalMerits,
    todayMerits: data.todayMerits,
    userMerits: userRank.merits,
    rank: data.rankings.findIndex(r => r.userId === uid) + 1,
    newlyUnlockedAchievements: newlyUnlocked
  });
});

app.get('/api/ranking', (req, res) => {
  checkDailyReset();
  const top10 = data.rankings.slice(0, 10).map((r, i) => ({
    rank: i + 1,
    username: r.username,
    merits: r.merits
  }));
  res.json({
    ranking: top10,
    todayTotal: data.todayMerits
  });
});

function getDateString(date) {
  const d = date || new Date();
  return d.toISOString().split('T')[0];
}

function getMonthCalendar(year, month) {
  const firstDay = new Date(year, month, 1);
  const lastDay = new Date(year, month + 1, 0);
  const daysInMonth = lastDay.getDate();
  const startDayOfWeek = firstDay.getDay();
  
  return {
    year,
    month,
    daysInMonth,
    startDayOfWeek
  };
}

function calculateStreak(checkinDates, todayStr) {
  if (!checkinDates || checkinDates.length === 0) {
    return 0;
  }
  
  const sorted = [...checkinDates].sort().reverse();
  const today = new Date(todayStr);
  let streak = 0;
  
  for (let i = 0; i < sorted.length; i++) {
    const checkDate = new Date(sorted[i]);
    const expectedDate = new Date(today);
    expectedDate.setDate(today.getDate() - i);
    const expectedStr = getDateString(expectedDate);
    
    if (sorted[i] === expectedStr) {
      streak++;
    } else {
      break;
    }
  }
  
  return streak;
}

app.get('/api/checkin/status', (req, res) => {
  const { userId } = req.query;
  
  if (!userId) {
    return res.json({
      success: false,
      message: '缺少用户ID'
    });
  }
  
  const todayStr = getDateString();
  const userCheckin = data.userCheckins[userId] || { dates: [], streak: 0 };
  const hasCheckedInToday = userCheckin.dates.includes(todayStr);
  const streak = calculateStreak(userCheckin.dates, todayStr);
  
  const now = new Date();
  const calendar = getMonthCalendar(now.getFullYear(), now.getMonth());
  
  const checkinMap = {};
  userCheckin.dates.forEach(date => {
    checkinMap[date] = true;
  });
  
  res.json({
    success: true,
    hasCheckedInToday,
    streak,
    calendar,
    checkinMap,
    totalCheckins: userCheckin.dates.length
  });
});

app.post('/api/checkin', (req, res) => {
  const { userId, username } = req.body;
  
  if (!userId) {
    return res.json({
      success: false,
      message: '缺少用户ID'
    });
  }
  
  const todayStr = getDateString();
  let userCheckin = data.userCheckins[userId];
  
  if (!userCheckin) {
    userCheckin = {
      dates: [],
      lastBonus7Day: null
    };
    data.userCheckins[userId] = userCheckin;
  }
  
  if (userCheckin.dates.includes(todayStr)) {
    return res.json({
      success: false,
      message: '今日已签到'
    });
  }
  
  const baseReward = Math.floor(Math.random() * 16) + 5;
  let bonusReward = 0;
  let bonus7Day = false;
  
  userCheckin.dates.push(todayStr);
  
  const streak = calculateStreak(userCheckin.dates, todayStr);
  
  if (streak > 0 && streak % 7 === 0 && userCheckin.lastBonus7Day !== todayStr) {
    bonusReward = 50;
    bonus7Day = true;
    userCheckin.lastBonus7Day = todayStr;
  }
  
  const totalReward = baseReward + bonusReward;
  
  data.totalMerits += totalReward;
  data.todayMerits += totalReward;
  
  let userRank = data.rankings.find(r => r.userId === userId);
  if (!userRank) {
    userRank = {
      userId,
      username: username || '匿名修士',
      merits: 0
    };
    data.rankings.push(userRank);
  }
  userRank.merits += totalReward;
  if (username && userRank.username === '匿名修士') {
    userRank.username = username;
  }
  
  data.rankings.sort((a, b) => b.merits - a.merits);
  data.rankings = data.rankings.slice(0, 100);
  
  const stats = getUserStats(userId);
  stats.checkinDays = userCheckin.dates.length;
  stats.streak = streak;
  
  const newlyUnlocked = checkAchievements(userId, stats);
  
  saveData();
  
  res.json({
    success: true,
    baseReward,
    bonusReward,
    totalReward,
    streak,
    bonus7Day,
    totalMerits: data.totalMerits,
    todayMerits: data.todayMerits,
    userMerits: userRank.merits,
    rank: data.rankings.findIndex(r => r.userId === userId) + 1,
    newlyUnlockedAchievements: newlyUnlocked
  });
});

app.get('/api/sutras/random', (req, res) => {
  const sutra = getRandomSutra();
  if (sutra) {
    res.json({
      success: true,
      sutra
    });
  } else {
    res.json({
      success: false,
      message: '暂无经文数据'
    });
  }
});

app.get('/api/sutras', (req, res) => {
  res.json({
    success: true,
    total: sutras.length,
    sutras
  });
});

const DEFAULT_SHOP_ITEMS = [
  {
    id: 'skin_gold',
    name: '金色木鱼皮肤',
    description: '尊贵黄金质感，彰显身份',
    type: 'skin',
    value: 'gold',
    price: 500,
    stock: -1,
    perUserLimit: 1,
    icon: '🥇',
    category: '皮肤'
  },
  {
    id: 'skin_jade',
    name: '玉石木鱼皮肤',
    description: '翡翠玉石材质，温润如玉',
    type: 'skin',
    value: 'jade',
    price: 800,
    stock: -1,
    perUserLimit: 1,
    icon: '💎',
    category: '皮肤'
  },
  {
    id: 'skin_cyber',
    name: '赛博电子皮肤',
    description: '未来科技风格，酷炫十足',
    type: 'skin',
    value: 'cyber',
    price: 1200,
    stock: -1,
    perUserLimit: 1,
    icon: '🤖',
    category: '皮肤'
  },
  {
    id: 'aura_golden',
    name: '金光护体光环',
    description: '周身环绕金色光芒',
    type: 'aura',
    value: 'golden',
    price: 1500,
    stock: 100,
    perUserLimit: 1,
    icon: '✨',
    category: '特效'
  },
  {
    id: 'aura_rainbow',
    name: '七彩霓虹光环',
    description: '彩虹色流动光环',
    type: 'aura',
    value: 'rainbow',
    price: 2500,
    stock: 50,
    perUserLimit: 1,
    icon: '🌈',
    category: '特效'
  },
  {
    id: 'aura_fire',
    name: '烈焰燃烧光环',
    description: '火焰熊熊燃烧特效',
    type: 'aura',
    value: 'fire',
    price: 3000,
    stock: 30,
    perUserLimit: 1,
    icon: '🔥',
    category: '特效'
  },
  {
    id: 'title_beginner',
    name: '初入空门称号',
    description: '修行入门者的称号',
    type: 'title',
    value: '初入空门',
    price: 100,
    stock: -1,
    perUserLimit: 1,
    icon: '📿',
    category: '称号'
  },
  {
    id: 'title_devotee',
    name: '虔诚居士称号',
    description: '虔诚修行的居士',
    type: 'title',
    value: '虔诚居士',
    price: 500,
    stock: -1,
    perUserLimit: 1,
    icon: '🙏',
    category: '称号'
  },
  {
    id: 'title_master',
    name: '功德大师称号',
    description: '功德无量的大师',
    type: 'title',
    value: '功德大师',
    price: 2000,
    stock: 100,
    perUserLimit: 1,
    icon: '👑',
    category: '称号'
  },
  {
    id: 'title_cyber_monk',
    name: '赛博禅师称号',
    description: '电子修行的最高荣誉',
    type: 'title',
    value: '赛博禅师',
    price: 5000,
    stock: 20,
    perUserLimit: 1,
    icon: '🧘',
    category: '称号'
  }
];

function initShopItems() {
  if (data.shopItems.length === 0) {
    data.shopItems = DEFAULT_SHOP_ITEMS.map(item => ({ ...item }));
    saveData();
  }
}

const VALID_SKINS = ['default', 'gold', 'jade', 'cyber'];

app.get('/api/user/skin', (req, res) => {
  const { userId } = req.query;
  
  if (!userId) {
    return res.json({
      success: false,
      message: '缺少用户ID'
    });
  }
  
  const userSkin = data.userSkins[userId] || 'default';
  
  res.json({
    success: true,
    skin: userSkin
  });
});

app.post('/api/user/skin', (req, res) => {
  const { userId, username, skin } = req.body;
  
  if (!userId) {
    return res.json({
      success: false,
      message: '缺少用户ID'
    });
  }
  
  if (!skin || !VALID_SKINS.includes(skin)) {
    return res.json({
      success: false,
      message: '无效的皮肤ID'
    });
  }
  
  data.userSkins[userId] = skin;
  
  let userRank = data.rankings.find(r => r.userId === userId);
  if (userRank && username && userRank.username === '匿名修士') {
    userRank.username = username;
  }
  
  saveData();
  
  res.json({
    success: true,
    skin: skin
  });
});

app.get('/api/shop/items', (req, res) => {
  const { category } = req.query;
  
  let items = data.shopItems;
  
  if (category) {
    items = items.filter(item => item.category === category);
  }
  
  const itemsWithInfo = items.map(item => ({
    id: item.id,
    name: item.name,
    description: item.description,
    type: item.type,
    value: item.value,
    price: item.price,
    stock: item.stock,
    perUserLimit: item.perUserLimit,
    icon: item.icon,
    category: item.category
  }));
  
  res.json({
    success: true,
    items: itemsWithInfo
  });
});

app.get('/api/user/inventory', (req, res) => {
  const { userId } = req.query;
  
  if (!userId) {
    return res.json({
      success: false,
      message: '缺少用户ID'
    });
  }
  
  const inventory = data.userInventory[userId] || [];
  const equipment = data.userEquipment[userId] || {};
  
  res.json({
    success: true,
    inventory,
    equipment
  });
});

app.post('/api/shop/exchange', (req, res) => {
  const { userId, username, itemId } = req.body;
  
  if (!userId || !itemId) {
    return res.json({
      success: false,
      message: '缺少必要参数'
    });
  }
  
  const item = data.shopItems.find(i => i.id === itemId);
  
  if (!item) {
    return res.json({
      success: false,
      message: '商品不存在'
    });
  }
  
  if (item.stock === 0) {
    return res.json({
      success: false,
      message: '商品已售罄'
    });
  }
  
  if (!data.userInventory[userId]) {
    data.userInventory[userId] = [];
  }
  
  const userInventory = data.userInventory[userId];
  const userExchangeCount = userInventory.filter(inv => inv.itemId === itemId).length;
  
  if (item.perUserLimit > 0 && userExchangeCount >= item.perUserLimit) {
    return res.json({
      success: false,
      message: '已达到个人兑换上限'
    });
  }
  
  let userRank = data.rankings.find(r => r.userId === userId);
  const userMerits = userRank ? userRank.merits : 0;
  
  if (userMerits < item.price) {
    return res.json({
      success: false,
      message: '功德不足'
    });
  }
  
  userRank.merits -= item.price;
  
  if (item.stock > 0) {
    item.stock -= 1;
  }
  
  const inventoryItem = {
    itemId: item.id,
    name: item.name,
    type: item.type,
    value: item.value,
    icon: item.icon,
    category: item.category,
    exchangeTime: new Date().toISOString()
  };
  
  userInventory.push(inventoryItem);
  
  if (!data.userExchangeRecords[userId]) {
    data.userExchangeRecords[userId] = [];
  }
  data.userExchangeRecords[userId].push({
    itemId: item.id,
    itemName: item.name,
    price: item.price,
    time: new Date().toISOString()
  });
  
  if (!data.userEquipment[userId]) {
    data.userEquipment[userId] = {
      skin: 'default',
      aura: null,
      title: null
    };
  }
  
  switch (item.type) {
    case 'skin':
      data.userEquipment[userId].skin = item.value;
      data.userSkins[userId] = item.value;
      break;
    case 'aura':
      data.userEquipment[userId].aura = item.value;
      break;
    case 'title':
      data.userEquipment[userId].title = item.value;
      break;
  }
  
  if (username && userRank && userRank.username === '匿名修士') {
    userRank.username = username;
  }
  
  data.rankings.sort((a, b) => b.merits - a.merits);
  
  const stats = getUserStats(userId);
  stats.exchangeCount = userInventory.length;
  
  const titleCount = userInventory.filter(inv => inv.type === 'title').length;
  stats.titleCount = titleCount;
  
  const newlyUnlocked = checkAchievements(userId, stats);
  
  saveData();
  
  res.json({
    success: true,
    message: '兑换成功',
    item: inventoryItem,
    userMerits: userRank.merits,
    inventory: userInventory,
    equipment: data.userEquipment[userId],
    newlyUnlockedAchievements: newlyUnlocked
  });
});

app.post('/api/user/equipment/equip', (req, res) => {
  const { userId, itemId } = req.body;
  
  if (!userId || !itemId) {
    return res.json({
      success: false,
      message: '缺少必要参数'
    });
  }
  
  const inventory = data.userInventory[userId] || [];
  const inventoryItem = inventory.find(item => item.itemId === itemId);
  
  if (!inventoryItem) {
    return res.json({
      success: false,
      message: '未拥有该物品'
    });
  }
  
  if (!data.userEquipment[userId]) {
    data.userEquipment[userId] = {
      skin: 'default',
      aura: null,
      title: null
    };
  }
  
  const equipment = data.userEquipment[userId];
  
  switch (inventoryItem.type) {
    case 'skin':
      equipment.skin = inventoryItem.value;
      data.userSkins[userId] = inventoryItem.value;
      break;
    case 'aura':
      equipment.aura = inventoryItem.value;
      break;
    case 'title':
      equipment.title = inventoryItem.value;
      break;
    default:
      return res.json({
        success: false,
        message: '未知物品类型'
      });
  }
  
  saveData();
  
  res.json({
    success: true,
    message: '装备成功',
    equipment
  });
});

app.post('/api/user/equipment/unequip', (req, res) => {
  const { userId, type } = req.body;
  
  if (!userId || !type) {
    return res.json({
      success: false,
      message: '缺少必要参数'
    });
  }
  
  if (!data.userEquipment[userId]) {
    data.userEquipment[userId] = {
      skin: 'default',
      aura: null,
      title: null
    };
  }
  
  const equipment = data.userEquipment[userId];
  
  switch (type) {
    case 'skin':
      equipment.skin = 'default';
      data.userSkins[userId] = 'default';
      break;
    case 'aura':
      equipment.aura = null;
      break;
    case 'title':
      equipment.title = null;
      break;
    default:
      return res.json({
        success: false,
        message: '未知装备类型'
      });
  }
  
  saveData();
  
  res.json({
    success: true,
    message: '卸下成功',
    equipment
  });
});

app.get('/api/user/equipment', (req, res) => {
  const { userId } = req.query;
  
  if (!userId) {
    return res.json({
      success: false,
      message: '缺少用户ID'
    });
  }
  
  let equipment = data.userEquipment[userId];
  
  if (!equipment) {
    equipment = {
      skin: data.userSkins[userId] || 'default',
      aura: null,
      title: null
    };
  }
  
  res.json({
    success: true,
    equipment
  });
});

const ACHIEVEMENTS = [
  {
    id: 'first_knock',
    name: '初入佛门',
    description: '完成第一次敲击',
    icon: '🙏',
    category: '敲击',
    rarity: 'common',
    condition: { type: 'totalKnocks', value: 1 }
  },
  {
    id: 'knock_100',
    name: '小有所成',
    description: '累计敲击100次',
    icon: '📿',
    category: '敲击',
    rarity: 'common',
    condition: { type: 'totalKnocks', value: 100 }
  },
  {
    id: 'knock_1000',
    name: '功德无量',
    description: '累计敲击1000次',
    icon: '🌟',
    category: '敲击',
    rarity: 'rare',
    condition: { type: 'totalKnocks', value: 1000 }
  },
  {
    id: 'knock_10000',
    name: '万佛朝宗',
    description: '累计敲击10000次',
    icon: '👑',
    category: '敲击',
    rarity: 'legendary',
    condition: { type: 'totalKnocks', value: 10000 }
  },
  {
    id: 'combo_10',
    name: '连击新手',
    description: '达成10连击',
    icon: '⚡',
    category: '连击',
    rarity: 'common',
    condition: { type: 'maxCombo', value: 10 }
  },
  {
    id: 'combo_50',
    name: '连击大师',
    description: '达成50连击',
    icon: '🔥',
    category: '连击',
    rarity: 'rare',
    condition: { type: 'maxCombo', value: 50 }
  },
  {
    id: 'combo_100',
    name: '连击之神',
    description: '达成100连击',
    icon: '💫',
    category: '连击',
    rarity: 'epic',
    condition: { type: 'maxCombo', value: 100 }
  },
  {
    id: 'night_owl',
    name: '夜猫子',
    description: '凌晨0-5点敲击木鱼',
    icon: '🌙',
    category: '特殊',
    rarity: 'rare',
    condition: { type: 'nightKnock' }
  },
  {
    id: 'early_bird',
    name: '早起修行者',
    description: '早上5-7点敲击木鱼',
    icon: '🌅',
    category: '特殊',
    rarity: 'rare',
    condition: { type: 'earlyKnock' }
  },
  {
    id: 'first_checkin',
    name: '签到入门',
    description: '完成第一次签到',
    icon: '📅',
    category: '签到',
    rarity: 'common',
    condition: { type: 'checkinDays', value: 1 }
  },
  {
    id: 'checkin_7',
    name: '一周修行',
    description: '累计签到7天',
    icon: '📆',
    category: '签到',
    rarity: 'common',
    condition: { type: 'checkinDays', value: 7 }
  },
  {
    id: 'checkin_30',
    name: '持之以恒',
    description: '累计签到30天',
    icon: '🗓️',
    category: '签到',
    rarity: 'epic',
    condition: { type: 'checkinDays', value: 30 }
  },
  {
    id: 'streak_7',
    name: '七日精进',
    description: '连续签到7天',
    icon: '🔥',
    category: '签到',
    rarity: 'rare',
    condition: { type: 'streak', value: 7 }
  },
  {
    id: 'shop_first',
    name: '功德消费',
    description: '首次在商城兑换物品',
    icon: '🛒',
    category: '商城',
    rarity: 'common',
    condition: { type: 'exchangeCount', value: 1 }
  },
  {
    id: 'shop_10',
    name: '购物达人',
    description: '累计兑换10件物品',
    icon: '🎁',
    category: '商城',
    rarity: 'rare',
    condition: { type: 'exchangeCount', value: 10 }
  },
  {
    id: 'title_collector',
    name: '称号收藏家',
    description: '拥有3个以上称号',
    icon: '🏆',
    category: '收集',
    rarity: 'epic',
    condition: { type: 'titleCount', value: 3 }
  }
];

function getUserStats(userId) {
  if (!data.userStats[userId]) {
    const userRank = data.rankings.find(r => r.userId === userId);
    const userCheckin = data.userCheckins[userId];
    const userInventory = data.userInventory[userId] || [];
    
    const titleCount = userInventory.filter(inv => inv.type === 'title').length;
    
    data.userStats[userId] = {
      totalKnocks: userRank ? userRank.merits : 0,
      maxCombo: 0,
      checkinDays: userCheckin ? userCheckin.dates.length : 0,
      streak: userCheckin ? calculateStreak(userCheckin.dates, getDateString()) : 0,
      exchangeCount: userInventory.length,
      titleCount: titleCount,
      nightKnock: false,
      earlyKnock: false
    };
    
    saveData();
  }
  return data.userStats[userId];
}

function getUserAchievements(userId) {
  if (!data.userAchievements[userId]) {
    data.userAchievements[userId] = [];
  }
  return data.userAchievements[userId];
}

function checkAchievements(userId, stats) {
  const userAchievements = getUserAchievements(userId);
  const unlockedIds = new Set(userAchievements.map(a => a.id));
  const newlyUnlocked = [];

  for (const achievement of ACHIEVEMENTS) {
    if (unlockedIds.has(achievement.id)) continue;

    let unlocked = false;
    const condition = achievement.condition;

    switch (condition.type) {
      case 'totalKnocks':
        unlocked = stats.totalKnocks >= condition.value;
        break;
      case 'maxCombo':
        unlocked = stats.maxCombo >= condition.value;
        break;
      case 'checkinDays':
        unlocked = stats.checkinDays >= condition.value;
        break;
      case 'streak':
        unlocked = (stats.streak || 0) >= condition.value;
        break;
      case 'nightKnock':
        unlocked = stats.nightKnock === true;
        break;
      case 'earlyKnock':
        unlocked = stats.earlyKnock === true;
        break;
      case 'exchangeCount':
        unlocked = stats.exchangeCount >= condition.value;
        break;
      case 'titleCount':
        unlocked = stats.titleCount >= condition.value;
        break;
    }

    if (unlocked) {
      const unlockRecord = {
        id: achievement.id,
        unlockedAt: new Date().toISOString()
      };
      userAchievements.push(unlockRecord);
      newlyUnlocked.push({
        ...achievement,
        unlockedAt: unlockRecord.unlockedAt
      });
    }
  }

  if (newlyUnlocked.length > 0) {
    saveData();
  }

  return newlyUnlocked;
}

app.get('/api/achievements', (req, res) => {
  res.json({
    success: true,
    achievements: ACHIEVEMENTS
  });
});

app.get('/api/user/achievements', (req, res) => {
  const { userId } = req.query;

  if (!userId) {
    return res.json({
      success: false,
      message: '缺少用户ID'
    });
  }

  const stats = getUserStats(userId);
  
  checkAchievements(userId, stats);
  
  const userAchievements = getUserAchievements(userId);
  const unlockedIds = new Set(userAchievements.map(a => a.id));

  const achievementsWithStatus = ACHIEVEMENTS.map(achievement => {
    const userAch = userAchievements.find(a => a.id === achievement.id);
    let progress = 0;
    let progressText = '';

    switch (achievement.condition.type) {
      case 'totalKnocks':
        progress = Math.min((stats.totalKnocks / achievement.condition.value) * 100, 100);
        progressText = `${stats.totalKnocks} / ${achievement.condition.value}`;
        break;
      case 'maxCombo':
        progress = Math.min((stats.maxCombo / achievement.condition.value) * 100, 100);
        progressText = `${stats.maxCombo} / ${achievement.condition.value}`;
        break;
      case 'checkinDays':
        progress = Math.min((stats.checkinDays / achievement.condition.value) * 100, 100);
        progressText = `${stats.checkinDays} / ${achievement.condition.value}`;
        break;
      case 'streak':
        const streak = stats.streak || 0;
        progress = Math.min((streak / achievement.condition.value) * 100, 100);
        progressText = `${streak} / ${achievement.condition.value}`;
        break;
      case 'nightKnock':
        progress = stats.nightKnock ? 100 : 0;
        progressText = stats.nightKnock ? '已完成' : '未完成';
        break;
      case 'earlyKnock':
        progress = stats.earlyKnock ? 100 : 0;
        progressText = stats.earlyKnock ? '已完成' : '未完成';
        break;
      case 'exchangeCount':
        progress = Math.min((stats.exchangeCount / achievement.condition.value) * 100, 100);
        progressText = `${stats.exchangeCount} / ${achievement.condition.value}`;
        break;
      case 'titleCount':
        progress = Math.min((stats.titleCount / achievement.condition.value) * 100, 100);
        progressText = `${stats.titleCount} / ${achievement.condition.value}`;
        break;
    }

    return {
      ...achievement,
      unlocked: unlockedIds.has(achievement.id),
      unlockedAt: userAch ? userAch.unlockedAt : null,
      progress,
      progressText
    };
  });

  res.json({
    success: true,
    achievements: achievementsWithStatus,
    stats: {
      total: ACHIEVEMENTS.length,
      unlocked: unlockedIds.size,
      progress: (unlockedIds.size / ACHIEVEMENTS.length) * 100
    }
  });
});

app.post('/api/achievements/check', (req, res) => {
  const { userId, username, combo } = req.body;

  if (!userId) {
    return res.json({
      success: false,
      message: '缺少用户ID'
    });
  }

  const stats = getUserStats(userId);
  const now = new Date();
  const hour = now.getHours();

  if (hour >= 0 && hour < 5) {
    stats.nightKnock = true;
  }
  if (hour >= 5 && hour < 7) {
    stats.earlyKnock = true;
  }

  if (combo && combo > stats.maxCombo) {
    stats.maxCombo = combo;
  }

  const newlyUnlocked = checkAchievements(userId, stats);

  res.json({
    success: true,
    newlyUnlocked,
    stats
  });
});

loadData();
checkDailyReset();
loadSutras();

app.listen(PORT, () => {
  console.log(`赛博木鱼服务器运行在 http://localhost:${PORT}`);
});
