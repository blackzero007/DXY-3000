class CyberMuyu {
  constructor() {
    this.userId = localStorage.getItem('cyberMuyuUserId') || null;
    this.username = localStorage.getItem('cyberMuyuUsername') || '';
    this.userMerits = parseInt(localStorage.getItem('cyberMuyuMerits') || '0');
    this.totalMerits = 0;
    this.todayMerits = 0;
    this.combo = 0;
    this.lastHitTime = 0;
    this.comboTimeout = null;
    this.audioContext = null;
    
    this.init();
  }

  init() {
    this.cacheElements();
    this.bindEvents();
    this.loadStats();
    this.loadRanking();
    this.startStatsPolling();
    this.updateUsernameDisplay();
  }

  cacheElements() {
    this.muyuEl = document.getElementById('muyu');
    this.stickContainer = document.getElementById('stickContainer');
    this.floatContainer = document.getElementById('floatContainer');
    this.totalMeritsEl = document.getElementById('totalMerits');
    this.todayMeritsEl = document.getElementById('todayMerits');
    this.userMeritsEl = document.getElementById('userMerits');
    this.rankingListEl = document.getElementById('rankingList');
    this.comboValueEl = document.getElementById('comboValue');
    this.comboBarFillEl = document.getElementById('comboBarFill');
    this.usernameInput = document.getElementById('usernameInput');
    this.saveNameBtn = document.getElementById('saveNameBtn');
  }

  bindEvents() {
    this.muyuEl.addEventListener('click', () => this.hit());
    this.saveNameBtn.addEventListener('click', () => this.saveUsername());
    this.usernameInput.addEventListener('keypress', (e) => {
      if (e.key === 'Enter') this.saveUsername();
    });
    
    document.addEventListener('keydown', (e) => {
      if (e.code === 'Space' && !e.repeat) {
        e.preventDefault();
        this.hit();
      }
    });
  }

  initAudio() {
    if (!this.audioContext) {
      this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
    }
  }

  playKnockSound() {
    this.initAudio();
    const ctx = this.audioContext;
    
    const now = ctx.currentTime;
    
    const osc1 = ctx.createOscillator();
    const gain1 = ctx.createGain();
    osc1.connect(gain1);
    gain1.connect(ctx.destination);
    
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(200, now);
    osc1.frequency.exponentialRampToValueAtTime(80, now + 0.15);
    
    gain1.gain.setValueAtTime(0.5, now);
    gain1.gain.exponentialRampToValueAtTime(0.01, now + 0.3);
    
    osc1.start(now);
    osc1.stop(now + 0.3);
    
    const osc2 = ctx.createOscillator();
    const gain2 = ctx.createGain();
    osc2.connect(gain2);
    gain2.connect(ctx.destination);
    
    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(150, now);
    osc2.frequency.exponentialRampToValueAtTime(60, now + 0.2);
    
    gain2.gain.setValueAtTime(0.3, now);
    gain2.gain.exponentialRampToValueAtTime(0.01, now + 0.25);
    
    osc2.start(now);
    osc2.stop(now + 0.25);
    
    const noiseBuffer = ctx.createBuffer(1, ctx.sampleRate * 0.1, ctx.sampleRate);
    const noiseData = noiseBuffer.getChannelData(0);
    for (let i = 0; i < noiseData.length; i++) {
      noiseData[i] = (Math.random() * 2 - 1) * 0.1;
    }
    
    const noise = ctx.createBufferSource();
    noise.buffer = noiseBuffer;
    const noiseGain = ctx.createGain();
    const noiseFilter = ctx.createBiquadFilter();
    noiseFilter.type = 'lowpass';
    noiseFilter.frequency.value = 1000;
    
    noise.connect(noiseFilter);
    noiseFilter.connect(noiseGain);
    noiseGain.connect(ctx.destination);
    
    noiseGain.gain.setValueAtTime(0.2, now);
    noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
    
    noise.start(now);
    noise.stop(now + 0.1);
  }

  hit() {
    const now = Date.now();
    
    if (now - this.lastHitTime < 500) {
      this.combo++;
    } else {
      this.combo = 1;
    }
    this.lastHitTime = now;
    
    this.updateCombo();
    this.playKnockSound();
    this.playHitAnimation();
    this.showFloatText();
    
    this.userMerits++;
    this.updateUserMerits();
    localStorage.setItem('cyberMuyuMerits', this.userMerits.toString());
    
    this.sendKnockToServer();
    
    clearTimeout(this.comboTimeout);
    this.comboTimeout = setTimeout(() => {
      this.combo = 0;
      this.updateCombo();
    }, 2000);
  }

  playHitAnimation() {
    this.muyuEl.classList.add('hitting');
    this.stickContainer.classList.add('hitting');
    
    setTimeout(() => {
      this.muyuEl.classList.remove('hitting');
      this.stickContainer.classList.remove('hitting');
    }, 100);
  }

  showFloatText() {
    const floatText = document.createElement('div');
    floatText.className = 'float-text';
    floatText.textContent = '+1 功德';
    
    const x = Math.random() * 100 - 50;
    const y = Math.random() * 30 - 15;
    
    floatText.style.left = `calc(50% + ${x}px)`;
    floatText.style.top = `calc(50% + ${y}px)`;
    
    this.floatContainer.appendChild(floatText);
    
    setTimeout(() => {
      floatText.remove();
    }, 1200);
  }

  updateCombo() {
    this.comboValueEl.textContent = this.combo;
    
    const maxCombo = 50;
    const percent = Math.min((this.combo / maxCombo) * 100, 100);
    this.comboBarFillEl.style.width = `${percent}%`;
  }

  updateUserMerits() {
    this.userMeritsEl.textContent = this.userMerits.toLocaleString();
  }

  async sendKnockToServer() {
    try {
      const response = await fetch('/api/knock', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          userId: this.userId,
          username: this.username
        })
      });
      
      const data = await response.json();
      
      if (data.userId && !this.userId) {
        this.userId = data.userId;
        localStorage.setItem('cyberMuyuUserId', this.userId);
      }
      
      this.totalMerits = data.totalMerits;
      this.todayMerits = data.todayMerits;
      this.updateStatsDisplay();
      
    } catch (e) {
      console.error('敲击请求失败:', e);
    }
  }

  async loadStats() {
    try {
      const response = await fetch('/api/stats');
      const data = await response.json();
      this.totalMerits = data.totalMerits;
      this.todayMerits = data.todayMerits;
      this.updateStatsDisplay();
    } catch (e) {
      console.error('加载统计数据失败:', e);
    }
  }

  async loadRanking() {
    try {
      const response = await fetch('/api/ranking');
      const data = await response.json();
      this.renderRanking(data.ranking);
    } catch (e) {
      console.error('加载排行榜失败:', e);
      this.rankingListEl.innerHTML = '<div class="ranking-loading">加载失败</div>';
    }
  }

  renderRanking(ranking) {
    if (!ranking || ranking.length === 0) {
      this.rankingListEl.innerHTML = '<div class="ranking-loading">暂无排行</div>';
      return;
    }
    
    const html = ranking.map(item => `
      <div class="ranking-item ${item.rank <= 3 ? 'top-' + item.rank : ''}">
        <div class="ranking-num">${item.rank}</div>
        <div class="ranking-name">${this.escapeHtml(item.username)}</div>
        <div class="ranking-score">${item.merits.toLocaleString()}</div>
      </div>
    `).join('');
    
    this.rankingListEl.innerHTML = html;
  }

  updateStatsDisplay() {
    this.totalMeritsEl.textContent = this.totalMerits.toLocaleString();
    this.todayMeritsEl.textContent = this.todayMerits.toLocaleString();
  }

  startStatsPolling() {
    setInterval(() => {
      this.loadStats();
      this.loadRanking();
    }, 5000);
  }

  saveUsername() {
    const name = this.usernameInput.value.trim();
    if (name) {
      this.username = name;
      localStorage.setItem('cyberMuyuUsername', name);
      this.updateUsernameDisplay();
      
      this.sendKnockToServer();
    }
  }

  updateUsernameDisplay() {
    if (this.username) {
      this.usernameInput.value = this.username;
    }
  }

  escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }
}

document.addEventListener('DOMContentLoaded', () => {
  new CyberMuyu();
});
