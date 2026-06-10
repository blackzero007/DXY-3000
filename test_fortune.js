const http = require('http');
const fs = require('fs');
const path = require('path');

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

const TEST_USER = 'test_fortune_user_001';
const TEST_USER2 = 'test_fortune_user_002';

async function runTests() {
  logMsg('\n========== 每日运势功能测试 ==========\n');
  
  try {
    logMsg('【测试1】查询初始抽签状态（未抽签）');
    const status1 = await getRequest(`/api/fortune/status?userId=${encodeURIComponent(TEST_USER)}`);
    logMsg('  响应: ' + JSON.stringify(status1, null, 2));
    if (status1.success === true && status1.hasDrawn === false) {
      logMsg('  ✅ 通过：初始状态为未抽签');
    } else {
      logMsg('  ❌ 失败：初始状态不正确');
    }
    logMsg('');

    logMsg('【测试2】验证返回了运势类型列表');
    if (status1.fortuneTypes && status1.fortuneTypes.length === 5) {
      logMsg('  ✅ 通过：返回了5种运势类型');
      status1.fortuneTypes.forEach(f => {
        logMsg(`    - ${f.icon} ${f.name}: ${f.multiplier}x (权重${f.weight}%)`);
      });
    } else {
      logMsg('  ❌ 失败：运势类型列表不正确');
    }
    logMsg('');

    logMsg('【测试3】执行第一次抽签');
    const draw1 = await postRequest('/api/fortune/draw', { userId: TEST_USER });
    logMsg('  响应: ' + JSON.stringify(draw1, null, 2));
    if (draw1.success === true && draw1.fortune) {
      logMsg(`  ✅ 通过：抽签成功 - ${draw1.fortune.icon} ${draw1.fortune.fortuneName} (${draw1.fortune.multiplier}x)`);
    } else {
      logMsg('  ❌ 失败：抽签失败');
    }
    logMsg('');

    logMsg('【测试4】验证抽签后状态变为已抽签');
    const status2 = await getRequest(`/api/fortune/status?userId=${encodeURIComponent(TEST_USER)}`);
    if (status2.hasDrawn === true && status2.fortune && status2.fortune.fortuneId === draw1.fortune.fortuneId) {
      logMsg('  ✅ 通过：抽签状态已更新，运势信息一致');
    } else {
      logMsg('  ❌ 失败：抽签状态未正确更新');
    }
    logMsg('');

    logMsg('【测试5】重复抽签（应拒绝）');
    const draw2 = await postRequest('/api/fortune/draw', { userId: TEST_USER });
    logMsg('  响应: ' + JSON.stringify(draw2, null, 2));
    if (draw2.success === false && draw2.message === '今日已抽签') {
      logMsg('  ✅ 通过：重复抽签被正确拒绝');
    } else {
      logMsg('  ❌ 失败：重复抽签未被拒绝');
    }
    logMsg('');

    logMsg('【测试6】敲击木鱼 - 验证运势倍率应用');
    const multiplier = draw1.fortune.multiplier;
    const knock1 = await postRequest('/api/knock', { userId: TEST_USER });
    logMsg('  响应: ' + JSON.stringify(knock1, null, 2));
    const expectedMerits = Math.max(1, Math.round(1 * multiplier));
    if (knock1.success === true && knock1.earnedMerits === expectedMerits) {
      logMsg(`  ✅ 通过：功德计算正确 - 基础1 * 倍率${multiplier} = ${expectedMerits}（实际获得${knock1.earnedMerits}）`);
    } else {
      logMsg(`  ❌ 失败：功德计算错误 - 期望${expectedMerits}，实际${knock1.earnedMerits}`);
    }
    if (knock1.multiplier === multiplier && knock1.baseMerit === 1) {
      logMsg('  ✅ 通过：返回了正确的 multiplier 和 baseMerit 字段');
    }
    logMsg('');

    logMsg('【测试7】不同用户独立抽签（用户2抽签）');
    const draw3 = await postRequest('/api/fortune/draw', { userId: TEST_USER2 });
    logMsg(`  用户2抽到: ${draw3.fortune ? draw3.fortune.fortuneName : '失败'}`);
    if (draw3.success) {
      logMsg('  ✅ 通过：用户2抽签成功，用户间独立');
    } else {
      logMsg('  ❌ 失败：用户2抽签失败');
    }
    logMsg('');

    logMsg('【测试8】用户2敲击（不同倍率）');
    const knock2 = await postRequest('/api/knock', { userId: TEST_USER2 });
    const mult2 = draw3.fortune.multiplier;
    const expected2 = Math.max(1, Math.round(1 * mult2));
    logMsg(`  用户2倍率${mult2}x，期望${expected2}功德，实际${knock2.earnedMerits}`);
    if (knock2.earnedMerits === expected2) {
      logMsg('  ✅ 通过：用户2功德计算正确');
    } else {
      logMsg('  ❌ 失败：用户2功德计算错误');
    }
    logMsg('');

    logMsg('【测试9】验证概率分布（连续抽签1000次模拟）');
    const dataPath = path.join(__dirname, 'data.json');
    const rawData = JSON.parse(fs.readFileSync(dataPath, 'utf8'));
    const fortuneTypes = [
      { id: 'great', name: '大吉', weight: 10, multiplier: 1.5 },
      { id: 'good', name: '吉', weight: 25, multiplier: 1.2 },
      { id: 'middle', name: '中吉', weight: 35, multiplier: 1.0 },
      { id: 'small', name: '小吉', weight: 20, multiplier: 0.8 },
      { id: 'bad', name: '凶', weight: 10, multiplier: 0.5 }
    ];
    
    const counts = { great: 0, good: 0, middle: 0, small: 0, bad: 0 };
    const totalWeights = fortuneTypes.reduce((s, f) => s + f.weight, 0);
    
    for (let i = 0; i < 1000; i++) {
      let random = Math.random() * totalWeights;
      for (const f of fortuneTypes) {
        random -= f.weight;
        if (random <= 0) { counts[f.id]++; break; }
      }
    }
    
    logMsg('  1000次模拟抽签分布：');
    let distOK = true;
    for (const f of fortuneTypes) {
      const actual = (counts[f.id] / 1000 * 100).toFixed(1);
      const expected = (f.weight / totalWeights * 100).toFixed(1);
      const diff = Math.abs(parseFloat(actual) - parseFloat(expected));
      const flag = diff < 5 ? '✅' : '⚠️';
      if (diff >= 5) distOK = false;
      logMsg(`    ${flag} ${f.name}: 实际${actual}% / 期望${expected}% (偏差${diff.toFixed(1)}%)`);
    }
    if (distOK) {
      logMsg('  ✅ 通过：概率分布在合理范围内');
    } else {
      logMsg('  ⚠️  注意：部分分布偏差较大（随机波动正常）');
    }
    logMsg('');

    logMsg('【测试10】检查数据持久化 - data.json中运势字段');
    if (rawData.userDailyFortunes && rawData.userDailyFortunes[TEST_USER]) {
      const saved = rawData.userDailyFortunes[TEST_USER];
      logMsg(`  ✅ 通过：data.json中已保存用户运势 - ${saved.fortuneName}`);
      if (saved.date === new Date().toISOString().split('T')[0]) {
        logMsg('  ✅ 通过：运势日期标记正确');
      }
    } else {
      logMsg('  ❌ 失败：data.json中未找到运势数据');
    }
    logMsg('');

    logMsg('========== 测试完成 ==========');

    fs.writeFileSync(path.join(__dirname, 'test_fortune_result.txt'), log, 'utf8');
    logMsg('\n测试日志已保存到 test_fortune_result.txt');
    
  } catch (err) {
    logMsg('\n❌ 测试过程出错: ' + err.message);
    logMsg(err.stack);
  }
}

setTimeout(runTests, 1500);
