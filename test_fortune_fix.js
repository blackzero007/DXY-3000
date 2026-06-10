const fs = require('fs');
const path = require('path');
const http = require('http');
const { spawn } = require('child_process');

let log = '';
function logMsg(msg) { console.log(msg); log += msg + '\n'; }

const DATA_FILE = path.join(__dirname, 'data.json');
const today = new Date().toISOString().split('T')[0];

const FORTUNE_PRESETS = {
  great:  { id: 'great',  name: '大吉', multiplier: 1.5, icon: '🌟', color: '#ffd700' },
  good:   { id: 'good',   name: '吉',   multiplier: 1.2, icon: '🍀', color: '#ff8c00' },
  middle: { id: 'middle', name: '中吉', multiplier: 1.0, icon: '🙏', color: '#00ced1' },
  small:  { id: 'small',  name: '小吉', multiplier: 0.8, icon: '🌿', color: '#87ceeb' },
  bad:    { id: 'bad',    name: '凶',   multiplier: 0.5, icon: '💀', color: '#dc143c' }
};

function prepareData(users) {
  const data = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
  if (!data.userDailyFortunes) data.userDailyFortunes = {};
  if (!data.meritFractionAccumulator) data.meritFractionAccumulator = {};
  for (const [uid, fortuneId] of Object.entries(users)) {
    const t = FORTUNE_PRESETS[fortuneId];
    data.userDailyFortunes[uid] = {
      date: today, fortuneId: t.id, fortuneName: t.name,
      multiplier: t.multiplier, icon: t.icon, color: t.color, drawnAt: new Date().toISOString()
    };
    data.meritFractionAccumulator[uid] = 0;
    const idx = data.rankings.findIndex(r => r.userId === uid);
    if (idx >= 0) data.rankings.splice(idx, 1);
  }
  fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));
}

function postRequest(urlPath, data) {
  return new Promise((resolve, reject) => {
    const postData = JSON.stringify(data);
    const opts = {
      hostname: 'localhost', port: 3000, path: urlPath, method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(postData) }
    };
    const req = http.request(opts, res => {
      let body = '';
      res.on('data', c => body += c);
      res.on('end', () => { try { resolve(JSON.parse(body)); } catch (e) { resolve(body); } });
    });
    req.on('error', reject);
    req.write(postData);
    req.end();
  });
}

async function runTests() {
  logMsg('\n========== 修复验证：小吉/凶倍率正确生效 ==========\n');
  let allPass = true;

  try {
    logMsg('【A】小吉 0.8x：连续敲击10次，期望总功德=8');
    prepareData({ test_small: 'small' });
    const server1 = spawn('node', ['server.js'], { cwd: __dirname, stdio: 'ignore' });
    await new Promise(r => setTimeout(r, 2000));
    let totalA = 0;
    const seqA = [];
    for (let i = 1; i <= 10; i++) {
      const r = await postRequest('/api/knock', { userId: 'test_small' });
      totalA += r.earnedMerits;
      seqA.push(r.earnedMerits);
    }
    logMsg(`  earned序列: [${seqA.join(',')}]`);
    logMsg(`  10次累计: ${totalA} 功德 (期望 8)`);
    if (totalA === 8) { logMsg('  ✅ 通过：小吉累积效果正确'); } else { logMsg('  ❌ 失败'); allPass = false; }
    server1.kill('SIGKILL');
    await new Promise(r => setTimeout(r, 500));

    logMsg('');
    logMsg('【B】凶 0.5x：连续敲击10次，期望总功德=5');
    prepareData({ test_bad: 'bad' });
    const server2 = spawn('node', ['server.js'], { cwd: __dirname, stdio: 'ignore' });
    await new Promise(r => setTimeout(r, 2000));
    let totalB = 0;
    const seqB = [];
    for (let i = 1; i <= 10; i++) {
      const r = await postRequest('/api/knock', { userId: 'test_bad' });
      totalB += r.earnedMerits;
      seqB.push(r.earnedMerits);
    }
    logMsg(`  earned序列: [${seqB.join(',')}]`);
    logMsg(`  10次累计: ${totalB} 功德 (期望 5)`);
    if (totalB === 5) { logMsg('  ✅ 通过：凶累积效果正确'); } else { logMsg('  ❌ 失败'); allPass = false; }
    server2.kill('SIGKILL');
    await new Promise(r => setTimeout(r, 500));

    logMsg('');
    logMsg('【C】大吉 1.5x：连续敲击10次，期望总功德=15');
    prepareData({ test_great: 'great' });
    const server3 = spawn('node', ['server.js'], { cwd: __dirname, stdio: 'ignore' });
    await new Promise(r => setTimeout(r, 2000));
    let totalC = 0;
    const seqC = [];
    for (let i = 1; i <= 10; i++) {
      const r = await postRequest('/api/knock', { userId: 'test_great' });
      totalC += r.earnedMerits;
      seqC.push(r.earnedMerits);
    }
    logMsg(`  earned序列: [${seqC.join(',')}]`);
    logMsg(`  10次累计: ${totalC} 功德 (期望 15)`);
    if (totalC === 15) { logMsg('  ✅ 通过：大吉累积效果正确'); } else { logMsg('  ❌ 失败'); allPass = false; }
    server3.kill('SIGKILL');
    await new Promise(r => setTimeout(r, 500));

    logMsg('');
    logMsg('【D】吉 1.2x：连续敲击10次，期望总功德=12');
    prepareData({ test_good: 'good' });
    const server4 = spawn('node', ['server.js'], { cwd: __dirname, stdio: 'ignore' });
    await new Promise(r => setTimeout(r, 2000));
    let totalD = 0;
    const seqD = [];
    for (let i = 1; i <= 10; i++) {
      const r = await postRequest('/api/knock', { userId: 'test_good' });
      totalD += r.earnedMerits;
      seqD.push(r.earnedMerits);
    }
    logMsg(`  earned序列: [${seqD.join(',')}]`);
    logMsg(`  10次累计: ${totalD} 功德 (期望 12)`);
    if (totalD === 12) { logMsg('  ✅ 通过：吉累积效果正确'); } else { logMsg('  ❌ 失败'); allPass = false; }
    server4.kill('SIGKILL');
    await new Promise(r => setTimeout(r, 500));

    logMsg('');
    logMsg('【E】中吉 1.0x：连续敲击10次，期望总功德=10');
    prepareData({ test_middle: 'middle' });
    const server5 = spawn('node', ['server.js'], { cwd: __dirname, stdio: 'ignore' });
    await new Promise(r => setTimeout(r, 2000));
    let totalE = 0;
    const seqE = [];
    for (let i = 1; i <= 10; i++) {
      const r = await postRequest('/api/knock', { userId: 'test_middle' });
      totalE += r.earnedMerits;
      seqE.push(r.earnedMerits);
    }
    logMsg(`  earned序列: [${seqE.join(',')}]`);
    logMsg(`  10次累计: ${totalE} 功德 (期望 10)`);
    if (totalE === 10) { logMsg('  ✅ 通过：中吉累积效果正确'); } else { logMsg('  ❌ 失败'); allPass = false; }
    server5.kill('SIGKILL');
    await new Promise(r => setTimeout(r, 500));

    logMsg('');
    logMsg('【总结】');
    logMsg(allPass ? '  🎉 全部 5 种运势倍率验证通过！' : '  ⚠️  存在失败项，请检查。');

    logMsg('\n========== 修复验证完成 ==========');
    fs.writeFileSync(path.join(__dirname, 'test_fortune_fix_result.txt'), log, 'utf8');

  } catch (err) {
    logMsg('❌ 错误: ' + err.message);
    logMsg(err.stack);
    process.exit(1);
  }
}

runTests();
