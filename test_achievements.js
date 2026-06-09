const http = require('http');
const fs = require('fs');

let log = '';

function logMsg(msg) {
  console.log(msg);
  log += msg + '\n';
}

function postRequest(path, data) {
  return new Promise((resolve, reject) => {
    const postData = JSON.stringify(data);
    const options = {
      hostname: 'localhost',
      port: 3000,
      path: path,
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(postData)
      }
    };
    
    const req = http.request(options, (res) => {
      let body = '';
      res.on('data', (chunk) => body += chunk);
      res.on('end', () => {
        try {
          resolve(JSON.parse(body));
        } catch (e) {
          resolve(body);
        }
      });
    });
    
    req.on('error', reject);
    req.write(postData);
    req.end();
  });
}

function getRequest(path) {
  return new Promise((resolve, reject) => {
    const options = {
      hostname: 'localhost',
      port: 3000,
      path: path,
      method: 'GET'
    };
    
    const req = http.request(options, (res) => {
      let body = '';
      res.on('data', (chunk) => body += chunk);
      res.on('end', () => {
        try {
          resolve(JSON.parse(body));
        } catch (e) {
          resolve(body);
        }
      });
    });
    
    req.on('error', reject);
    req.end();
  });
}

async function test() {
  const userId = 'test_user_achievements';
  const username = '成就测试用户';
  
  logMsg('=== 成就系统测试 ===\n');
  
  logMsg('1. 获取所有成就定义...');
  const allAchievements = await getRequest('/api/achievements');
  logMsg(`   成就总数: ${allAchievements.achievements?.length || 0}`);
  if (allAchievements.achievements && allAchievements.achievements.length > 0) {
    logMsg('   部分成就:');
    allAchievements.achievements.slice(0, 3).forEach(a => {
      logMsg(`     - ${a.name} (${a.category}, ${a.rarity})`);
    });
  }
  logMsg('');
  
  logMsg('2. 获取用户成就状态...');
  const userAchBefore = await getRequest(`/api/user/achievements?userId=${encodeURIComponent(userId)}`);
  logMsg(`   已解锁: ${userAchBefore.stats?.unlocked || 0} / ${userAchBefore.stats?.total || 0}`);
  logMsg('');
  
  logMsg('3. 敲击1次木鱼测试成就解锁...');
  const knock1 = await postRequest('/api/knock', { userId, username });
  logMsg(`   敲击成功: ${knock1.success ? '是' : '否'}`);
  logMsg(`   新解锁成就数: ${knock1.newlyUnlockedAchievements?.length || 0}`);
  if (knock1.newlyUnlockedAchievements && knock1.newlyUnlockedAchievements.length > 0) {
    knock1.newlyUnlockedAchievements.forEach(a => {
      logMsg(`     ✨ 解锁: ${a.name}`);
    });
  }
  logMsg('');
  
  logMsg('4. 敲击100次测试更多成就...');
  let lastResult;
  let totalUnlocked = 0;
  for (let i = 0; i < 99; i++) {
    lastResult = await postRequest('/api/knock', { userId, username, combo: i + 2 });
    if (lastResult.newlyUnlockedAchievements) {
      totalUnlocked += lastResult.newlyUnlockedAchievements.length;
      lastResult.newlyUnlockedAchievements.forEach(a => {
        logMsg(`   ✨ 解锁成就: ${a.name}`);
      });
    }
  }
  logMsg(`   本轮新解锁成就数: ${totalUnlocked}`);
  logMsg('');
  
  logMsg('5. 再次获取用户成就状态...');
  const userAchAfter = await getRequest(`/api/user/achievements?userId=${encodeURIComponent(userId)}`);
  logMsg(`   已解锁: ${userAchAfter.stats?.unlocked || 0} / ${userAchAfter.stats?.total || 0}`);
  logMsg(`   完成度: ${userAchAfter.stats?.progress?.toFixed(1) || 0}%`);
  logMsg('');
  
  if (userAchAfter.achievements) {
    logMsg('6. 成就详情:');
    userAchAfter.achievements.forEach(a => {
      const status = a.unlocked ? '✅' : '🔒';
      logMsg(`   ${status} ${a.name} - ${a.progressText}`);
    });
  }
  logMsg('');
  
  logMsg('7. 测试签到成就...');
  const checkinResult = await postRequest('/api/checkin', { userId, username });
  logMsg(`   签到成功: ${checkinResult.success ? '是' : '否'}`);
  if (checkinResult.newlyUnlockedAchievements && checkinResult.newlyUnlockedAchievements.length > 0) {
    checkinResult.newlyUnlockedAchievements.forEach(a => {
      logMsg(`     ✨ 解锁: ${a.name}`);
    });
  }
  logMsg('');
  
  logMsg('=== 测试完成 ===');
  
  fs.writeFileSync('test_achievements_result.txt', log);
}

test().catch(err => {
  console.error(err);
  fs.writeFileSync('test_achievements_result.txt', log + '\n错误: ' + err.message);
});
