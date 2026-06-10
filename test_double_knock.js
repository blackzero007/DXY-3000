const http = require('http');
const WebSocket = require('ws');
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

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function test() {
  logMsg('=== 测试修复：房间内敲击是否只增加一次功德 ===\n');
  
  const userId = 'test_double_knock_user';
  const username = '双重计数测试用户';
  
  logMsg('1. 获取初始全局功德...');
  const statsBefore = await getRequest('/api/stats');
  logMsg('   初始总功德: ' + statsBefore.totalMerits);
  logMsg('');
  
  logMsg('2. 创建房间并通过WebSocket连接...');
  const createResult = await postRequest('/api/room/create', {
    userId,
    username,
    roomName: '双重计数测试房'
  });
  const roomId = createResult.room.id;
  logMsg('   房间ID: ' + roomId);
  
  const ws = new WebSocket('ws://localhost:3000');
  let wsKnockCount = 0;
  
  ws.on('message', (data) => {
    const msg = JSON.parse(data);
    if (msg.type === 'member_knocked' && msg.userId === userId) {
      wsKnockCount++;
    }
  });
  
  await sleep(500);
  
  ws.send(JSON.stringify({
    type: 'join_room',
    roomId: roomId,
    userId: userId,
    username: username
  }));
  
  await sleep(500);
  
  logMsg('3. 通过WebSocket敲击10次（模拟房间内敲击）...');
  const statsBeforeWs = await getRequest('/api/stats');
  logMsg('   敲击前总功德: ' + statsBeforeWs.totalMerits);
  
  for (let i = 0; i < 10; i++) {
    ws.send(JSON.stringify({
      type: 'knock',
      userId: userId,
      username: username,
      combo: i + 1
    }));
    await sleep(50);
  }
  
  await sleep(500);
  
  const statsAfterWs = await getRequest('/api/stats');
  const wsIncrease = statsAfterWs.totalMerits - statsBeforeWs.totalMerits;
  logMsg('   敲击后总功德: ' + statsAfterWs.totalMerits);
  logMsg('   增加量: ' + wsIncrease + ' (预期: 10)');
  logMsg('   WebSocket收到的敲击消息数: ' + wsKnockCount + ' (预期: 10)');
  logMsg('   结果: ' + (wsIncrease === 10 ? '✓ 正确，只增加一次' : '✗ 错误，增加了 ' + wsIncrease + ' 次'));
  logMsg('');
  
  logMsg('4. 离开房间后通过HTTP敲击5次（普通模式）...');
  await postRequest('/api/room/leave', { roomId, userId });
  ws.close();
  
  await sleep(200);
  
  const statsBeforeHttp = await getRequest('/api/stats');
  logMsg('   敲击前总功德: ' + statsBeforeHttp.totalMerits);
  
  for (let i = 0; i < 5; i++) {
    await postRequest('/api/knock', { userId, username, combo: i + 1 });
  }
  
  const statsAfterHttp = await getRequest('/api/stats');
  const httpIncrease = statsAfterHttp.totalMerits - statsBeforeHttp.totalMerits;
  logMsg('   敲击后总功德: ' + statsAfterHttp.totalMerits);
  logMsg('   增加量: ' + httpIncrease + ' (预期: 5)');
  logMsg('   结果: ' + (httpIncrease === 5 ? '✓ 正确，只增加一次' : '✗ 错误，增加了 ' + httpIncrease + ' 次'));
  logMsg('');
  
  logMsg('5. 验证房间内功德统计...');
  const roomInfo = await getRequest(`/api/room/info?roomId=${roomId}`);
  if (roomInfo.success) {
    const roomMember = roomInfo.room.members.find(m => m.userId === userId);
    logMsg('   用户在房间内的功德: ' + (roomMember ? roomMember.merits : '未知') + ' (预期: 10)');
    logMsg('   房间总功德: ' + roomInfo.room.totalMerits + ' (预期: 10)');
  }
  logMsg('');
  
  logMsg('=== 测试完成 ===');
  
  fs.writeFileSync('test_double_knock_result.txt', log);
}

test().catch(err => {
  console.error(err);
  fs.writeFileSync('test_double_knock_result.txt', log + '\n错误: ' + err.message);
});
