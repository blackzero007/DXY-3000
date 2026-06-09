const express = require('express');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

const DATA_FILE = path.join(__dirname, 'data.json');

let data = {
  totalMerits: 0,
  todayMerits: 0,
  lastResetDate: new Date().toDateString(),
  rankings: []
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

loadData();
checkDailyReset();

app.listen(PORT, () => {
  console.log(`赛博木鱼服务器运行在 http://localhost:${PORT}`);
});
