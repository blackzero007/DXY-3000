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
  logMsg('=== 测试多人在线共修功能 ===\n');
  
  const user1Id = 'test_user_room_1';
  const user1Name = '测试修士甲';
  const user2Id = 'test_user_room_2';
  const user2Name = '测试修士乙';
  
  logMsg('1. 获取活跃房间列表...');
  const roomListBefore = await getRequest('/api/room/list');
  logMsg('   当前房间数: ' + (roomListBefore.rooms?.length || 0));
  logMsg('');
  
  logMsg('2. 用户1创建房间...');
  const createResult = await postRequest('/api/room/create', {
    userId: user1Id,
    username: user1Name,
    roomName: '测试共修房'
  });
  logMsg('   创建结果: ' + (createResult.success ? '成功' : '失败 - ' + createResult.message));
  let roomId = null;
  if (createResult.success) {
    roomId = createResult.room.id;
    logMsg('   房间ID: ' + roomId);
    logMsg('   房间名: ' + createResult.room.name);
    logMsg('   房间成员数: ' + createResult.room.memberCount);
  }
  logMsg('');
  
  if (!roomId) {
    logMsg('房间创建失败，终止测试');
    fs.writeFileSync('test_room_result.txt', log);
    return;
  }
  
  logMsg('3. 用户2加入房间...');
  const joinResult = await postRequest('/api/room/join', {
    roomId: roomId,
    userId: user2Id,
    username: user2Name
  });
  logMsg('   加入结果: ' + (joinResult.success ? '成功' : '失败 - ' + joinResult.message));
  if (joinResult.success) {
    logMsg('   房间成员数: ' + joinResult.room.memberCount);
    logMsg('   房间总功德: ' + joinResult.room.totalMerits);
  }
  logMsg('');
  
  logMsg('4. 获取房间信息验证...');
  const roomInfo = await getRequest(`/api/room/info?roomId=${roomId}`);
  logMsg('   房间信息获取: ' + (roomInfo.success ? '成功' : '失败'));
  if (roomInfo.success) {
    logMsg('   房间成员数: ' + roomInfo.room.memberCount);
    logMsg('   成员列表: ' + roomInfo.room.members.map(m => m.username).join(', '));
    logMsg('   房间总功德: ' + roomInfo.room.totalMerits);
  }
  logMsg('');
  
  logMsg('5. 建立 WebSocket 连接测试实时敲击广播...');
  
  const ws1 = new WebSocket('ws://localhost:3000');
  const ws2 = new WebSocket('ws://localhost:3000');
  
  const ws1Messages = [];
  const ws2Messages = [];
  
  ws1.on('message', (data) => {
    const msg = JSON.parse(data);
    ws1Messages.push(msg);
    logMsg('   [WS1收到] ' + msg.type + (msg.username ? ' - ' + msg.username : '') + (msg.merits !== undefined ? ' - 功德:' + msg.merits : ''));
  });
  
  ws2.on('message', (data) => {
    const msg = JSON.parse(data);
    ws2Messages.push(msg);
    logMsg('   [WS2收到] ' + msg.type + (msg.username ? ' - ' + msg.username : '') + (msg.merits !== undefined ? ' - 功德:' + msg.merits : ''));
  });
  
  await sleep(500);
  
  logMsg('   WS1 加入房间...');
  ws1.send(JSON.stringify({
    type: 'join_room',
    roomId: roomId,
    userId: user1Id,
    username: user1Name
  }));
  
  await sleep(500);
  
  logMsg('   WS2 加入房间...');
  ws2.send(JSON.stringify({
    type: 'join_room',
    roomId: roomId,
    userId: user2Id,
    username: user2Name
  }));
  
  await sleep(500);
  
  logMsg('   用户1敲击5次...');
  for (let i = 0; i < 5; i++) {
    ws1.send(JSON.stringify({
      type: 'knock',
      userId: user1Id,
      username: user1Name,
      combo: i + 1
    }));
    await sleep(100);
  }
  
  await sleep(500);
  
  logMsg('   用户2敲击3次...');
  for (let i = 0; i < 3; i++) {
    ws2.send(JSON.stringify({
      type: 'knock',
      userId: user2Id,
      username: user2Name,
      combo: i + 1
    }));
    await sleep(100);
  }
  
  await sleep(1000);
  
  logMsg('');
  logMsg('6. 验证敲击广播结果...');
  const user1Knocks = ws2Messages.filter(m => m.type === 'member_knocked' && m.userId === user1Id).length;
  const user2Knocks = ws1Messages.filter(m => m.type === 'member_knocked' && m.userId === user2Id).length;
  logMsg('   用户2收到用户1敲击广播: ' + user1Knocks + ' 次 (预期 5 次)');
  logMsg('   用户1收到用户2敲击广播: ' + user2Knocks + ' 次 (预期 3 次)');
  logMsg('');
  
  logMsg('7. 获取最终房间状态...');
  const finalRoomInfo = await getRequest(`/api/room/info?roomId=${roomId}`);
  if (finalRoomInfo.success) {
    logMsg('   房间总功德: ' + finalRoomInfo.room.totalMerits + ' (预期 8)');
    finalRoomInfo.room.members.forEach(m => {
      logMsg('   - ' + m.username + ': ' + m.merits + ' 功德');
    });
  }
  logMsg('');
  
  logMsg('8. 验证全局功德同步...');
  const stats = await getRequest('/api/stats');
  logMsg('   全局总功德: ' + stats.totalMerits);
  logMsg('   今日功德: ' + stats.todayMerits);
  logMsg('');
  
  logMsg('9. 用户2离开房间...');
  const leaveResult = await postRequest('/api/room/leave', {
    roomId: roomId,
    userId: user2Id
  });
  logMsg('   离开结果: ' + (leaveResult.success ? '成功' : '失败'));
  
  const roomAfterLeave = await getRequest(`/api/room/info?roomId=${roomId}`);
  if (roomAfterLeave.success) {
    logMsg('   剩余成员数: ' + roomAfterLeave.room.memberCount);
  }
  logMsg('');
  
  logMsg('10. 再次获取活跃房间列表...');
  const roomListAfter = await getRequest('/api/room/list');
  logMsg('    当前房间数: ' + (roomListAfter.rooms?.length || 0));
  if (roomListAfter.rooms && roomListAfter.rooms.length > 0) {
    const testRoom = roomListAfter.rooms.find(r => r.id === roomId);
    if (testRoom) {
      logMsg('    测试房间 - 成员数: ' + testRoom.memberCount + ', 总功德: ' + testRoom.totalMerits);
    }
  }
  logMsg('');
  
  ws1.close();
  ws2.close();
  
  logMsg('=== 测试完成 ===');
  
  fs.writeFileSync('test_room_result.txt', log);
}

test().catch(err => {
  console.error(err);
  fs.writeFileSync('test_room_result.txt', log + '\n错误: ' + err.message);
});
