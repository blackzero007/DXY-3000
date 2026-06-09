const http = require('http');
const fs = require('fs');

let log = '';

function logMsg(msg) {
  console.log(msg);
  log += msg + '\n';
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

async function test() {
  const testUserId = 'veteran_user_' + Date.now();
  const username = '老修行者';
  
  logMsg('=== 修复验证测试：老用户历史数据同步 ===\n');
  
  logMsg('第一步：通过敲击积累 200 功德和 25 连击...');
  for (let i = 0; i < 200; i++) {
    await postRequest('/api/knock', { 
      userId: testUserId, 
      username,
      combo: Math.min(i + 1, 25)
    });
  }
  
  await postRequest('/api/checkin', { userId: testUserId, username });
  
  const rankCheck = await getRequest(`/api/ranking?userId=${encodeURIComponent(testUserId)}`);
  const userMerits = rankCheck.userRank ? rankCheck.userRank.merits : 0;
  logMsg(`   用户总功德: ${userMerits}`);
  logMsg('');
  
  logMsg('第二步：模拟老用户场景 - 手动删除成就和统计数据...');
  const dataPath = 'data.json';
  const data = JSON.parse(fs.readFileSync(dataPath, 'utf8'));
  delete data.userAchievements[testUserId];
  delete data.userStats[testUserId];
  fs.writeFileSync(dataPath, JSON.stringify(data, null, 2));
  logMsg('   已删除用户成就和统计数据（模拟升级前的老用户）');
  logMsg('');
  
  logMsg('第三步：首次打开成就墙，获取用户成就数据...');
  const achievementsResult = await getRequest(`/api/user/achievements?userId=${encodeURIComponent(testUserId)}`);
  
  if (achievementsResult.success) {
    logMsg(`   总成就数: ${achievementsResult.stats.total}`);
    logMsg(`   已解锁: ${achievementsResult.stats.unlocked}`);
    logMsg(`   完成度: ${achievementsResult.stats.progress.toFixed(1)}%`);
    logMsg('');
    
    logMsg('   敲击类成就状态:');
    const knockAchievements = achievementsResult.achievements.filter(a => a.category === '敲击');
    knockAchievements.forEach(a => {
      const status = a.unlocked ? '✅ 已解锁' : '🔒 未解锁';
      logMsg(`     ${status} ${a.name} - 进度: ${a.progressText}`);
    });
    logMsg('');
    
    logMsg('   连击类成就状态:');
    const comboAchievements = achievementsResult.achievements.filter(a => a.category === '连击');
    comboAchievements.forEach(a => {
      const status = a.unlocked ? '✅ 已解锁' : '🔒 未解锁';
      logMsg(`     ${status} ${a.name} - 进度: ${a.progressText}`);
    });
    logMsg('');
    
    logMsg('   签到类成就状态:');
    const checkinAchievements = achievementsResult.achievements.filter(a => a.category === '签到');
    checkinAchievements.forEach(a => {
      const status = a.unlocked ? '✅ 已解锁' : '🔒 未解锁';
      logMsg(`     ${status} ${a.name} - 进度: ${a.progressText}`);
    });
    logMsg('');
    
    let allPassed = true;
    
    const firstKnock = achievementsResult.achievements.find(a => a.id === 'first_knock');
    if (firstKnock && firstKnock.unlocked) {
      logMsg('✅ 验证通过：初入佛门（1次敲击）成就已正确解锁');
    } else {
      logMsg('❌ 验证失败：初入佛门成就未解锁');
      allPassed = false;
    }
    
    const knock100 = achievementsResult.achievements.find(a => a.id === 'knock_100');
    if (knock100 && knock100.unlocked) {
      logMsg('✅ 验证通过：小有所成（100次敲击）成就已正确解锁');
    } else {
      logMsg('❌ 验证失败：小有所成成就未解锁');
      allPassed = false;
    }
    
    const totalKnocksProgress = knock100 ? parseInt(knock100.progressText.split(' / ')[0]) : 0;
    if (totalKnocksProgress >= 200) {
      logMsg(`✅ 验证通过：历史敲击次数已正确同步（${totalKnocksProgress}次）`);
    } else {
      logMsg(`❌ 验证失败：历史敲击次数仅 ${totalKnocksProgress} 次，应为 200+`);
      allPassed = false;
    }
    
    const combo10 = achievementsResult.achievements.find(a => a.id === 'combo_10');
    if (combo10 && combo10.unlocked) {
      logMsg('✅ 验证通过：连击新手（10连击）成就已正确解锁');
    } else {
      logMsg('❌ 验证失败：连击新手成就未解锁');
      allPassed = false;
    }
    
    const firstCheckin = achievementsResult.achievements.find(a => a.id === 'first_checkin');
    if (firstCheckin && firstCheckin.unlocked) {
      logMsg('✅ 验证通过：签到入门成就已正确解锁');
    } else {
      logMsg('❌ 验证失败：签到入门成就未解锁');
      allPassed = false;
    }
    
    logMsg('');
    if (allPassed) {
      logMsg('🎉 全部验证通过！修复成功！');
    } else {
      logMsg('⚠️ 存在验证失败项，请检查');
    }
    
  } else {
    logMsg('   获取成就数据失败:', achievementsResult.message);
  }
  
  logMsg('\n=== 测试完成 ===');
  fs.writeFileSync('test_fix_achievements_result.txt', log);
}

test().catch(err => {
  console.error(err);
  fs.writeFileSync('test_fix_achievements_result.txt', log + '\n错误: ' + err.message);
});
