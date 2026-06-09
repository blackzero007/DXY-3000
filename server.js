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
  userSkins: {}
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
  
  const { userId, username } = req.body;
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
  
  saveData();
  
  res.json({
    success: true,
    userId: uid,
    totalMerits: data.totalMerits,
    todayMerits: data.todayMerits,
    userMerits: userRank.merits,
    rank: data.rankings.findIndex(r => r.userId === uid) + 1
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
    rank: data.rankings.findIndex(r => r.userId === userId) + 1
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

loadData();
checkDailyReset();
loadSutras();

app.listen(PORT, () => {
  console.log(`赛博木鱼服务器运行在 http://localhost:${PORT}`);
});
