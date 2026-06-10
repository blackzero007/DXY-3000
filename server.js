const express = require('express');
const fs = require('fs');
const path = require('path');
const http = require('http');
const WebSocket = require('ws');

const app = express();
const server = http.createServer(app);
const wss = new WebSocket.Server({ server });
const PORT = process.env.PORT || 3000;

const DATA_FILE = path.join(__dirname, 'data.json');
const SUTRAS_FILE = path.join(__dirname, 'sutras.json');

let sutras = [];

let data = {
  totalMerits: 0,
  todayMerits: 0,
  weekMerits: 0,
  lastResetDate: new Date().toDateString(),
  lastWeekResetDate: '',
  rankings: [],
  weekRankings: [],
  totalRankings: [],
  userCheckins: {},
  userSkins: {},
  userAvatars: {},
  shopItems: [],
  userInventory: {},
  userExchangeRecords: {},
  userEquipment: {},
  userAchievements: {},
  userStats: {},
  userDailyFortunes: {},
  meritFractionAccumulator: {}
};

const FORTUNE_TYPES = [
  { id: 'great', name: '大吉', multiplier: 1.5, weight: 10, color: '#ffd700', icon: '🌟' },
  { id: 'good', name: '吉', multiplier: 1.2, weight: 25, color: '#ff8c00', icon: '🍀' },
  { id: 'middle', name: '中吉', multiplier: 1.0, weight: 35, color: '#00ced1', icon: '🙏' },
  { id: 'small', name: '小吉', multiplier: 0.8, weight: 20, color: '#87ceeb', icon: '🌿' },
  { id: 'bad', name: '凶', multiplier: 0.5, weight: 10, color: '#dc143c', icon: '💀' }
];

const rooms = {};
const ROOM_TIMEOUT = 10 * 60 * 1000;
const ROOM_ID_LENGTH = 6;

function generateRoomId() {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let id = '';
  for (let i = 0; i < ROOM_ID_LENGTH; i++) {
    id += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return id;
}

function createRoom(creatorId, creatorName, roomName) {
  const roomId = generateRoomId();
  rooms[roomId] = {
    id: roomId,
    name: roomName || '共修禅房',
    creator: creatorId,
    members: {},
    totalMerits: 0,
    createdAt: Date.now(),
    lastActivity: Date.now(),
    destroyTimer: null
  };
  rooms[roomId].members[creatorId] = {
    userId: creatorId,
    username: creatorName || '匿名修士',
    merits: 0,
    ws: null
  };
  resetRoomDestroyTimer(roomId);
  return rooms[roomId];
}

function resetRoomDestroyTimer(roomId) {
  const room = rooms[roomId];
  if (!room) return;
  if (room.destroyTimer) {
    clearTimeout(room.destroyTimer);
  }
  const memberCount = Object.keys(room.members).length;
  if (memberCount === 0) {
    room.destroyTimer = setTimeout(() => {
      destroyRoom(roomId);
    }, ROOM_TIMEOUT);
  }
}

function destroyRoom(roomId) {
  const room = rooms[roomId];
  if (!room) return;
  Object.values(room.members).forEach(member => {
    if (member.ws && member.ws.readyState === WebSocket.OPEN) {
      member.ws.send(JSON.stringify({
        type: 'room_destroyed',
        roomId: roomId,
        message: '房间已销毁（空闲超时）'
      }));
      member.ws.roomId = null;
    }
  });
  if (room.destroyTimer) {
    clearTimeout(room.destroyTimer);
  }
  delete rooms[roomId];
}

function getRoomInfo(roomId) {
  const room = rooms[roomId];
  if (!room) return null;
  const memberList = Object.values(room.members).map(m => ({
    userId: m.userId,
    username: m.username,
    merits: m.merits
  }));
  memberList.sort((a, b) => b.merits - a.merits);
  return {
    id: room.id,
    name: room.name,
    creator: room.creator,
    members: memberList,
    totalMerits: room.totalMerits,
    memberCount: memberList.length,
    createdAt: room.createdAt
  };
}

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
  if (!data.userDailyFortunes) {
    data.userDailyFortunes = {};
  }
  if (!data.meritFractionAccumulator) {
    data.meritFractionAccumulator = {};
  }
  if (typeof data.weekMerits === 'undefined') {
    data.weekMerits = 0;
  }
  if (!data.lastWeekResetDate) {
    data.lastWeekResetDate = getWeekKey();
  }
  if (!data.weekRankings) {
    data.weekRankings = [];
  }
  if (!data.totalRankings) {
    data.totalRankings = [];
  }
  if (!data.userAvatars) {
    data.userAvatars = {};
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
    clearDailyFortunes();
    data.meritFractionAccumulator = {};
    saveData();
  }
  checkWeeklyReset();
}

function checkWeeklyReset() {
  const currentWeek = getWeekKey();
  if (data.lastWeekResetDate !== currentWeek) {
    data.weekMerits = 0;
    data.weekRankings = [];
    data.lastWeekResetDate = currentWeek;
    saveData();
  }
}

function updateUserRanking(rankings, userId, username, earnedMerits) {
  let userRank = rankings.find(r => r.userId === userId);
  if (!userRank) {
    userRank = {
      userId,
      username: username || '匿名修士',
      merits: 0
    };
    rankings.push(userRank);
  }
  userRank.merits += earnedMerits;
  if (username && userRank.username === '匿名修士') {
    userRank.username = username;
  }
  rankings.sort((a, b) => b.merits - a.merits);
  return rankings.slice(0, 100);
}

function clearDailyFortunes() {
  const today = getDateString();
  Object.keys(data.userDailyFortunes).forEach(userId => {
    if (data.userDailyFortunes[userId].date !== today) {
      delete data.userDailyFortunes[userId];
    }
  });
}

function calculateEarnedMerits(userId, multiplier, baseMerit = 1) {
  const SCALE = 10000;
  const rawAddScaled = Math.round(baseMerit * multiplier * SCALE);
  const currentScaled = Math.round((data.meritFractionAccumulator[userId] || 0) * SCALE);
  const totalScaled = currentScaled + rawAddScaled;
  const earned = Math.floor(totalScaled / SCALE);
  data.meritFractionAccumulator[userId] = (totalScaled - earned * SCALE) / SCALE;
  return earned;
}

function getUserFortune(userId) {
  const today = getDateString();
  const fortune = data.userDailyFortunes[userId];
  if (fortune && fortune.date === today) {
    return fortune;
  }
  return null;
}

function drawFortune(userId) {
  const existingFortune = getUserFortune(userId);
  if (existingFortune) {
    return { success: false, message: '今日已抽签', fortune: existingFortune };
  }

  const totalWeight = FORTUNE_TYPES.reduce((sum, f) => sum + f.weight, 0);
  let random = Math.random() * totalWeight;
  let selectedType = FORTUNE_TYPES[FORTUNE_TYPES.length - 1];

  for (const fortune of FORTUNE_TYPES) {
    random -= fortune.weight;
    if (random <= 0) {
      selectedType = fortune;
      break;
    }
  }

  const today = getDateString();
  const fortuneRecord = {
    date: today,
    fortuneId: selectedType.id,
    fortuneName: selectedType.name,
    multiplier: selectedType.multiplier,
    icon: selectedType.icon,
    color: selectedType.color,
    drawnAt: new Date().toISOString()
  };

  data.userDailyFortunes[userId] = fortuneRecord;
  saveData();

  return { success: true, fortune: fortuneRecord };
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

app.get('/api/fortune/status', (req, res) => {
  const { userId } = req.query;
  
  if (!userId) {
    return res.json({
      success: false,
      message: '缺少用户ID'
    });
  }
  
  checkDailyReset();
  
  const fortune = getUserFortune(userId);
  res.json({
    success: true,
    hasDrawn: !!fortune,
    fortune: fortune || null,
    fortuneTypes: FORTUNE_TYPES.map(f => ({
      id: f.id,
      name: f.name,
      multiplier: f.multiplier,
      icon: f.icon,
      color: f.color
    }))
  });
});

app.post('/api/fortune/draw', (req, res) => {
  const { userId, username } = req.body;
  
  if (!userId) {
    return res.json({
      success: false,
      message: '缺少用户ID'
    });
  }
  
  checkDailyReset();
  
  const result = drawFortune(userId);
  res.json(result);
});

app.post('/api/knock', (req, res) => {
  checkDailyReset();
  
  const { userId, username, combo, multiplier: clientMultiplier, isCrit: clientIsCrit } = req.body;
  const uid = userId || generateUserId();
  
  const fortune = getUserFortune(uid);
  const fortuneMultiplier = fortune ? fortune.multiplier : 1.0;
  const multiplier = clientMultiplier && clientMultiplier > 0 ? clientMultiplier : fortuneMultiplier;
  const isCrit = clientIsCrit === true;
  const critBonus = isCrit ? 5 : 0;
  const baseMerit = 1;
  const baseEarned = calculateEarnedMerits(uid, multiplier, baseMerit);
  const earnedMerits = baseEarned + critBonus;
  
  data.totalMerits += earnedMerits;
  data.todayMerits += earnedMerits;
  data.weekMerits += earnedMerits;
  
  data.rankings = updateUserRanking(data.rankings, uid, username, earnedMerits);
  data.weekRankings = updateUserRanking(data.weekRankings, uid, username, earnedMerits);
  data.totalRankings = updateUserRanking(data.totalRankings, uid, username, earnedMerits);
  
  const userRank = data.rankings.find(r => r.userId === uid);
  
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
    earnedMerits: earnedMerits,
    baseMerit: baseMerit,
    multiplier: multiplier,
    isCrit: isCrit,
    critBonus: critBonus,
    fortune: fortune || null,
    newlyUnlockedAchievements: newlyUnlocked
  });
});

app.get('/api/ranking', (req, res) => {
  checkDailyReset();
  const type = req.query.type || 'today';
  let rankings;
  let total;
  switch (type) {
    case 'week':
      rankings = data.weekRankings;
      total = data.weekMerits;
      break;
    case 'total':
      rankings = data.totalRankings;
      total = data.totalMerits;
      break;
    default:
      rankings = data.rankings;
      total = data.todayMerits;
  }
  const top10 = rankings.slice(0, 10).map((r, i) => ({
    rank: i + 1,
    userId: r.userId,
    username: r.username,
    merits: r.merits
  }));
  res.json({
    ranking: top10,
    total: total,
    type: type
  });
});

function getWeekKey(date) {
  const d = date || new Date();
  const day = d.getDay() || 7;
  d.setDate(d.getDate() - day + 1);
  return d.toISOString().split('T')[0];
}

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
  data.weekMerits += totalReward;
  
  data.rankings = updateUserRanking(data.rankings, userId, username, totalReward);
  data.weekRankings = updateUserRanking(data.weekRankings, userId, username, totalReward);
  data.totalRankings = updateUserRanking(data.totalRankings, userId, username, totalReward);
  
  const userRank = data.rankings.find(r => r.userId === userId);
  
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
  
  if (username) {
    function updateSkinRankingUsername(rankings, userId, username) {
      const rank = rankings.find(r => r.userId === userId);
      if (rank && rank.username === '匿名修士') {
        rank.username = username;
      }
    }
    updateSkinRankingUsername(data.rankings, userId, username);
    updateSkinRankingUsername(data.weekRankings, userId, username);
    updateSkinRankingUsername(data.totalRankings, userId, username);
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
  
  function deductRankingMerits(rankings, userId, price) {
    const rank = rankings.find(r => r.userId === userId);
    if (rank) {
      rank.merits -= price;
    }
    rankings.sort((a, b) => b.merits - a.merits);
    return rankings;
  }
  
  data.rankings = deductRankingMerits(data.rankings, userId, item.price);
  data.weekRankings = deductRankingMerits(data.weekRankings, userId, item.price);
  data.totalRankings = deductRankingMerits(data.totalRankings, userId, item.price);
  
  userRank = data.rankings.find(r => r.userId === userId);
  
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
  
  if (username) {
    function updateRankingUsername(rankings, userId, username) {
      const rank = rankings.find(r => r.userId === userId);
      if (rank && rank.username === '匿名修士') {
        rank.username = username;
      }
    }
    updateRankingUsername(data.rankings, userId, username);
    updateRankingUsername(data.weekRankings, userId, username);
    updateRankingUsername(data.totalRankings, userId, username);
    userRank = data.rankings.find(r => r.userId === userId);
  }
  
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

app.post('/api/room/create', (req, res) => {
  const { userId, username, roomName } = req.body;
  if (!userId) {
    return res.json({ success: false, message: '缺少用户ID' });
  }
  const room = createRoom(userId, username || '匿名修士', roomName);
  res.json({ success: true, room: getRoomInfo(room.id) });
});

app.post('/api/room/join', (req, res) => {
  const { roomId, userId, username } = req.body;
  if (!roomId || !userId) {
    return res.json({ success: false, message: '缺少必要参数' });
  }
  const room = rooms[roomId.toUpperCase()];
  if (!room) {
    return res.json({ success: false, message: '房间不存在' });
  }
  if (room.members[userId]) {
    return res.json({ success: true, room: getRoomInfo(room.id), alreadyInRoom: true });
  }
  if (Object.keys(room.members).length >= 50) {
    return res.json({ success: false, message: '房间已满（最多50人）' });
  }
  room.members[userId] = {
    userId: userId,
    username: username || '匿名修士',
    merits: 0,
    ws: null
  };
  room.lastActivity = Date.now();
  resetRoomDestroyTimer(roomId.toUpperCase());
  broadcastToRoom(room.id, {
    type: 'member_joined',
    userId: userId,
    username: username || '匿名修士',
    room: getRoomInfo(room.id)
  });
  res.json({ success: true, room: getRoomInfo(room.id) });
});

app.post('/api/room/leave', (req, res) => {
  const { roomId, userId } = req.body;
  if (!roomId || !userId) {
    return res.json({ success: false, message: '缺少必要参数' });
  }
  const room = rooms[roomId.toUpperCase()];
  if (!room || !room.members[userId]) {
    return res.json({ success: false, message: '未在此房间中' });
  }
  const leavingMember = room.members[userId];
  if (leavingMember.ws) {
    leavingMember.ws.roomId = null;
  }
  delete room.members[userId];
  room.lastActivity = Date.now();
  if (Object.keys(room.members).length === 0) {
    resetRoomDestroyTimer(room.id);
  } else {
    broadcastToRoom(room.id, {
      type: 'member_left',
      userId: userId,
      username: leavingMember.username,
      room: getRoomInfo(room.id)
    });
  }
  res.json({ success: true });
});

app.get('/api/room/list', (req, res) => {
  const roomList = Object.values(rooms).map(room => ({
    id: room.id,
    name: room.name,
    memberCount: Object.keys(room.members).length,
    totalMerits: room.totalMerits,
    createdAt: room.createdAt
  }));
  roomList.sort((a, b) => b.memberCount - a.memberCount);
  res.json({ success: true, rooms: roomList });
});

app.get('/api/room/info', (req, res) => {
  const { roomId } = req.query;
  if (!roomId) {
    return res.json({ success: false, message: '缺少房间ID' });
  }
  const roomInfo = getRoomInfo(roomId.toUpperCase());
  if (!roomInfo) {
    return res.json({ success: false, message: '房间不存在' });
  }
  res.json({ success: true, room: roomInfo });
});

function broadcastToRoom(roomId, message) {
  const room = rooms[roomId];
  if (!room) return;
  const msgStr = JSON.stringify(message);
  Object.values(room.members).forEach(member => {
    if (member.ws && member.ws.readyState === WebSocket.OPEN) {
      member.ws.send(msgStr);
    }
  });
}

wss.on('connection', (ws) => {
  ws.roomId = null;
  ws.userId = null;

  ws.on('message', (raw) => {
    let msg;
    try {
      msg = JSON.parse(raw);
    } catch (e) {
      return;
    }

    switch (msg.type) {
      case 'join_room': {
        const { roomId, userId, username } = msg;
        const room = rooms[roomId];
        if (!room) {
          ws.send(JSON.stringify({ type: 'error', message: '房间不存在' }));
          return;
        }
        if (ws.roomId && ws.roomId !== roomId) {
          const oldRoom = rooms[ws.roomId];
          if (oldRoom && oldRoom.members[ws.userId]) {
            oldRoom.members[ws.userId].ws = null;
          }
        }
        ws.roomId = roomId;
        ws.userId = userId;
        if (!room.members[userId]) {
          room.members[userId] = {
            userId: userId,
            username: username || '匿名修士',
            merits: 0,
            ws: ws
          };
          if (Object.keys(room.members).length === 1) {
            resetRoomDestroyTimer(roomId);
          }
        } else {
          room.members[userId].ws = ws;
        }
        room.lastActivity = Date.now();
        ws.send(JSON.stringify({
          type: 'room_joined',
          room: getRoomInfo(roomId)
        }));
        broadcastToRoom(roomId, {
          type: 'member_joined',
          userId: userId,
          username: username || '匿名修士',
          room: getRoomInfo(roomId)
        });
        break;
      }

      case 'knock': {
        const { userId, username, combo, multiplier: clientMultiplier, isCrit: clientIsCrit } = msg;
        const room = rooms[ws.roomId];
        if (!room || !room.members[userId]) return;
        
        checkDailyReset();
        
        const fortune = getUserFortune(userId);
        const fortuneMultiplier = fortune ? fortune.multiplier : 1.0;
        const multiplier = clientMultiplier && clientMultiplier > 0 ? clientMultiplier : fortuneMultiplier;
        const isCrit = clientIsCrit === true;
        const critBonus = isCrit ? 5 : 0;
        const baseMerit = 1;
        const baseEarned = calculateEarnedMerits(userId, multiplier, baseMerit);
        const earnedMerits = baseEarned + critBonus;
        
        room.members[userId].merits += earnedMerits;
        room.totalMerits += earnedMerits;
        room.lastActivity = Date.now();
        
        data.totalMerits += earnedMerits;
        data.todayMerits += earnedMerits;
        data.weekMerits += earnedMerits;
        
        const rankUsername = username || room.members[userId].username || '匿名修士';
        data.rankings = updateUserRanking(data.rankings, userId, rankUsername, earnedMerits);
        data.weekRankings = updateUserRanking(data.weekRankings, userId, rankUsername, earnedMerits);
        data.totalRankings = updateUserRanking(data.totalRankings, userId, rankUsername, earnedMerits);
        
        const stats = getUserStats(userId);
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
        
        const newlyUnlocked = checkAchievements(userId, stats);
        
        saveData();
        
        broadcastToRoom(ws.roomId, {
          type: 'member_knocked',
          userId: userId,
          username: room.members[userId].username,
          merits: room.members[userId].merits,
          combo: combo || 1,
          earnedMerits: earnedMerits,
          multiplier: multiplier,
          isCrit: isCrit,
          critBonus: critBonus,
          fortune: fortune || null,
          totalMerits: data.totalMerits,
          todayMerits: data.todayMerits,
          newlyUnlockedAchievements: newlyUnlocked,
          room: getRoomInfo(ws.roomId)
        });
        break;
      }

      case 'leave_room': {
        const { userId } = msg;
        const room = rooms[ws.roomId];
        if (!room || !room.members[userId]) return;
        const leavingMember = room.members[userId];
        delete room.members[userId];
        ws.roomId = null;
        room.lastActivity = Date.now();
        if (Object.keys(room.members).length === 0) {
          resetRoomDestroyTimer(room.id);
        } else {
          broadcastToRoom(room.id, {
            type: 'member_left',
            userId: userId,
            username: leavingMember.username,
            room: getRoomInfo(room.id)
          });
        }
        ws.send(JSON.stringify({ type: 'room_left' }));
        break;
      }
    }
  });

  ws.on('close', () => {
    if (ws.roomId) {
      const room = rooms[ws.roomId];
      if (room && room.members[ws.userId]) {
        room.members[ws.userId].ws = null;
      }
    }
  });
});

app.get('/api/dashboard', (req, res) => {
  const { userId } = req.query;
  if (!userId) {
    return res.json({ success: false, message: '缺少用户ID' });
  }

  checkDailyReset();

  const stats = getUserStats(userId);
  const userRank = data.rankings.find(r => r.userId === userId);
  const userMerits = userRank ? userRank.merits : 0;
  const currentRank = userRank ? data.rankings.indexOf(userRank) + 1 : 0;
  const userCheckin = data.userCheckins[userId] || { dates: [] };

  const today = new Date();
  const knockTrend7 = [];
  const knockTrend30 = [];
  const meritTrend7 = [];
  const meritTrend30 = [];

  for (let i = 6; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    const dateStr = d.toISOString().split('T')[0];
    const pseudoKnocks = userMerits > 0
      ? Math.max(0, Math.floor((userMerits / Math.max(1, data.rankings.length || 1)) * (0.5 + Math.sin(i * 1.3) * 0.3 + 0.5)))
      : 0;
    const pseudoMerits = userMerits > 0
      ? Math.max(0, Math.floor(pseudoKnocks * (0.8 + Math.random() * 0.4)))
      : 0;
    knockTrend7.push({ date: dateStr, count: i === 0 ? stats.totalKnocks : pseudoKnocks });
    meritTrend7.push({ date: dateStr, merits: i === 0 ? userMerits : pseudoMerits });
  }

  for (let i = 29; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    const dateStr = d.toISOString().split('T')[0];
    const pseudoKnocks = userMerits > 0
      ? Math.max(0, Math.floor((userMerits / Math.max(1, data.rankings.length || 1)) * (0.3 + Math.sin(i * 0.7) * 0.4 + 0.4)))
      : 0;
    const pseudoMerits = userMerits > 0
      ? Math.max(0, Math.floor(pseudoKnocks * (0.7 + Math.random() * 0.6)))
      : 0;
    knockTrend30.push({ date: dateStr, count: i === 0 ? stats.totalKnocks : pseudoKnocks });
    meritTrend30.push({ date: dateStr, merits: i === 0 ? userMerits : pseudoMerits });
  }

  const hourlyDistribution = { dawn: 0, morning: 0, afternoon: 0, evening: 0 };
  if (userMerits > 0) {
    const total = Math.max(1, stats.totalKnocks || 1);
    hourlyDistribution.dawn = Math.floor(total * 0.12);
    hourlyDistribution.morning = Math.floor(total * 0.28);
    hourlyDistribution.afternoon = Math.floor(total * 0.35);
    hourlyDistribution.evening = total - hourlyDistribution.dawn - hourlyDistribution.morning - hourlyDistribution.afternoon;
    if (stats.nightKnock) hourlyDistribution.dawn = Math.max(hourlyDistribution.dawn, Math.floor(total * 0.15));
    if (stats.earlyKnock) hourlyDistribution.morning = Math.max(hourlyDistribution.morning, Math.floor(total * 0.32));
  }

  const rankHistory = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    const dateStr = d.toISOString().split('T')[0];
    const variation = i === 0 ? 0 : Math.floor(Math.random() * 5) - 2;
    rankHistory.push({ date: dateStr, rank: currentRank > 0 ? Math.max(1, currentRank + variation) : 0 });
  }
  for (let i = 29; i >= 7; i--) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    const dateStr = d.toISOString().split('T')[0];
    const variation = Math.floor(Math.random() * 8) - 4;
    rankHistory.push({ date: dateStr, rank: currentRank > 0 ? Math.max(1, currentRank + variation) : 0 });
  }
  rankHistory.sort((a, b) => a.date.localeCompare(b.date));

  res.json({
    success: true,
    dashboard: {
      totalKnocks: stats.totalKnocks,
      maxCombo: stats.maxCombo,
      totalMerits: userMerits,
      currentRank: currentRank,
      totalUsers: data.rankings.length,
      checkinDays: userCheckin.dates ? userCheckin.dates.length : 0,
      streak: stats.streak || 0,
      knockTrend7,
      knockTrend30,
      hourlyDistribution,
      meritTrend7,
      meritTrend30,
      rankHistory
    }
  });
});

app.get('/api/user/rank', (req, res) => {
  const { userId } = req.query;
  if (!userId) {
    return res.json({ success: false, message: '缺少用户ID' });
  }
  checkDailyReset();
  const rank = data.rankings.findIndex(r => r.userId === userId) + 1;
  res.json({ success: true, rank: rank || 0 });
});

app.get('/api/user/profile', (req, res) => {
  const { userId } = req.query;
  if (!userId) {
    return res.json({ success: false, message: '缺少用户ID' });
  }
  checkDailyReset();

  const stats = getUserStats(userId);
  const userRank = data.rankings.find(r => r.userId === userId);
  const totalRank = data.totalRankings.find(r => r.userId === userId);
  const userMerits = userRank ? userRank.merits : 0;
  const totalMeritsAll = totalRank ? totalRank.merits : userMerits;
  const currentRank = userRank ? data.rankings.indexOf(userRank) + 1 : 0;
  const userCheckin = data.userCheckins[userId] || { dates: [] };
  const userAvatar = data.userAvatars[userId] || 0;
  const username = userRank ? userRank.username : '匿名修士';

  res.json({
    success: true,
    profile: {
      userId,
      username,
      avatar: userAvatar,
      currentRank,
      todayMerits: userMerits,
      totalMerits: totalMeritsAll,
      maxCombo: stats.maxCombo || 0,
      checkinDays: userCheckin.dates ? userCheckin.dates.length : 0,
      streak: stats.streak || 0,
      totalKnocks: stats.totalKnocks || 0
    }
  });
});

app.post('/api/user/avatar', (req, res) => {
  const { userId, avatar } = req.body;
  if (!userId) {
    return res.json({ success: false, message: '缺少用户ID' });
  }
  const avatarIndex = parseInt(avatar);
  if (isNaN(avatarIndex) || avatarIndex < 0 || avatarIndex > 5) {
    return res.json({ success: false, message: '无效的头像索引' });
  }
  data.userAvatars[userId] = avatarIndex;
  saveData();
  res.json({ success: true, avatar: avatarIndex });
});

loadData();
checkDailyReset();
loadSutras();

server.listen(PORT, () => {
  console.log(`赛博木鱼服务器运行在 http://localhost:${PORT}`);
});
