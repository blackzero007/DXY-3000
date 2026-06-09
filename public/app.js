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
    
    this.shopItems = [];
    this.userInventory = [];
    this.userEquipment = {
      skin: 'default',
      aura: null,
      title: null
    };
    this.currentShopCategory = 'all';
    this.currentInventoryType = 'all';
    this.pendingExchangeItem = null;
    
    this.achievements = [];
    this.userAchievements = [];
    this.achievementStats = null;
    this.currentAchievementCategory = 'all';
    this.pendingNotifications = [];
    this.isShowingNotification = false;
    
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
    this.loadShopItems();
    this.loadUserInventory();
    this.loadUserEquipment();
    this.loadAchievements();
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
    
    this.shopEntryBtn = document.getElementById('shopEntryBtn');
    this.inventoryEntryBtn = document.getElementById('inventoryEntryBtn');
    this.shopModal = document.getElementById('shopModal');
    this.shopCloseBtn = document.getElementById('shopCloseBtn');
    this.shopItemsGrid = document.getElementById('shopItemsGrid');
    this.shopUserMeritsEl = document.getElementById('shopUserMerits');
    this.shopCategoryBtns = [];
    
    this.inventoryModal = document.getElementById('inventoryModal');
    this.inventoryCloseBtn = document.getElementById('inventoryCloseBtn');
    this.inventoryItemsGrid = document.getElementById('inventoryItemsGrid');
    this.inventoryTabBtns = [];
    
    this.exchangeConfirmModal = document.getElementById('exchangeConfirmModal');
    this.exchangeConfirmIcon = document.getElementById('exchangeConfirmIcon');
    this.exchangeConfirmItemName = document.getElementById('exchangeConfirmItemName');
    this.exchangeConfirmItemDesc = document.getElementById('exchangeConfirmItemDesc');
    this.exchangeConfirmPrice = document.getElementById('exchangeConfirmPrice');
    this.exchangeCancelBtn = document.getElementById('exchangeCancelBtn');
    this.exchangeConfirmBtn = document.getElementById('exchangeConfirmBtn');
    
    this.exchangeSuccessPopup = document.getElementById('exchangeSuccessPopup');
    this.exchangeSuccessItemName = document.getElementById('exchangeSuccessItemName');
    this.exchangeSuccessClose = document.getElementById('exchangeSuccessClose');
    
    this.currentSkinDisplay = document.getElementById('currentSkinDisplay');
    this.currentAuraDisplay = document.getElementById('currentAuraDisplay');
    this.currentTitleDisplay = document.getElementById('currentTitleDisplay');
    
    this.achievementEntryBtn = document.getElementById('achievementEntryBtn');
    this.achievementCountBadge = document.getElementById('achievementCountBadge');
    this.achievementWallModal = document.getElementById('achievementWallModal');
    this.achievementCloseBtn = document.getElementById('achievementCloseBtn');
    this.achievementsGrid = document.getElementById('achievementsGrid');
    this.achievementUnlockedCount = document.getElementById('achievementUnlockedCount');
    this.achievementTotalCount = document.getElementById('achievementTotalCount');
    this.achievementProgressFill = document.getElementById('achievementProgressFill');
    this.achievementNotificationContainer = document.getElementById('achievementNotificationContainer');
    
    this.muyuContainer = document.querySelector('.muyu-container');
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
        if (this.exchangeSuccessPopup.classList.contains('active')) {
          this.closeExchangeSuccessPopup();
        } else if (this.exchangeConfirmModal.classList.contains('active')) {
          this.closeExchangeConfirmModal();
        } else if (this.checkinRewardPopup.classList.contains('active')) {
          this.closeRewardPopup();
        } else if (this.checkinModal.classList.contains('active')) {
          this.closeCheckinModal();
        } else if (this.shopModal.classList.contains('active')) {
          this.closeShopModal();
        } else if (this.inventoryModal.classList.contains('active')) {
          this.closeInventoryModal();
        } else if (this.achievementWallModal && this.achievementWallModal.classList.contains('active')) {
          this.closeAchievementWall();
        }
      }
    });
    
    if (this.shopEntryBtn) {
      this.shopEntryBtn.addEventListener('click', () => this.openShopModal());
    }
    
    if (this.shopCloseBtn) {
      this.shopCloseBtn.addEventListener('click', () => this.closeShopModal());
    }
    
    if (this.shopModal) {
      this.shopModal.addEventListener('click', (e) => {
        if (e.target === this.shopModal) {
          this.closeShopModal();
        }
      });
    }
    
    if (this.inventoryEntryBtn) {
      this.inventoryEntryBtn.addEventListener('click', () => this.openInventoryModal());
    }
    
    if (this.inventoryCloseBtn) {
      this.inventoryCloseBtn.addEventListener('click', () => this.closeInventoryModal());
    }
    
    if (this.inventoryModal) {
      this.inventoryModal.addEventListener('click', (e) => {
        if (e.target === this.inventoryModal) {
          this.closeInventoryModal();
        }
      });
    }
    
    if (this.exchangeCancelBtn) {
      this.exchangeCancelBtn.addEventListener('click', () => this.closeExchangeConfirmModal());
    }
    
    if (this.exchangeConfirmBtn) {
      this.exchangeConfirmBtn.addEventListener('click', () => this.doExchange());
    }
    
    if (this.exchangeSuccessClose) {
      this.exchangeSuccessClose.addEventListener('click', () => this.closeExchangeSuccessPopup());
    }
    
    if (this.exchangeConfirmModal) {
      this.exchangeConfirmModal.addEventListener('click', (e) => {
        if (e.target === this.exchangeConfirmModal) {
          this.closeExchangeConfirmModal();
        }
      });
    }
    
    if (this.exchangeSuccessPopup) {
      this.exchangeSuccessPopup.addEventListener('click', (e) => {
        if (e.target === this.exchangeSuccessPopup) {
          this.closeExchangeSuccessPopup();
        }
      });
    }
    
    if (this.achievementEntryBtn) {
      this.achievementEntryBtn.addEventListener('click', () => this.openAchievementWall());
    }
    
    if (this.achievementCloseBtn) {
      this.achievementCloseBtn.addEventListener('click', () => this.closeAchievementWall());
    }
    
    if (this.achievementWallModal) {
      this.achievementWallModal.addEventListener('click', (e) => {
        if (e.target === this.achievementWallModal) {
          this.closeAchievementWall();
        }
      });
    }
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
          username: this.username,
          combo: this.combo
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
      
      if (data.newlyUnlockedAchievements && data.newlyUnlockedAchievements.length > 0) {
        data.newlyUnlockedAchievements.forEach(achievement => {
          this.showAchievementNotification(achievement);
        });
        this.loadAchievements();
      }
      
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
        
        if (data.newlyUnlockedAchievements && data.newlyUnlockedAchievements.length > 0) {
          data.newlyUnlockedAchievements.forEach(achievement => {
            this.showAchievementNotification(achievement);
          });
          this.loadAchievements();
        }
        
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

  async loadShopItems() {
    try {
      const response = await fetch('/api/shop/items');
      const data = await response.json();
      
      if (data.success) {
        this.shopItems = data.items;
        this.renderShopItems();
      }
    } catch (e) {
      console.error('加载商城商品失败:', e);
    }
  }

  renderShopItems() {
    if (!this.shopItemsGrid) return;
    
    let items = this.shopItems;
    
    if (this.currentShopCategory !== 'all') {
      items = items.filter(item => item.category === this.currentShopCategory);
    }
    
    if (items.length === 0) {
      this.shopItemsGrid.innerHTML = '<div class="shop-loading">暂无商品</div>';
      return;
    }
    
    const ownedItemIds = new Set(this.userInventory.map(inv => inv.itemId));
    
    const html = items.map(item => {
      const isOwned = ownedItemIds.has(item.id);
      const isSoldOut = item.stock === 0;
      const canAfford = this.userMerits >= item.price;
      
      let stockText = '';
      if (item.stock > 0) {
        stockText = `库存: ${item.stock}`;
      } else if (item.stock === -1) {
        stockText = '库存: 无限';
      }
      
      const stockLow = item.stock > 0 && item.stock <= 10;
      
      let btnText = '兑换';
      let btnClass = '';
      let disabled = false;
      
      if (isOwned) {
        btnText = '已拥有';
        btnClass = 'owned';
        disabled = true;
      } else if (isSoldOut) {
        btnText = '已售罄';
        btnClass = '';
        disabled = true;
      } else if (!canAfford) {
        btnText = '功德不足';
        btnClass = '';
        disabled = true;
      }
      
      return `
        <div class="shop-item-card ${isSoldOut ? 'sold-out' : ''} ${isOwned ? 'owned' : ''}" data-item-id="${item.id}">
          <div class="shop-item-icon">${item.icon}</div>
          <div class="shop-item-name">${this.escapeHtml(item.name)}</div>
          <div class="shop-item-desc">${this.escapeHtml(item.description)}</div>
          <div class="shop-item-price">${item.price} 功德</div>
          <div class="shop-item-stock ${stockLow ? 'low' : ''}">${stockText}</div>
          <button class="shop-item-btn ${btnClass}" ${disabled ? 'disabled' : ''} data-item-id="${item.id}">
            ${btnText}
          </button>
        </div>
      `;
    }).join('');
    
    this.shopItemsGrid.innerHTML = html;
    
    this.shopItemsGrid.querySelectorAll('.shop-item-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const itemId = btn.dataset.itemId;
        this.openExchangeConfirm(itemId);
      });
    });
    
    const categoryBtns = document.querySelectorAll('.shop-category-btn');
    this.shopCategoryBtns = Array.from(categoryBtns);
    categoryBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        this.currentShopCategory = btn.dataset.category;
        this.updateShopCategoryUI();
        this.renderShopItems();
      });
    });
  }

  updateShopCategoryUI() {
    this.shopCategoryBtns.forEach(btn => {
      if (btn.dataset.category === this.currentShopCategory) {
        btn.classList.add('active');
      } else {
        btn.classList.remove('active');
      }
    });
  }

  openShopModal() {
    if (!this.shopModal) return;
    
    if (this.shopUserMeritsEl) {
      this.shopUserMeritsEl.textContent = this.userMerits.toLocaleString();
    }
    
    this.shopModal.classList.add('active');
    this.renderShopItems();
  }

  closeShopModal() {
    if (!this.shopModal) return;
    this.shopModal.classList.remove('active');
  }

  openExchangeConfirm(itemId) {
    const item = this.shopItems.find(i => i.id === itemId);
    if (!item) return;
    
    this.pendingExchangeItem = item;
    
    if (this.exchangeConfirmIcon) {
      this.exchangeConfirmIcon.textContent = item.icon;
    }
    if (this.exchangeConfirmItemName) {
      this.exchangeConfirmItemName.textContent = item.name;
    }
    if (this.exchangeConfirmItemDesc) {
      this.exchangeConfirmItemDesc.textContent = item.description;
    }
    if (this.exchangeConfirmPrice) {
      this.exchangeConfirmPrice.textContent = item.price;
    }
    
    if (this.exchangeConfirmModal) {
      this.exchangeConfirmModal.classList.add('active');
    }
  }

  closeExchangeConfirmModal() {
    if (!this.exchangeConfirmModal) return;
    this.exchangeConfirmModal.classList.remove('active');
    this.pendingExchangeItem = null;
  }

  async doExchange() {
    if (!this.pendingExchangeItem || !this.userId) return;
    
    const item = this.pendingExchangeItem;
    
    this.exchangeConfirmBtn.disabled = true;
    this.exchangeConfirmBtn.textContent = '兑换中...';
    
    try {
      const response = await fetch('/api/shop/exchange', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          userId: this.userId,
          username: this.username,
          itemId: item.id
        })
      });
      
      const data = await response.json();
      
      if (data.success) {
        this.userMerits = data.userMerits;
        this.updateUserMerits();
        localStorage.setItem('cyberMuyuMerits', this.userMerits.toString());
        
        this.userInventory = data.inventory;
        this.userEquipment = data.equipment;
        
        if (this.userEquipment.skin) {
          this.currentSkin = this.userEquipment.skin;
          localStorage.setItem('cyberMuyuSkin', this.userEquipment.skin);
          this.applySkin(this.userEquipment.skin);
          this.updateSkinUI();
        }
        
        this.updateEquipmentDisplay();
        this.applyEquipmentEffects();
        
        this.closeExchangeConfirmModal();
        this.showExchangeSuccess(item.name);
        
        if (data.newlyUnlockedAchievements && data.newlyUnlockedAchievements.length > 0) {
          data.newlyUnlockedAchievements.forEach(achievement => {
            this.showAchievementNotification(achievement);
          });
          this.loadAchievements();
        }
        
        this.loadShopItems();
        this.renderInventoryItems();
        
        if (this.shopUserMeritsEl) {
          this.shopUserMeritsEl.textContent = this.userMerits.toLocaleString();
        }
        
        this.loadStats();
      } else {
        alert(data.message || '兑换失败');
        this.exchangeConfirmBtn.disabled = false;
        this.exchangeConfirmBtn.textContent = '确认兑换';
      }
    } catch (e) {
      console.error('兑换失败:', e);
      alert('兑换失败，请稍后重试');
      this.exchangeConfirmBtn.disabled = false;
      this.exchangeConfirmBtn.textContent = '确认兑换';
    }
  }

  showExchangeSuccess(itemName) {
    if (!this.exchangeSuccessPopup || !this.exchangeSuccessItemName) return;
    
    this.exchangeSuccessItemName.textContent = itemName;
    this.exchangeSuccessPopup.classList.add('active');
  }

  closeExchangeSuccessPopup() {
    if (!this.exchangeSuccessPopup) return;
    this.exchangeSuccessPopup.classList.remove('active');
  }

  async loadUserInventory() {
    if (!this.userId) return;
    
    try {
      const response = await fetch(`/api/user/inventory?userId=${encodeURIComponent(this.userId)}`);
      const data = await response.json();
      
      if (data.success) {
        this.userInventory = data.inventory;
        this.userEquipment = data.equipment;
        this.renderInventoryItems();
        this.updateEquipmentDisplay();
        this.applyEquipmentEffects();
      }
    } catch (e) {
      console.error('加载用户背包失败:', e);
    }
  }

  renderInventoryItems() {
    if (!this.inventoryItemsGrid) return;
    
    let items = this.userInventory;
    
    if (this.currentInventoryType !== 'all') {
      items = items.filter(item => item.type === this.currentInventoryType);
    }
    
    if (items.length === 0) {
      this.inventoryItemsGrid.innerHTML = '<div class="inventory-empty">背包空空如也，快去商城兑换吧！</div>';
      return;
    }
    
    const html = items.map(item => {
      const isEquipped = this.isItemEquipped(item);
      
      const typeLabels = {
        skin: '皮肤',
        aura: '特效',
        title: '称号'
      };
      
      let btnText = isEquipped ? '已装备' : '装备';
      let btnClass = isEquipped ? 'equipped' : '';
      
      return `
        <div class="inventory-item-card ${isEquipped ? 'equipped' : ''}">
          ${isEquipped ? '<div class="inventory-equipped-badge">装备中</div>' : ''}
          <div class="inventory-item-icon">${item.icon}</div>
          <div class="inventory-item-name">${this.escapeHtml(item.name)}</div>
          <div class="inventory-item-type">${typeLabels[item.type] || item.type}</div>
          <button class="inventory-item-btn ${btnClass}" data-item-id="${item.itemId}" data-item-type="${item.type}">
            ${btnText}
          </button>
        </div>
      `;
    }).join('');
    
    this.inventoryItemsGrid.innerHTML = html;
    
    this.inventoryItemsGrid.querySelectorAll('.inventory-item-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const itemId = btn.dataset.itemId;
        const itemType = btn.dataset.itemType;
        
        if (this.isItemEquippedById(itemId)) {
          this.unequipItem(itemType);
        } else {
          this.equipItem(itemId);
        }
      });
    });
    
    const tabBtns = document.querySelectorAll('.inventory-tab-btn');
    this.inventoryTabBtns = Array.from(tabBtns);
    tabBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        this.currentInventoryType = btn.dataset.type;
        this.updateInventoryTabUI();
        this.renderInventoryItems();
      });
    });
  }

  updateInventoryTabUI() {
    this.inventoryTabBtns.forEach(btn => {
      if (btn.dataset.type === this.currentInventoryType) {
        btn.classList.add('active');
      } else {
        btn.classList.remove('active');
      }
    });
  }

  isItemEquipped(item) {
    if (!this.userEquipment) return false;
    
    switch (item.type) {
      case 'skin':
        return this.userEquipment.skin === item.value;
      case 'aura':
        return this.userEquipment.aura === item.value;
      case 'title':
        return this.userEquipment.title === item.value;
      default:
        return false;
    }
  }

  isItemEquippedById(itemId) {
    const item = this.userInventory.find(inv => inv.itemId === itemId);
    if (!item) return false;
    return this.isItemEquipped(item);
  }

  async equipItem(itemId) {
    if (!this.userId) return;
    
    try {
      const response = await fetch('/api/user/equipment/equip', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          userId: this.userId,
          itemId: itemId
        })
      });
      
      const data = await response.json();
      
      if (data.success) {
        this.userEquipment = data.equipment;
        this.renderInventoryItems();
        this.updateEquipmentDisplay();
        this.applyEquipmentEffects();
        
        if (this.userEquipment.skin) {
          this.currentSkin = this.userEquipment.skin;
          localStorage.setItem('cyberMuyuSkin', this.userEquipment.skin);
          this.applySkin(this.userEquipment.skin);
          this.updateSkinUI();
        }
      } else {
        alert(data.message || '装备失败');
      }
    } catch (e) {
      console.error('装备失败:', e);
      alert('装备失败，请稍后重试');
    }
  }

  async unequipItem(type) {
    if (!this.userId) return;
    
    try {
      const response = await fetch('/api/user/equipment/unequip', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          userId: this.userId,
          type: type
        })
      });
      
      const data = await response.json();
      
      if (data.success) {
        this.userEquipment = data.equipment;
        this.renderInventoryItems();
        this.updateEquipmentDisplay();
        this.applyEquipmentEffects();
        
        if (type === 'skin') {
          this.currentSkin = 'default';
          localStorage.setItem('cyberMuyuSkin', 'default');
          this.applySkin('default');
          this.updateSkinUI();
        }
      } else {
        alert(data.message || '卸下失败');
      }
    } catch (e) {
      console.error('卸下失败:', e);
      alert('卸下失败，请稍后重试');
    }
  }

  openInventoryModal() {
    if (!this.inventoryModal) return;
    this.inventoryModal.classList.add('active');
    this.renderInventoryItems();
  }

  closeInventoryModal() {
    if (!this.inventoryModal) return;
    this.inventoryModal.classList.remove('active');
  }

  async loadUserEquipment() {
    if (!this.userId) return;
    
    try {
      const response = await fetch(`/api/user/equipment?userId=${encodeURIComponent(this.userId)}`);
      const data = await response.json();
      
      if (data.success) {
        this.userEquipment = data.equipment;
        this.updateEquipmentDisplay();
        this.applyEquipmentEffects();
        
        if (this.userEquipment.skin && this.userEquipment.skin !== 'default') {
          this.currentSkin = this.userEquipment.skin;
          localStorage.setItem('cyberMuyuSkin', this.userEquipment.skin);
          this.applySkin(this.userEquipment.skin);
          this.updateSkinUI();
        }
      }
    } catch (e) {
      console.error('加载用户装备失败:', e);
    }
  }

  updateEquipmentDisplay() {
    if (!this.userEquipment) return;
    
    if (this.currentSkinDisplay) {
      const skinName = this.skins[this.userEquipment.skin]?.name || '棕色木鱼';
      this.currentSkinDisplay.textContent = skinName;
    }
    
    if (this.currentAuraDisplay) {
      const auraNames = {
        golden: '金光护体',
        rainbow: '七彩霓虹',
        fire: '烈焰燃烧'
      };
      this.currentAuraDisplay.textContent = this.userEquipment.aura 
        ? (auraNames[this.userEquipment.aura] || this.userEquipment.aura) 
        : '无';
    }
    
    if (this.currentTitleDisplay) {
      this.currentTitleDisplay.textContent = this.userEquipment.title || '无';
    }
  }

  applyEquipmentEffects() {
    if (!this.muyuContainer) return;
    
    const oldAura = this.muyuContainer.querySelector('.muyu-aura');
    if (oldAura) {
      oldAura.remove();
    }
    
    if (this.userEquipment && this.userEquipment.aura) {
      const auraEl = document.createElement('div');
      auraEl.className = `muyu-aura ${this.userEquipment.aura}`;
      this.muyuContainer.insertBefore(auraEl, this.muyuContainer.firstChild);
    }
    
    const oldTitle = document.querySelector('.title-display');
    if (oldTitle) {
      oldTitle.remove();
    }
    
    if (this.userEquipment && this.userEquipment.title) {
      const titleContainer = document.querySelector('.merit-counter');
      if (titleContainer) {
        const titleEl = document.createElement('div');
        titleEl.className = 'title-display';
        titleEl.innerHTML = `<span class="title-badge">${this.escapeHtml(this.userEquipment.title)}</span>`;
        titleContainer.insertBefore(titleEl, titleContainer.firstChild);
      }
    }
  }

  async loadAchievements() {
    if (!this.userId) return;
    
    try {
      const response = await fetch(`/api/user/achievements?userId=${encodeURIComponent(this.userId)}`);
      const data = await response.json();
      
      if (data.success) {
        this.userAchievements = data.achievements;
        this.achievementStats = data.stats;
        this.updateAchievementBadge();
        if (this.achievementWallModal && this.achievementWallModal.classList.contains('active')) {
          this.renderAchievements();
        }
      }
    } catch (e) {
      console.error('加载成就数据失败:', e);
    }
  }

  updateAchievementBadge() {
    if (!this.achievementCountBadge || !this.achievementStats) return;
    
    this.achievementCountBadge.textContent = `${this.achievementStats.unlocked}/${this.achievementStats.total}`;
  }

  openAchievementWall() {
    if (!this.achievementWallModal) return;
    
    this.achievementWallModal.classList.add('active');
    this.renderAchievements();
  }

  closeAchievementWall() {
    if (!this.achievementWallModal) return;
    this.achievementWallModal.classList.remove('active');
  }

  renderAchievements() {
    if (!this.achievementsGrid || !this.userAchievements) return;
    
    if (this.achievementStats) {
      this.achievementUnlockedCount.textContent = this.achievementStats.unlocked;
      this.achievementTotalCount.textContent = this.achievementStats.total;
      this.achievementProgressFill.style.width = `${this.achievementStats.progress}%`;
    }
    
    let achievements = this.userAchievements;
    
    if (this.currentAchievementCategory !== 'all') {
      achievements = achievements.filter(a => a.category === this.currentAchievementCategory);
    }
    
    if (achievements.length === 0) {
      this.achievementsGrid.innerHTML = '<div class="achievements-loading">暂无成就</div>';
      return;
    }
    
    const rarityLabels = {
      common: '普通',
      rare: '稀有',
      epic: '史诗',
      legendary: '传说'
    };
    
    const html = achievements.map(achievement => {
      const statusClass = achievement.unlocked ? 'unlocked' : 'locked';
      const unlockedDate = achievement.unlockedAt 
        ? new Date(achievement.unlockedAt).toLocaleDateString('zh-CN')
        : '';
      
      return `
        <div class="achievement-card ${statusClass}" data-achievement-id="${achievement.id}">
          <div class="achievement-icon">${achievement.icon}</div>
          <div class="achievement-rarity ${achievement.rarity}">${rarityLabels[achievement.rarity] || achievement.rarity}</div>
          <div class="achievement-name">${this.escapeHtml(achievement.name)}</div>
          <div class="achievement-desc">${this.escapeHtml(achievement.description)}</div>
          ${achievement.unlocked 
            ? `<div class="achievement-unlocked-time">解锁于 ${unlockedDate}</div>`
            : `
              <div class="achievement-progress">
                <div class="achievement-progress-fill" style="width: ${achievement.progress}%"></div>
              </div>
              <div class="achievement-progress-text">${achievement.progressText}</div>
            `
          }
        </div>
      `;
    }).join('');
    
    this.achievementsGrid.innerHTML = html;
    
    const categoryBtns = this.achievementWallModal.querySelectorAll('.achievement-category-btn');
    categoryBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        this.currentAchievementCategory = btn.dataset.category;
        this.updateAchievementCategoryUI();
        this.renderAchievements();
      });
    });
  }

  updateAchievementCategoryUI() {
    const categoryBtns = this.achievementWallModal.querySelectorAll('.achievement-category-btn');
    categoryBtns.forEach(btn => {
      if (btn.dataset.category === this.currentAchievementCategory) {
        btn.classList.add('active');
      } else {
        btn.classList.remove('active');
      }
    });
  }

  showAchievementNotification(achievement) {
    this.pendingNotifications.push(achievement);
    this.processNotificationQueue();
  }

  processNotificationQueue() {
    if (this.isShowingNotification || this.pendingNotifications.length === 0) {
      return;
    }
    
    const achievement = this.pendingNotifications.shift();
    this.isShowingNotification = true;
    
    const notification = document.createElement('div');
    notification.className = 'achievement-notification';
    notification.innerHTML = `
      <div class="achievement-notification-header">
        <div class="achievement-notification-icon">${achievement.icon}</div>
        <div class="achievement-notification-info">
          <div class="achievement-notification-label">成就解锁</div>
          <div class="achievement-notification-name">${this.escapeHtml(achievement.name)}</div>
        </div>
        <button class="achievement-notification-close">&times;</button>
      </div>
      <div class="achievement-notification-desc">${this.escapeHtml(achievement.description)}</div>
    `;
    
    this.achievementNotificationContainer.appendChild(notification);
    
    const closeBtn = notification.querySelector('.achievement-notification-close');
    closeBtn.addEventListener('click', () => {
      this.closeAchievementNotification(notification);
    });
    
    setTimeout(() => {
      this.closeAchievementNotification(notification);
    }, 5000);
  }

  closeAchievementNotification(notification) {
    if (!notification.parentNode) {
      this.isShowingNotification = false;
      this.processNotificationQueue();
      return;
    }
    
    notification.style.animation = 'achievementSlideIn 0.3s ease reverse';
    
    setTimeout(() => {
      if (notification.parentNode) {
        notification.remove();
      }
      this.isShowingNotification = false;
      this.processNotificationQueue();
    }, 300);
  }
}

document.addEventListener('DOMContentLoaded', () => {
  new CyberMuyu();
});
