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
    this.hasCheckedInToday = false;
    this.checkinStreak = 0;
    this.checkinCalendar = null;
    this.checkinMap = {};
    
    this.currentSkin = localStorage.getItem('cyberMuyuSkin') || 'default';
    
    this.skins = {
      default: {
        name: '棕色木鱼',
        description: '经典传统木鱼'
      },
      gold: {
        name: '金色木鱼',
        description: '尊贵黄金质感'
      },
      jade: {
        name: '玉石木鱼',
        description: '翡翠玉石材质'
      },
      cyber: {
        name: '赛博电子',
        description: '未来科技风格'
      }
    };
    
    this.init();
  }

  init() {
    this.ensureUserId();
    this.cacheElements();
    this.bindEvents();
    this.initSkin();
    this.loadStats();
    this.loadRanking();
    this.startStatsPolling();
    this.updateUsernameDisplay();
    this.loadCheckinStatus();
    this.loadSutras();
    this.loadUserSkin();
  }

  ensureUserId() {
    if (!this.userId) {
      this.userId = 'user_' + Math.random().toString(36).substr(2, 9) + '_' + Date.now();
      localStorage.setItem('cyberMuyuUserId', this.userId);
    }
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
    this.checkinBtn = document.getElementById('checkinBtn');
    this.streakDaysEl = document.getElementById('streakDays');
    this.checkinModal = document.getElementById('checkinModal');
    this.checkinCloseBtn = document.getElementById('checkinCloseBtn');
    this.checkinActionBtn = document.getElementById('checkinActionBtn');
    this.checkinAlreadyDone = document.getElementById('checkinAlreadyDone');
    this.modalStreakDaysEl = document.getElementById('modalStreakDays');
    this.daysUntil7El = document.getElementById('daysUntil7');
    this.calendarMonthEl = document.getElementById('calendarMonth');
    this.calendarDaysEl = document.getElementById('calendarDays');
    this.checkinRewardPopup = document.getElementById('checkinRewardPopup');
    this.rewardAmountEl = document.getElementById('rewardAmount');
    this.rewardPopupBonus = document.getElementById('rewardPopupBonus');
    this.rewardStreakEl = document.getElementById('rewardStreak');
    this.rewardPopupClose = document.getElementById('rewardPopupClose');
    
    this.sutraDisplayEl = document.getElementById('sutraDisplay');
    this.sutraTextEl = document.getElementById('sutraText');
    this.sutraSourceEl = document.getElementById('sutraSource');
    this.sutraList = [];
    this.currentSutraIndex = -1;
    this.isSutraAnimating = false;
    this.pendingSutraRotations = 0;
    
    this.skinListEl = document.getElementById('skinList');
    this.skinItems = [];
  }

  bindEvents() {
    this.muyuEl.addEventListener('click', () => this.hit());
    this.saveNameBtn.addEventListener('click', () => this.saveUsername());
    this.usernameInput.addEventListener('keypress', (e) => {
      if (e.key === 'Enter') this.saveUsername();
    });
    
    if (this.skinListEl) {
      this.skinItems = this.skinListEl.querySelectorAll('.skin-item');
      this.skinItems.forEach(item => {
        item.addEventListener('click', () => {
          const skinId = item.dataset.skin;
          this.changeSkin(skinId);
        });
      });
    }
    
    this.checkinBtn.addEventListener('click', () => this.openCheckinModal());
    this.checkinCloseBtn.addEventListener('click', () => this.closeCheckinModal());
    this.checkinActionBtn.addEventListener('click', () => this.doCheckin());
    this.rewardPopupClose.addEventListener('click', () => this.closeRewardPopup());
    
    this.checkinModal.addEventListener('click', (e) => {
      if (e.target === this.checkinModal) {
        this.closeCheckinModal();
      }
    });
    
    this.checkinRewardPopup.addEventListener('click', (e) => {
      if (e.target === this.checkinRewardPopup) {
        this.closeRewardPopup();
      }
    });
    
    document.addEventListener('keydown', (e) => {
      if (e.code === 'Space' && !e.repeat) {
        e.preventDefault();
        this.hit();
      }
      if (e.code === 'Escape' && !e.repeat) {
        if (this.checkinRewardPopup.classList.contains('active')) {
          this.closeRewardPopup();
        } else if (this.checkinModal.classList.contains('active')) {
          this.closeCheckinModal();
        }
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
    this.rotateSutra();
    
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

  async loadCheckinStatus() {
    if (!this.userId) return;
    
    this.ensureLocalCalendar();
    this.updateStreakDisplay();
    this.updateCheckinButtonState();
    
    try {
      const response = await fetch(`/api/checkin/status?userId=${encodeURIComponent(this.userId)}`);
      const data = await response.json();
      
      if (data.success) {
        this.hasCheckedInToday = data.hasCheckedInToday;
        this.checkinStreak = data.streak;
        this.checkinCalendar = data.calendar;
        this.checkinMap = data.checkinMap || {};
        
        this.updateStreakDisplay();
        this.updateCheckinButtonState();
        
        this.checkAndShowAutoPopup();
      } else {
        this.checkAndShowAutoPopup();
      }
    } catch (e) {
      console.error('加载签到状态失败:', e);
      this.checkAndShowAutoPopup();
    }
  }

  ensureLocalCalendar() {
    if (!this.checkinCalendar) {
      const now = new Date();
      const year = now.getFullYear();
      const month = now.getMonth();
      const firstDay = new Date(year, month, 1);
      const lastDay = new Date(year, month + 1, 0);
      this.checkinCalendar = {
        year,
        month,
        daysInMonth: lastDay.getDate(),
        startDayOfWeek: firstDay.getDay()
      };
    }
  }

  updateStreakDisplay() {
    const streak = this.checkinStreak || 0;
    this.streakDaysEl.textContent = streak;
    this.modalStreakDaysEl.textContent = streak;
    
    const daysUntil7 = streak >= 7 ? (7 - (streak % 7)) || 7 : 7 - streak;
    this.daysUntil7El.textContent = daysUntil7;
  }

  updateCheckinButtonState() {
    if (this.hasCheckedInToday) {
      this.checkinBtn.classList.add('checked');
      this.checkinBtn.querySelector('.checkin-btn-text').textContent = '今日已签';
      this.checkinActionBtn.disabled = true;
      this.checkinActionBtn.style.display = 'none';
      this.checkinAlreadyDone.style.display = 'block';
    } else {
      this.checkinBtn.classList.remove('checked');
      this.checkinBtn.querySelector('.checkin-btn-text').textContent = '每日签到';
      this.checkinActionBtn.disabled = false;
      this.checkinActionBtn.style.display = 'block';
      this.checkinAlreadyDone.style.display = 'none';
    }
  }

  checkAndShowAutoPopup() {
    const today = new Date().toDateString();
    const lastShownDate = localStorage.getItem('cyberMuyuCheckinPopupDate');
    
    if (!this.hasCheckedInToday && lastShownDate !== today) {
      setTimeout(() => {
        this.openCheckinModal();
        localStorage.setItem('cyberMuyuCheckinPopupDate', today);
      }, 800);
    }
  }

  openCheckinModal() {
    this.ensureLocalCalendar();
    this.renderCalendar();
    this.checkinModal.classList.add('active');
  }

  closeCheckinModal() {
    this.checkinModal.classList.remove('active');
  }

  renderCalendar() {
    if (!this.checkinCalendar) {
      this.ensureLocalCalendar();
    }
    
    const { year, month, daysInMonth, startDayOfWeek } = this.checkinCalendar;
    const todayStr = new Date().toISOString().split('T')[0];
    
    const monthNames = ['一月', '二月', '三月', '四月', '五月', '六月', '七月', '八月', '九月', '十月', '十一月', '十二月'];
    this.calendarMonthEl.textContent = `${year}年 ${monthNames[month]}`;
    
    let html = '';
    
    for (let i = 0; i < startDayOfWeek; i++) {
      html += '<div class="calendar-day"></div>';
    }
    
    for (let day = 1; day <= daysInMonth; day++) {
      const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      let classes = 'calendar-day has-day';
      
      if (this.checkinMap && this.checkinMap[dateStr]) {
        classes += ' checked';
      }
      if (dateStr === todayStr) {
        classes += ' today';
      }
      
      html += `<div class="${classes}">${day}</div>`;
    }
    
    this.calendarDaysEl.innerHTML = html;
  }

  async doCheckin() {
    if (this.hasCheckedInToday) return;
    
    this.checkinActionBtn.disabled = true;
    this.checkinActionBtn.textContent = '签到中...';
    
    try {
      const response = await fetch('/api/checkin', {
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
      
      if (data.success) {
        this.hasCheckedInToday = true;
        this.checkinStreak = data.streak;
        
        if (!this.checkinMap) {
          this.checkinMap = {};
        }
        const todayStr = new Date().toISOString().split('T')[0];
        this.checkinMap[todayStr] = true;
        
        this.updateStreakDisplay();
        this.updateCheckinButtonState();
        this.renderCalendar();
        
        this.userMerits += data.totalReward;
        this.updateUserMerits();
        localStorage.setItem('cyberMuyuMerits', this.userMerits.toString());
        
        this.totalMerits = data.totalMerits;
        this.todayMerits = data.todayMerits;
        this.updateStatsDisplay();
        
        this.showRewardPopup(data);
        
        this.loadRanking();
      } else {
        alert(data.message || '签到失败');
        this.checkinActionBtn.disabled = false;
        this.checkinActionBtn.textContent = '立即签到';
      }
    } catch (e) {
      console.error('签到失败:', e);
      alert('签到失败，请稍后重试');
      this.checkinActionBtn.disabled = false;
      this.checkinActionBtn.textContent = '立即签到';
    }
  }

  showRewardPopup(data) {
    this.rewardAmountEl.textContent = data.totalReward;
    this.rewardStreakEl.textContent = data.streak;
    
    if (data.bonus7Day) {
      this.rewardPopupBonus.style.display = 'block';
    } else {
      this.rewardPopupBonus.style.display = 'none';
    }
    
    this.checkinRewardPopup.classList.add('active');
  }

  closeRewardPopup() {
    this.checkinRewardPopup.classList.remove('active');
  }

  async loadSutras() {
    try {
      const response = await fetch('/api/sutras');
      const data = await response.json();
      if (data.success && data.sutras && data.sutras.length > 0) {
        this.sutraList = data.sutras;
        this.shuffleSutras();
        this.showNextSutra();
      }
    } catch (e) {
      console.error('加载经文失败:', e);
    }
  }

  shuffleSutras() {
    for (let i = this.sutraList.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [this.sutraList[i], this.sutraList[j]] = [this.sutraList[j], this.sutraList[i]];
    }
  }

  rotateSutra() {
    if (this.sutraList.length === 0) return;
    
    if (this.isSutraAnimating) {
      this.pendingSutraRotations++;
      return;
    }
    
    this.isSutraAnimating = true;
    
    this.sutraDisplayEl.classList.remove('sutra-fade-in');
    this.sutraDisplayEl.classList.add('sutra-fade-out');
    
    setTimeout(() => {
      this.showNextSutra();
      this.sutraDisplayEl.classList.remove('sutra-fade-out');
      this.sutraDisplayEl.classList.add('sutra-fade-in');
      
      setTimeout(() => {
        this.isSutraAnimating = false;
        if (this.pendingSutraRotations > 0) {
          this.pendingSutraRotations--;
          this.rotateSutra();
        }
      }, 300);
    }, 300);
  }

  showNextSutra() {
    if (this.sutraList.length === 0) return;
    
    this.currentSutraIndex = (this.currentSutraIndex + 1) % this.sutraList.length;
    
    if (this.currentSutraIndex === 0 && this.sutraList.length > 1) {
      this.shuffleSutras();
    }
    
    const sutra = this.sutraList[this.currentSutraIndex];
    this.sutraTextEl.textContent = sutra.text;
    this.sutraSourceEl.textContent = `—— ${sutra.source}`;
  }

  initSkin() {
    this.applySkin(this.currentSkin);
    this.updateSkinUI();
  }

  applySkin(skinId) {
    if (!this.skins[skinId]) {
      skinId = 'default';
    }
    this.currentSkin = skinId;
    document.body.setAttribute('data-skin', skinId);
  }

  updateSkinUI() {
    if (!this.skinItems || this.skinItems.length === 0) return;
    
    this.skinItems.forEach(item => {
      const skinId = item.dataset.skin;
      if (skinId === this.currentSkin) {
        item.classList.add('active');
      } else {
        item.classList.remove('active');
      }
    });
  }

  changeSkin(skinId) {
    if (!this.skins[skinId] || skinId === this.currentSkin) {
      return;
    }
    
    this.applySkin(skinId);
    this.updateSkinUI();
    localStorage.setItem('cyberMuyuSkin', skinId);
    this.saveUserSkin(skinId);
  }

  async loadUserSkin() {
    if (!this.userId) return;
    
    try {
      const response = await fetch(`/api/user/skin?userId=${encodeURIComponent(this.userId)}`);
      const data = await response.json();
      
      if (data.success && data.skin && this.skins[data.skin]) {
        this.currentSkin = data.skin;
        localStorage.setItem('cyberMuyuSkin', data.skin);
        this.applySkin(data.skin);
        this.updateSkinUI();
      }
    } catch (e) {
      console.error('加载用户皮肤失败:', e);
    }
  }

  async saveUserSkin(skinId) {
    if (!this.userId) return;
    
    try {
      await fetch('/api/user/skin', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          userId: this.userId,
          username: this.username,
          skin: skinId
        })
      });
    } catch (e) {
      console.error('保存用户皮肤失败:', e);
    }
  }
}

document.addEventListener('DOMContentLoaded', () => {
  new CyberMuyu();
});
