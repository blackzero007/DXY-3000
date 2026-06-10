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
    
    this.currentSoundStyle = localStorage.getItem('cyberMuyuSoundStyle') || 'wood';
    this.knockVolume = parseFloat(localStorage.getItem('cyberMuyuKnockVolume') || '0.7');
    this.bgmVolume = parseFloat(localStorage.getItem('cyberMuyuBgmVolume') || '0.5');
    this.knockMasterGain = null;

    this.zenPlayerCtx = null;
    this.zenMasterGain = null;
    this.zenIsPlaying = false;
    this.zenCurrentTrack = 0;
    this.zenVolume = this.bgmVolume;
    this.zenActiveNodes = [];
    this.zenLoopTimer = null;
    this.zenVisualizerBars = [];
    this.zenVisualizerTimer = null;
    this.zenTracks = [
      { name: '空山梵呗', desc: '宁静悠远的山谷回响', icon: '🏔️', duration: 16 },
      { name: '清泉禅韵', desc: '泉水叮咚伴禅音', icon: '💧', duration: 20 },
      { name: '暮鼓晨钟', desc: '寺院钟声荡涤心灵', icon: '🔔', duration: 18 },
      { name: '莲华妙音', desc: '莲花绽放的空灵之音', icon: '🪷', duration: 22 }
    ];

    this.currentRoom = null;
    this.roomWs = null;
    this.roomReconnectTimer = null;

    this.hasDrawnFortuneToday = false;
    this.currentFortune = null;
    this.fortuneTypes = [];
    this.isFortuneAnimating = false;
    this.meritFractionAccumulator = 0;
    this.currentRankingType = 'today';

    this.AVATAR_EMOJIS = ['🧘', '🧙', '🧝', '👼', '🦊', '🐉'];
    this.currentAvatar = 0;
    this.userProfile = null;

    this.autoKnockEnabled = false;
    this.autoKnockInterval = null;
    this.autoKnockDelay = 300;
    this.longPressTimer = null;
    this.longPressActive = false;
    this.longPressDelay = 500;

    this.init();
  }

  init() {
    this.ensureUserId();
    this.cacheElements();
    this.bindEvents();
    this.bindRankingTabs();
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
    this.initZenPlayer();
    this.initRoomUI();
    this.loadFortuneStatus();
    this.loadUserRank();
    this.loadUserProfile();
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
    this.particleContainer = document.getElementById('particleContainer');
    this.floatContainer = document.getElementById('floatContainer');
    this.totalMeritsEl = document.getElementById('totalMerits');
    this.todayMeritsEl = document.getElementById('todayMerits');
    this.userMeritsEl = document.getElementById('userMerits');
    this.rankingListEl = document.getElementById('rankingList');
    this.rankingTitleTextEl = document.getElementById('rankingTitleText');
    this.rankingTabsEl = document.getElementById('rankingTabs');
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
    this.roomEntryBtn = document.getElementById('roomEntryBtn');
    this.roomModal = document.getElementById('roomModal');
    this.roomCloseBtn = document.getElementById('roomCloseBtn');
    this.roomCreateBtn = document.getElementById('roomCreateBtn');
    this.roomJoinBtn = document.getElementById('roomJoinBtn');
    this.roomNameInput = document.getElementById('roomNameInput');
    this.roomIdInput = document.getElementById('roomIdInput');
    this.roomList = document.getElementById('roomList');
    this.roomStatusBox = document.getElementById('roomStatusBox');
    this.roomStatusName = document.getElementById('roomStatusName');
    this.roomLeaveBtn = document.getElementById('roomLeaveBtn');
    this.roomTotalMerits = document.getElementById('roomTotalMerits');
    this.roomMemberCount = document.getElementById('roomMemberCount');
    this.roomRankingList = document.getElementById('roomRankingList');
    this.remoteFloatContainer = document.getElementById('remoteFloatContainer');
    
    this.fortuneBtn = document.getElementById('fortuneBtn');
    this.currentFortuneDisplay = document.getElementById('currentFortuneDisplay');
    this.fortuneModal = document.getElementById('fortuneModal');
    this.fortuneCloseBtn = document.getElementById('fortuneCloseBtn');
    this.fortuneActionBtn = document.getElementById('fortuneActionBtn');
    this.fortuneAlreadyDone = document.getElementById('fortuneAlreadyDone');
    this.fortuneResultPopup = document.getElementById('fortuneResultPopup');
    this.fortuneResultIcon = document.getElementById('fortuneResultIcon');
    this.fortuneResultTitle = document.getElementById('fortuneResultTitle');
    this.fortuneResultMultiplier = document.getElementById('fortuneResultMultiplier');
    this.fortuneResultDesc = document.getElementById('fortuneResultDesc');
    this.fortuneResultClose = document.getElementById('fortuneResultClose');
    this.fortuneStick = document.getElementById('fortuneStick');
    this.fortuneResultAnimation = document.getElementById('fortuneResultAnimation');
    
    this.shareEntryBtn = document.getElementById('shareEntryBtn');
    this.shareModal = document.getElementById('shareModal');
    this.shareCloseBtn = document.getElementById('shareCloseBtn');
    this.shareCanvas = document.getElementById('shareCanvas');
    this.copyImageBtn = document.getElementById('copyImageBtn');
    this.downloadImageBtn = document.getElementById('downloadImageBtn');
    this.shareCopyTip = document.getElementById('shareCopyTip');
    
    this.userRank = null;
    this.sharePosterGenerated = false;

    this.settingsEntryBtn = document.getElementById('settingsEntryBtn');
    this.settingsModal = document.getElementById('settingsModal');
    this.settingsCloseBtn = document.getElementById('settingsCloseBtn');
    this.soundStyleList = document.getElementById('soundStyleList');
    this.knockVolumeSlider = document.getElementById('knockVolumeSlider');
    this.knockVolumeValue = document.getElementById('knockVolumeValue');
    this.bgmVolumeSlider = document.getElementById('bgmVolumeSlider');
    this.bgmVolumeValue = document.getElementById('bgmVolumeValue');

    this.userProfileCard = document.getElementById('userProfileCard');
    this.userCardMain = document.getElementById('userCardMain');
    this.userAvatar = document.getElementById('userAvatar');
    this.userNameDisplay = document.getElementById('userNameDisplay');
    this.userTitleDisplay = document.getElementById('userTitleDisplay');
    this.userCardArrow = document.getElementById('userCardArrow');
    this.userCardExpanded = document.getElementById('userCardExpanded');

    this.miniRankValue = document.getElementById('miniRankValue');
    this.miniTodayValue = document.getElementById('miniTodayValue');
    this.miniComboValue = document.getElementById('miniComboValue');

    this.profileModal = document.getElementById('profileModal');
    this.profileCloseBtn = document.getElementById('profileCloseBtn');
    this.profileLargeAvatar = document.getElementById('profileLargeAvatar');
    this.profileName = document.getElementById('profileName');
    this.profileEditBtn = document.getElementById('profileEditBtn');
    this.profileEditRow = document.getElementById('profileEditRow');
    this.profileNameInput = document.getElementById('profileNameInput');
    this.profileNameSaveBtn = document.getElementById('profileNameSaveBtn');
    this.profileEquippedTitle = document.getElementById('profileEquippedTitle');
    this.profileDaysBadge = document.getElementById('profileDaysBadge');
    this.profileCheckinDays = document.getElementById('profileCheckinDays');
    this.avatarSelectorGrid = document.getElementById('avatarSelectorGrid');
    this.avatarOptions = [];

    this.profileCurrentRank = document.getElementById('profileCurrentRank');
    this.profileTodayMerits = document.getElementById('profileTodayMerits');
    this.profileTotalMerits = document.getElementById('profileTotalMerits');
    this.profileMaxCombo = document.getElementById('profileMaxCombo');
    this.profileDays = document.getElementById('profileDays');
    this.profileStreak = document.getElementById('profileStreak');
  }

  bindEvents() {
    this.muyuEl.addEventListener('click', () => {
      if (this.longPressActive) return;
      this.hit();
    });

    this.muyuEl.addEventListener('mousedown', (e) => {
      if (e.button !== 0) return;
      this.longPressTimer = setTimeout(() => {
        this.longPressActive = true;
        this.startAutoKnock();
      }, this.longPressDelay);
    });

    this.muyuEl.addEventListener('mouseup', () => {
      clearTimeout(this.longPressTimer);
      if (this.longPressActive) {
        this.longPressActive = false;
        this.stopAutoKnock();
      }
    });

    this.muyuEl.addEventListener('mouseleave', () => {
      clearTimeout(this.longPressTimer);
      if (this.longPressActive) {
        this.longPressActive = false;
        this.stopAutoKnock();
      }
    });

    this.muyuEl.addEventListener('touchstart', (e) => {
      e.preventDefault();
      this.longPressTimer = setTimeout(() => {
        this.longPressActive = true;
        this.startAutoKnock();
      }, this.longPressDelay);
    }, { passive: false });

    this.muyuEl.addEventListener('touchend', () => {
      clearTimeout(this.longPressTimer);
      if (this.longPressActive) {
        this.longPressActive = false;
        this.stopAutoKnock();
      } else {
        this.hit();
      }
    });

    this.muyuEl.addEventListener('touchcancel', () => {
      clearTimeout(this.longPressTimer);
      if (this.longPressActive) {
        this.longPressActive = false;
        this.stopAutoKnock();
      }
    });

    this.muyuEl.addEventListener('dblclick', (e) => {
      e.preventDefault();
      if (this.autoKnockEnabled) return;
      this.devoutPrayer();
    });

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
      if (e.code === 'Enter' && !e.repeat) {
        const activeEl = document.activeElement;
        if (activeEl && (activeEl.tagName === 'INPUT' || activeEl.tagName === 'TEXTAREA' || activeEl.tagName === 'BUTTON')) return;
        e.preventDefault();
        this.toggleAutoKnock();
      }
      if (e.code === 'Escape' && !e.repeat) {
        if (this.profileModal && this.profileModal.classList.contains('active')) {
          this.closeProfileModal();
        } else if (this.fortuneResultPopup && this.fortuneResultPopup.classList.contains('active')) {
          this.closeFortuneResultPopup();
        } else if (this.fortuneModal && this.fortuneModal.classList.contains('active')) {
          this.closeFortuneModal();
        } else if (this.exchangeSuccessPopup.classList.contains('active')) {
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
        } else if (this.roomModal && this.roomModal.classList.contains('active')) {
          this.closeRoomModal();
        } else if (this.achievementWallModal && this.achievementWallModal.classList.contains('active')) {
          this.closeAchievementWall();
        } else if (this.shareModal && this.shareModal.classList.contains('active')) {
          this.closeShareModal();
        } else if (this.settingsModal && this.settingsModal.classList.contains('active')) {
          this.closeSettingsModal();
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

    if (this.roomEntryBtn) {
      this.roomEntryBtn.addEventListener('click', () => this.openRoomModal());
    }
    if (this.roomCloseBtn) {
      this.roomCloseBtn.addEventListener('click', () => this.closeRoomModal());
    }
    if (this.roomModal) {
      this.roomModal.addEventListener('click', (e) => {
        if (e.target === this.roomModal) this.closeRoomModal();
      });
    }
    if (this.roomCreateBtn) {
      this.roomCreateBtn.addEventListener('click', () => this.createRoom());
    }
    if (this.roomJoinBtn) {
      this.roomJoinBtn.addEventListener('click', () => this.joinRoom());
    }
    if (this.roomLeaveBtn) {
      this.roomLeaveBtn.addEventListener('click', () => this.leaveRoom());
    }
    if (this.roomIdInput) {
      this.roomIdInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') this.joinRoom();
      });
    }
    if (this.roomNameInput) {
      this.roomNameInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') this.createRoom();
      });
    }
    
    if (this.fortuneBtn) {
      this.fortuneBtn.addEventListener('click', () => this.openFortuneModal());
    }
    if (this.fortuneCloseBtn) {
      this.fortuneCloseBtn.addEventListener('click', () => this.closeFortuneModal());
    }
    if (this.fortuneActionBtn) {
      this.fortuneActionBtn.addEventListener('click', () => this.doDrawFortune());
    }
    if (this.fortuneResultClose) {
      this.fortuneResultClose.addEventListener('click', () => this.closeFortuneResultPopup());
    }
    if (this.fortuneModal) {
      this.fortuneModal.addEventListener('click', (e) => {
        if (e.target === this.fortuneModal) {
          this.closeFortuneModal();
        }
      });
    }
    if (this.fortuneResultPopup) {
      this.fortuneResultPopup.addEventListener('click', (e) => {
        if (e.target === this.fortuneResultPopup) {
          this.closeFortuneResultPopup();
        }
      });
    }
    
    if (this.shareEntryBtn) {
      this.shareEntryBtn.addEventListener('click', () => this.openShareModal());
    }
    if (this.shareCloseBtn) {
      this.shareCloseBtn.addEventListener('click', () => this.closeShareModal());
    }
    if (this.shareModal) {
      this.shareModal.addEventListener('click', (e) => {
        if (e.target === this.shareModal) {
          this.closeShareModal();
        }
      });
    }
    if (this.copyImageBtn) {
      this.copyImageBtn.addEventListener('click', () => this.copyShareImage());
    }
    if (this.downloadImageBtn) {
      this.downloadImageBtn.addEventListener('click', () => this.downloadShareImage());
    }

    if (this.settingsEntryBtn) {
      this.settingsEntryBtn.addEventListener('click', () => this.openSettingsModal());
    }
    if (this.settingsCloseBtn) {
      this.settingsCloseBtn.addEventListener('click', () => this.closeSettingsModal());
    }
    if (this.settingsModal) {
      this.settingsModal.addEventListener('click', (e) => {
        if (e.target === this.settingsModal) {
          this.closeSettingsModal();
        }
      });
    }
    if (this.soundStyleList) {
      this.soundStyleList.querySelectorAll('.sound-style-item').forEach(item => {
        item.addEventListener('click', () => {
          const style = item.dataset.style;
          this.changeSoundStyle(style);
        });
      });
    }
    if (this.knockVolumeSlider) {
      this.knockVolumeSlider.addEventListener('input', (e) => {
        this.knockVolume = parseInt(e.target.value) / 100;
        this.knockVolumeValue.textContent = e.target.value + '%';
        if (this.knockMasterGain) {
          this.knockMasterGain.gain.setTargetAtTime(this.knockVolume, this.audioContext.currentTime, 0.05);
        }
        localStorage.setItem('cyberMuyuKnockVolume', this.knockVolume.toString());
      });
    }
    if (this.bgmVolumeSlider) {
      this.bgmVolumeSlider.addEventListener('input', (e) => {
        this.bgmVolume = parseInt(e.target.value) / 100;
        this.bgmVolumeValue.textContent = e.target.value + '%';
        this.zenVolume = this.bgmVolume;
        if (this.zenMasterGain) {
          this.zenMasterGain.gain.setTargetAtTime(this.bgmVolume * 0.6, this.zenPlayerCtx.currentTime, 0.05);
        }
        localStorage.setItem('cyberMuyuBgmVolume', this.bgmVolume.toString());
        localStorage.setItem('zenMusicVolume', this.bgmVolume.toString());
      });
    }

    if (this.userCardMain) {
      this.userCardMain.addEventListener('click', () => this.toggleUserCard());
    }

    if (this.profileCloseBtn) {
      this.profileCloseBtn.addEventListener('click', () => this.closeProfileModal());
    }
    if (this.profileModal) {
      this.profileModal.addEventListener('click', (e) => {
        if (e.target === this.profileModal) this.closeProfileModal();
      });
    }

    if (this.profileEditBtn) {
      this.profileEditBtn.addEventListener('click', () => this.toggleProfileNameEdit());
    }
    if (this.profileNameSaveBtn) {
      this.profileNameSaveBtn.addEventListener('click', () => this.saveProfileName());
    }
    if (this.profileNameInput) {
      this.profileNameInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') this.saveProfileName();
      });
    }

    if (this.avatarSelectorGrid) {
      const options = this.avatarSelectorGrid.querySelectorAll('.avatar-option');
      this.avatarOptions = Array.from(options);
      this.avatarOptions.forEach(opt => {
        opt.addEventListener('click', () => {
          const idx = parseInt(opt.dataset.avatar);
          if (!isNaN(idx)) this.selectAvatar(idx);
        });
      });
    }
  }

  initAudio() {
    if (!this.audioContext) {
      this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
      this.knockMasterGain = this.audioContext.createGain();
      this.knockMasterGain.gain.value = this.knockVolume;
      this.knockMasterGain.connect(this.audioContext.destination);
    }
    if (this.audioContext.state === 'suspended') {
      this.audioContext.resume();
    }
  }

  playKnockSound() {
    this.initAudio();
    const ctx = this.audioContext;
    const masterGain = this.knockMasterGain;
    const now = ctx.currentTime;
    const style = this.currentSoundStyle;

    if (style === 'wood') {
      const osc1 = ctx.createOscillator();
      const gain1 = ctx.createGain();
      osc1.connect(gain1);
      gain1.connect(masterGain);
      osc1.type = 'sine';
      osc1.frequency.setValueAtTime(220, now);
      osc1.frequency.exponentialRampToValueAtTime(90, now + 0.18);
      gain1.gain.setValueAtTime(0.6, now);
      gain1.gain.exponentialRampToValueAtTime(0.01, now + 0.35);
      osc1.start(now);
      osc1.stop(now + 0.35);

      const osc2 = ctx.createOscillator();
      const gain2 = ctx.createGain();
      osc2.connect(gain2);
      gain2.connect(masterGain);
      osc2.type = 'triangle';
      osc2.frequency.setValueAtTime(160, now);
      osc2.frequency.exponentialRampToValueAtTime(70, now + 0.22);
      gain2.gain.setValueAtTime(0.35, now);
      gain2.gain.exponentialRampToValueAtTime(0.01, now + 0.28);
      osc2.start(now);
      osc2.stop(now + 0.28);

      const noiseBuffer = ctx.createBuffer(1, ctx.sampleRate * 0.12, ctx.sampleRate);
      const noiseData = noiseBuffer.getChannelData(0);
      for (let i = 0; i < noiseData.length; i++) {
        noiseData[i] = (Math.random() * 2 - 1) * 0.15;
      }
      const noise = ctx.createBufferSource();
      noise.buffer = noiseBuffer;
      const noiseGain = ctx.createGain();
      const noiseFilter = ctx.createBiquadFilter();
      noiseFilter.type = 'lowpass';
      noiseFilter.frequency.value = 800;
      noise.connect(noiseFilter);
      noiseFilter.connect(noiseGain);
      noiseGain.connect(masterGain);
      noiseGain.gain.setValueAtTime(0.25, now);
      noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
      noise.start(now);
      noise.stop(now + 0.12);
    } else if (style === 'metal') {
      const osc1 = ctx.createOscillator();
      const gain1 = ctx.createGain();
      osc1.connect(gain1);
      gain1.connect(masterGain);
      osc1.type = 'square';
      osc1.frequency.setValueAtTime(800, now);
      osc1.frequency.exponentialRampToValueAtTime(400, now + 0.25);
      gain1.gain.setValueAtTime(0.35, now);
      gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
      osc1.start(now);
      osc1.stop(now + 0.45);

      const osc2 = ctx.createOscillator();
      const gain2 = ctx.createGain();
      osc2.connect(gain2);
      gain2.connect(masterGain);
      osc2.type = 'sine';
      osc2.frequency.setValueAtTime(1200, now);
      osc2.frequency.exponentialRampToValueAtTime(600, now + 0.2);
      gain2.gain.setValueAtTime(0.25, now);
      gain2.gain.exponentialRampToValueAtTime(0.001, now + 0.4);
      osc2.start(now);
      osc2.stop(now + 0.4);

      const osc3 = ctx.createOscillator();
      const gain3 = ctx.createGain();
      osc3.connect(gain3);
      gain3.connect(masterGain);
      osc3.type = 'sine';
      osc3.frequency.setValueAtTime(1800, now);
      osc3.frequency.exponentialRampToValueAtTime(900, now + 0.15);
      gain3.gain.setValueAtTime(0.15, now);
      gain3.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
      osc3.start(now);
      osc3.stop(now + 0.3);

      const noiseBuffer = ctx.createBuffer(1, ctx.sampleRate * 0.08, ctx.sampleRate);
      const noiseData = noiseBuffer.getChannelData(0);
      for (let i = 0; i < noiseData.length; i++) {
        noiseData[i] = (Math.random() * 2 - 1) * 0.08;
      }
      const noise = ctx.createBufferSource();
      noise.buffer = noiseBuffer;
      const noiseGain = ctx.createGain();
      const noiseFilter = ctx.createBiquadFilter();
      noiseFilter.type = 'highpass';
      noiseFilter.frequency.value = 2000;
      noise.connect(noiseFilter);
      noiseFilter.connect(noiseGain);
      noiseGain.connect(masterGain);
      noiseGain.gain.setValueAtTime(0.15, now);
      noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
      noise.start(now);
      noise.stop(now + 0.08);
    } else if (style === 'synth') {
      const osc1 = ctx.createOscillator();
      const gain1 = ctx.createGain();
      const filter1 = ctx.createBiquadFilter();
      filter1.type = 'lowpass';
      filter1.frequency.value = 1500;
      osc1.connect(filter1);
      filter1.connect(gain1);
      gain1.connect(masterGain);
      osc1.type = 'sawtooth';
      osc1.frequency.setValueAtTime(440, now);
      osc1.frequency.exponentialRampToValueAtTime(220, now + 0.12);
      gain1.gain.setValueAtTime(0.4, now);
      gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
      osc1.start(now);
      osc1.stop(now + 0.3);

      const osc2 = ctx.createOscillator();
      const gain2 = ctx.createGain();
      osc2.connect(gain2);
      gain2.connect(masterGain);
      osc2.type = 'square';
      osc2.frequency.setValueAtTime(660, now);
      osc2.frequency.exponentialRampToValueAtTime(330, now + 0.1);
      gain2.gain.setValueAtTime(0.2, now);
      gain2.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
      osc2.start(now);
      osc2.stop(now + 0.2);

      const osc3 = ctx.createOscillator();
      const gain3 = ctx.createGain();
      osc3.connect(gain3);
      gain3.connect(masterGain);
      osc3.type = 'sine';
      osc3.frequency.setValueAtTime(880, now);
      osc3.frequency.exponentialRampToValueAtTime(1760, now + 0.08);
      osc3.frequency.exponentialRampToValueAtTime(440, now + 0.2);
      gain3.gain.setValueAtTime(0.15, now);
      gain3.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
      osc3.start(now);
      osc3.stop(now + 0.25);

      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      lfo.connect(lfoGain);
      lfoGain.connect(filter1.frequency);
      lfo.type = 'sine';
      lfo.frequency.value = 15;
      lfoGain.gain.value = 500;
      lfo.start(now);
      lfo.stop(now + 0.2);
    }
  }

  getComboMultiplier() {
    const combo = this.combo;
    if (combo >= 50) return 5.0;
    if (combo >= 40) return 3.0;
    if (combo >= 30) return 2.0;
    if (combo >= 20) return 1.5;
    if (combo >= 10) return 1.2;
    return 1.0;
  }

  getComboTimeout() {
    const combo = this.combo;
    if (combo >= 50) return 800;
    if (combo >= 40) return 1000;
    if (combo >= 30) return 1200;
    if (combo >= 20) return 1500;
    if (combo >= 10) return 1800;
    return 2000;
  }

  playCritSound() {
    this.initAudio();
    const ctx = this.audioContext;
    const masterGain = this.knockMasterGain;
    const now = ctx.currentTime;
    const style = this.currentSoundStyle;

    if (style === 'wood') {
      const osc1 = ctx.createOscillator();
      const gain1 = ctx.createGain();
      osc1.connect(gain1);
      gain1.connect(masterGain);
      osc1.type = 'sine';
      osc1.frequency.setValueAtTime(300, now);
      osc1.frequency.exponentialRampToValueAtTime(600, now + 0.15);
      osc1.frequency.exponentialRampToValueAtTime(200, now + 0.5);
      gain1.gain.setValueAtTime(0.6, now);
      gain1.gain.exponentialRampToValueAtTime(0.01, now + 0.55);
      osc1.start(now);
      osc1.stop(now + 0.55);

      const osc2 = ctx.createOscillator();
      const gain2 = ctx.createGain();
      osc2.connect(gain2);
      gain2.connect(masterGain);
      osc2.type = 'triangle';
      osc2.frequency.setValueAtTime(450, now);
      osc2.frequency.exponentialRampToValueAtTime(900, now + 0.12);
      gain2.gain.setValueAtTime(0.4, now);
      gain2.gain.exponentialRampToValueAtTime(0.01, now + 0.45);
      osc2.start(now);
      osc2.stop(now + 0.45);

      const noiseBuffer = ctx.createBuffer(1, ctx.sampleRate * 0.2, ctx.sampleRate);
      const noiseData = noiseBuffer.getChannelData(0);
      for (let i = 0; i < noiseData.length; i++) {
        noiseData[i] = (Math.random() * 2 - 1) * 0.2;
      }
      const noise = ctx.createBufferSource();
      noise.buffer = noiseBuffer;
      const noiseGain = ctx.createGain();
      const noiseFilter = ctx.createBiquadFilter();
      noiseFilter.type = 'lowpass';
      noiseFilter.frequency.value = 1000;
      noise.connect(noiseFilter);
      noiseFilter.connect(noiseGain);
      noiseGain.connect(masterGain);
      noiseGain.gain.setValueAtTime(0.3, now);
      noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
      noise.start(now);
      noise.stop(now + 0.2);
    } else if (style === 'metal') {
      const osc1 = ctx.createOscillator();
      const gain1 = ctx.createGain();
      osc1.connect(gain1);
      gain1.connect(masterGain);
      osc1.type = 'square';
      osc1.frequency.setValueAtTime(600, now);
      osc1.frequency.exponentialRampToValueAtTime(1200, now + 0.1);
      osc1.frequency.exponentialRampToValueAtTime(400, now + 0.5);
      gain1.gain.setValueAtTime(0.45, now);
      gain1.gain.exponentialRampToValueAtTime(0.01, now + 0.6);
      osc1.start(now);
      osc1.stop(now + 0.6);

      const osc2 = ctx.createOscillator();
      const gain2 = ctx.createGain();
      osc2.connect(gain2);
      gain2.connect(masterGain);
      osc2.type = 'sine';
      osc2.frequency.setValueAtTime(900, now);
      osc2.frequency.exponentialRampToValueAtTime(1800, now + 0.08);
      gain2.gain.setValueAtTime(0.35, now);
      gain2.gain.exponentialRampToValueAtTime(0.01, now + 0.5);
      osc2.start(now);
      osc2.stop(now + 0.5);

      const osc3 = ctx.createOscillator();
      const gain3 = ctx.createGain();
      osc3.connect(gain3);
      gain3.connect(masterGain);
      osc3.type = 'sine';
      osc3.frequency.setValueAtTime(1500, now);
      osc3.frequency.exponentialRampToValueAtTime(3000, now + 0.06);
      gain3.gain.setValueAtTime(0.2, now);
      gain3.gain.exponentialRampToValueAtTime(0.01, now + 0.4);
      osc3.start(now);
      osc3.stop(now + 0.4);

      const noiseBuffer = ctx.createBuffer(1, ctx.sampleRate * 0.12, ctx.sampleRate);
      const noiseData = noiseBuffer.getChannelData(0);
      for (let i = 0; i < noiseData.length; i++) {
        noiseData[i] = (Math.random() * 2 - 1) * 0.12;
      }
      const noise = ctx.createBufferSource();
      noise.buffer = noiseBuffer;
      const noiseGain = ctx.createGain();
      const noiseFilter = ctx.createBiquadFilter();
      noiseFilter.type = 'highpass';
      noiseFilter.frequency.value = 2500;
      noise.connect(noiseFilter);
      noiseFilter.connect(noiseGain);
      noiseGain.connect(masterGain);
      noiseGain.gain.setValueAtTime(0.2, now);
      noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
      noise.start(now);
      noise.stop(now + 0.12);
    } else if (style === 'synth') {
      const osc1 = ctx.createOscillator();
      const gain1 = ctx.createGain();
      const filter1 = ctx.createBiquadFilter();
      filter1.type = 'lowpass';
      filter1.frequency.value = 2000;
      osc1.connect(filter1);
      filter1.connect(gain1);
      gain1.connect(masterGain);
      osc1.type = 'sawtooth';
      osc1.frequency.setValueAtTime(500, now);
      osc1.frequency.exponentialRampToValueAtTime(1000, now + 0.1);
      osc1.frequency.exponentialRampToValueAtTime(250, now + 0.4);
      gain1.gain.setValueAtTime(0.5, now);
      gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.5);
      osc1.start(now);
      osc1.stop(now + 0.5);

      const osc2 = ctx.createOscillator();
      const gain2 = ctx.createGain();
      osc2.connect(gain2);
      gain2.connect(masterGain);
      osc2.type = 'square';
      osc2.frequency.setValueAtTime(750, now);
      osc2.frequency.exponentialRampToValueAtTime(1500, now + 0.08);
      gain2.gain.setValueAtTime(0.3, now);
      gain2.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
      osc2.start(now);
      osc2.stop(now + 0.35);

      const osc3 = ctx.createOscillator();
      const gain3 = ctx.createGain();
      osc3.connect(gain3);
      gain3.connect(masterGain);
      osc3.type = 'sine';
      osc3.frequency.setValueAtTime(1000, now);
      osc3.frequency.exponentialRampToValueAtTime(2000, now + 0.05);
      osc3.frequency.exponentialRampToValueAtTime(500, now + 0.3);
      gain3.gain.setValueAtTime(0.25, now);
      gain3.gain.exponentialRampToValueAtTime(0.001, now + 0.4);
      osc3.start(now);
      osc3.stop(now + 0.4);

      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      lfo.connect(lfoGain);
      lfoGain.connect(filter1.frequency);
      lfo.type = 'sine';
      lfo.frequency.value = 20;
      lfoGain.gain.value = 800;
      lfo.start(now);
      lfo.stop(now + 0.3);
    }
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
    
    const fortuneMultiplier = this.currentFortune ? this.currentFortune.multiplier : 1.0;
    const comboMultiplier = this.getComboMultiplier();
    const totalMultiplier = fortuneMultiplier * comboMultiplier;
    
    let isCrit = false;
    let critBonus = 0;
    if (this.combo >= 30 && Math.random() < 0.1) {
      isCrit = true;
      critBonus = 5;
      this.playCritSound();
    }
    
    const SCALE = 10000;
    const rawAddScaled = Math.round(1 * totalMultiplier * SCALE);
    const currentScaled = Math.round(this.meritFractionAccumulator * SCALE);
    const totalScaled = currentScaled + rawAddScaled;
    const earnedMerits = Math.floor(totalScaled / SCALE) + critBonus;
    this.meritFractionAccumulator = (totalScaled - Math.floor(totalScaled / SCALE) * SCALE) / SCALE;
    
    this.showFloatText(earnedMerits, totalMultiplier, isCrit, comboMultiplier);
    
    this.rotateSutra();
    
    this.userMerits += earnedMerits;
    this.updateUserMerits();
    localStorage.setItem('cyberMuyuMerits', this.userMerits.toString());
    
    if (this.currentRoom && this.roomWs && this.roomWs.readyState === WebSocket.OPEN) {
      this.sendRoomKnock(totalMultiplier, isCrit);
    } else {
      this.sendKnockToServer(totalMultiplier, isCrit);
    }
    
    clearTimeout(this.comboTimeout);
    const timeout = this.getComboTimeout();
    this.comboTimeout = setTimeout(() => {
      this.combo = 0;
      this.updateCombo();
    }, timeout);
  }

  startAutoKnock() {
    if (this.autoKnockInterval) return;
    this.autoKnockEnabled = true;
    this.hit();
    this.autoKnockInterval = setInterval(() => {
      this.hit();
    }, this.autoKnockDelay);
    this.updateAutoKnockUI();
  }

  stopAutoKnock() {
    if (this.autoKnockInterval) {
      clearInterval(this.autoKnockInterval);
      this.autoKnockInterval = null;
    }
    this.autoKnockEnabled = false;
    this.updateAutoKnockUI();
  }

  toggleAutoKnock() {
    if (this.autoKnockEnabled) {
      this.stopAutoKnock();
    } else {
      this.startAutoKnock();
    }
  }

  updateAutoKnockUI() {
    const indicator = document.getElementById('autoKnockIndicator');
    if (indicator) {
      indicator.classList.toggle('active', this.autoKnockEnabled);
    }
    if (this.muyuEl) {
      this.muyuEl.classList.toggle('auto-knocking', this.autoKnockEnabled);
    }
  }

  devoutPrayer() {
    if (this.combo <= 0) {
      this.showPrayerResult(0);
      return;
    }
    const exchangedMerits = this.combo;
    this.combo = 0;
    this.updateCombo();
    clearTimeout(this.comboTimeout);
    this.userMerits += exchangedMerits;
    this.updateUserMerits();
    localStorage.setItem('cyberMuyuMerits', this.userMerits.toString());
    this.sendKnockToServer(1.0, false);
    this.showPrayerResult(exchangedMerits);
  }

  showPrayerResult(merits) {
    const container = document.createElement('div');
    container.className = 'prayer-overlay';
    if (merits > 0) {
      container.innerHTML = `
        <div class="prayer-content">
          <div class="prayer-icon">🙏</div>
          <div class="prayer-title">虔诚祈愿</div>
          <div class="prayer-merits">+${merits} 功德</div>
          <div class="prayer-desc">连击化为虔诚，功德圆满</div>
        </div>
      `;
    } else {
      container.innerHTML = `
        <div class="prayer-content">
          <div class="prayer-icon">🕯️</div>
          <div class="prayer-title">虔诚祈愿</div>
          <div class="prayer-desc">先积累连击，再祈愿换功德</div>
        </div>
      `;
    }
    document.body.appendChild(container);
    if (merits > 0) {
      this.showPrayerFloatText(merits);
    }
    setTimeout(() => {
      container.classList.add('fade-out');
      setTimeout(() => container.remove(), 500);
    }, 1800);
  }

  showPrayerFloatText(merits) {
    const floatText = document.createElement('div');
    floatText.className = 'float-text prayer-float';
    floatText.innerHTML = `<span class="prayer-text">🙏 祈愿 +${merits} 功德</span>`;
    floatText.style.left = '50%';
    floatText.style.top = '50%';
    this.floatContainer.appendChild(floatText);
    setTimeout(() => floatText.remove(), 2500);
  }

  playHitAnimation() {
    this.muyuEl.classList.add('hitting');
    this.stickContainer.classList.add('hitting');
    this.createParticleExplosion();
    
    setTimeout(() => {
      this.muyuEl.classList.remove('hitting');
      this.stickContainer.classList.remove('hitting');
    }, 100);
  }

  createParticleExplosion() {
    if (!this.particleContainer) return;
    
    const colorHex = {
      'color-pink': '#ff00ff',
      'color-cyan': '#00ffff',
      'color-purple': '#9d00ff'
    };
    const colorKeys = Object.keys(colorHex);
    const particleCount = Math.floor(Math.random() * 8) + 8;
    const trailLength = 5;
    
    for (let i = 0; i < particleCount; i++) {
      const colorKey = colorKeys[Math.floor(Math.random() * colorKeys.length)];
      const color = colorHex[colorKey];
      const baseSize = Math.random() * 10 + 5;
      const angle = (Math.PI * 2 / particleCount) * i + (Math.random() - 0.5) * 0.5;
      const distance = Math.random() * 90 + 60;
      const duration = 300;
      
      for (let t = 0; t < trailLength; t++) {
        const particle = document.createElement('div');
        particle.className = 'cyber-particle ' + colorKey;
        
        const sizeRatio = 1 - (t / trailLength) * 0.7;
        const size = baseSize * sizeRatio;
        const delay = t * 15;
        const opacityBase = 1 - (t / trailLength) * 0.6;
        
        particle.style.width = size + 'px';
        particle.style.height = size + 'px';
        particle.style.opacity = '0';
        
        this.particleContainer.appendChild(particle);
        
        let startTime = null;
        const animate = (timestamp) => {
          if (!startTime) startTime = timestamp;
          const elapsed = timestamp - startTime - delay;
          
          if (elapsed < 0) {
            requestAnimationFrame(animate);
            return;
          }
          
          const progress = Math.min(elapsed / duration, 1);
          const eased = 1 - Math.pow(1 - progress, 3);
          
          const currentDistance = distance * eased;
          const x = Math.cos(angle) * currentDistance;
          const y = Math.sin(angle) * currentDistance;
          const opacity = opacityBase * (1 - progress);
          const scale = 1 - progress * 0.5;
          
          particle.style.transform = `translate(calc(-50% + ${x}px), calc(-50% + ${y}px)) scale(${scale})`;
          particle.style.opacity = Math.max(0, opacity);
          
          if (progress < 1) {
            requestAnimationFrame(animate);
          } else {
            particle.remove();
          }
        };
        
        requestAnimationFrame(animate);
      }
    }
  }

  showFloatText(amount = 1, multiplier = 1.0, isCrit = false, comboMultiplier = 1.0) {
    const floatText = document.createElement('div');
    let className = 'float-text';
    
    if (isCrit) {
      className += ' crit';
    }
    
    floatText.className = className;
    
    let multiplierTag = '';
    if (multiplier !== 1.0) {
      const multiText = multiplier > 1 ? `+${Math.round((multiplier - 1) * 100)}%` : `-${Math.round((1 - multiplier) * 100)}%`;
      const multiClass = multiplier > 1 ? 'multi-bonus' : 'multi-penalty';
      multiplierTag = `<span class="float-multiplier ${multiClass}">${multiText}</span>`;
    }
    
    const comboTag = comboMultiplier > 1.0 ? `<span class="float-combo-multi">连击 x${comboMultiplier.toFixed(1)}</span>` : '';
    
    if (isCrit) {
      floatText.innerHTML = `<span class="crit-text">暴击! +${amount} 功德</span>${comboTag}${multiplierTag}`;
    } else if (amount === 0) {
      floatText.innerHTML = `<span style="opacity:0.6">心念微动</span>${comboTag}${multiplierTag}`;
    } else {
      floatText.innerHTML = `+${amount} 功德${comboTag}${multiplierTag}`;
    }
    
    const x = Math.random() * 100 - 50;
    const y = Math.random() * 30 - 15;
    
    floatText.style.left = `calc(50% + ${x}px)`;
    floatText.style.top = `calc(50% + ${y}px)`;
    
    this.floatContainer.appendChild(floatText);
    
    setTimeout(() => {
      floatText.remove();
    }, isCrit ? 1800 : 1200);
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

  async sendKnockToServer(multiplier = 1.0, isCrit = false) {
    try {
      const response = await fetch('/api/knock', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          userId: this.userId,
          username: this.username,
          combo: this.combo,
          multiplier: multiplier,
          isCrit: isCrit
        })
      });
      
      const data = await response.json();
      
      if (data.userId && !this.userId) {
        this.userId = data.userId;
        localStorage.setItem('cyberMuyuUserId', this.userId);
      }
      
      this.totalMerits = data.totalMerits;
      this.todayMerits = data.todayMerits;
      this.userMerits = data.userMerits;
      if (data.rank) {
        this.userRank = data.rank;
      }
      if (this.userProfile) {
        this.userProfile.todayMerits = data.todayMerits;
        this.userProfile.totalMerits = data.userMerits;
        this.userProfile.currentRank = data.rank || this.userProfile.currentRank;
        if (this.combo > (this.userProfile.maxCombo || 0)) {
          this.userProfile.maxCombo = this.combo;
        }
      }
      if (this.profileModal && this.profileModal.classList.contains('active') && this.userProfile) {
        this.renderProfileData(this.userProfile);
      }
      this.updateUserMerits();
      localStorage.setItem('cyberMuyuMerits', this.userMerits.toString());
      this.updateStatsDisplay();
      this.updateMiniStats();
      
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
      this.updateMiniStats();
    } catch (e) {
      console.error('加载统计数据失败:', e);
    }
  }

  async loadRanking(type) {
    const rankingType = type || this.currentRankingType || 'today';
    try {
      const response = await fetch('/api/ranking?type=' + encodeURIComponent(rankingType));
      const data = await response.json();
      this.renderRanking(data.ranking);
    } catch (e) {
      console.error('加载排行榜失败:', e);
      this.rankingListEl.innerHTML = '<div class="ranking-loading">加载失败</div>';
    }
  }

  bindRankingTabs() {
    if (!this.rankingTabsEl) return;
    const tabs = this.rankingTabsEl.querySelectorAll('.ranking-tab-btn');
    tabs.forEach(tab => {
      tab.addEventListener('click', () => {
        const type = tab.dataset.type;
        if (type === this.currentRankingType) return;
        tabs.forEach(t => t.classList.remove('active'));
        tab.classList.add('active');
        this.currentRankingType = type;
        if (this.rankingTitleTextEl) {
          const titles = {
            today: '今日排行榜',
            week: '本周排行榜',
            total: '总排行榜'
          };
          this.rankingTitleTextEl.textContent = titles[type] || '排行榜';
        }
        this.rankingListEl.innerHTML = '<div class="ranking-loading">加载中...</div>';
        this.loadRanking(type);
        this.loadUserRank(type);
      });
    });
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
      this.loadRanking(this.currentRankingType);
    }, 5000);
  }

  saveUsername() {
    const name = this.usernameInput.value.trim();
    if (name) {
      this.username = name;
      localStorage.setItem('cyberMuyuUsername', name);
      this.updateUsernameDisplay();
      if (this.profileName) this.profileName.textContent = name;
      if (this.profileNameInput) this.profileNameInput.value = name;
      this.toggleUserCard(false);
    }
  }

  saveProfileName() {
    const name = this.profileNameInput.value.trim();
    if (name) {
      this.username = name;
      localStorage.setItem('cyberMuyuUsername', name);
      this.updateUsernameDisplay();
      if (this.profileName) this.profileName.textContent = name;
      this.toggleProfileNameEdit(false);
    }
  }

  updateUsernameDisplay() {
    if (this.username) {
      this.usernameInput.value = this.username;
      if (this.userNameDisplay) this.userNameDisplay.textContent = this.username;
      if (this.profileName) this.profileName.textContent = this.username;
      if (this.profileNameInput) this.profileNameInput.value = this.username;
    } else {
      if (this.userNameDisplay) this.userNameDisplay.textContent = '匿名修士';
      if (this.profileName) this.profileName.textContent = '匿名修士';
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

  async loadFortuneStatus() {
    if (!this.userId) return;
    
    try {
      const response = await fetch(`/api/fortune/status?userId=${encodeURIComponent(this.userId)}`);
      const data = await response.json();
      
      if (data.success) {
        const lastReset = localStorage.getItem('cyberMuyuLastResetDate');
        const today = new Date().toDateString();
        if (lastReset !== today) {
          this.meritFractionAccumulator = 0;
          localStorage.setItem('cyberMuyuLastResetDate', today);
        }
        
        this.hasDrawnFortuneToday = data.hasDrawn;
        this.currentFortune = data.fortune;
        this.fortuneTypes = data.fortuneTypes || [];
        
        this.updateFortuneDisplay();
        this.updateFortuneButtonState();
        this.checkAndShowFortuneAutoPopup();
      }
    } catch (e) {
      console.error('加载运势状态失败:', e);
    }
  }

  updateFortuneDisplay() {
    if (this.currentFortuneDisplay) {
      if (this.currentFortune) {
        this.currentFortuneDisplay.innerHTML = `<span style="color:${this.currentFortune.color}">${this.currentFortune.icon} ${this.currentFortune.fortuneName}</span> <span style="font-size:0.75em;opacity:0.7">(${this.currentFortune.multiplier}x)</span>`;
      } else {
        this.currentFortuneDisplay.textContent = '未抽签';
      }
    }
  }

  updateFortuneButtonState() {
    if (this.hasDrawnFortuneToday) {
      if (this.fortuneBtn) {
        this.fortuneBtn.classList.add('drawn');
        const btnText = this.fortuneBtn.querySelector('.fortune-btn-text');
        if (btnText) btnText.textContent = '查看运势';
      }
      if (this.fortuneActionBtn) {
        this.fortuneActionBtn.disabled = true;
        this.fortuneActionBtn.style.display = 'none';
      }
      if (this.fortuneAlreadyDone) {
        this.fortuneAlreadyDone.style.display = 'block';
      }
    } else {
      if (this.fortuneBtn) {
        this.fortuneBtn.classList.remove('drawn');
        const btnText = this.fortuneBtn.querySelector('.fortune-btn-text');
        if (btnText) btnText.textContent = '今日抽签';
      }
      if (this.fortuneActionBtn) {
        this.fortuneActionBtn.disabled = false;
        this.fortuneActionBtn.style.display = 'block';
      }
      if (this.fortuneAlreadyDone) {
        this.fortuneAlreadyDone.style.display = 'none';
      }
    }
  }

  checkAndShowFortuneAutoPopup() {
    const today = new Date().toDateString();
    const lastShownDate = localStorage.getItem('cyberMuyuFortunePopupDate');
    
    if (!this.hasDrawnFortuneToday && lastShownDate !== today) {
      setTimeout(() => {
        this.openFortuneModal();
        localStorage.setItem('cyberMuyuFortunePopupDate', today);
      }, 1500);
    }
  }

  openFortuneModal() {
    if (!this.fortuneModal) return;
    this.updateFortuneButtonState();
    this.fortuneModal.classList.add('active');
  }

  closeFortuneModal() {
    if (!this.fortuneModal) return;
    if (this.isFortuneAnimating) return;
    this.fortuneModal.classList.remove('active');
  }

  async doDrawFortune() {
    if (this.hasDrawnFortuneToday || this.isFortuneAnimating) return;
    if (!this.userId) return;
    
    this.isFortuneAnimating = true;
    this.fortuneActionBtn.disabled = true;
    this.fortuneActionBtn.textContent = '抽签中...';
    
    try {
      const response = await fetch('/api/fortune/draw', {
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
      
      if (data.success || data.fortune) {
        this.hasDrawnFortuneToday = true;
        this.currentFortune = data.fortune;
        
        this.updateFortuneDisplay();
        this.updateFortuneButtonState();
        
        this.closeFortuneModal();
        setTimeout(() => {
          this.showFortuneResult(data.fortune);
        }, 300);
      } else {
        alert(data.message || '抽签失败');
        this.fortuneActionBtn.disabled = false;
        this.fortuneActionBtn.textContent = '🎲 开始抽签';
        this.isFortuneAnimating = false;
      }
    } catch (e) {
      console.error('抽签失败:', e);
      alert('抽签失败，请稍后重试');
      this.fortuneActionBtn.disabled = false;
      this.fortuneActionBtn.textContent = '🎲 开始抽签';
      this.isFortuneAnimating = false;
    }
  }

  showFortuneResult(fortune) {
    if (!this.fortuneResultPopup || !fortune) return;
    
    const descriptions = {
      great: '今日鸿运当头，修行事半功倍！心诚则灵，好运连连。',
      good: '今日运势颇佳，勤勉修行必有收获！吉人自有天相。',
      middle: '今日运势平稳，平常心修行即可。踏踏实实，方得始终。',
      small: '今日运势稍弱，宜静心沉淀。小不忍则乱大谋。',
      bad: '今日运势欠佳，诸事不宜急躁。静心忏悔，必能消灾解难。'
    };
    
    this.fortuneResultIcon.textContent = fortune.icon;
    this.fortuneResultTitle.textContent = fortune.fortuneName;
    this.fortuneResultTitle.style.color = fortune.color;
    this.fortuneResultMultiplier.textContent = `${fortune.multiplier}x 功德倍率`;
    this.fortuneResultMultiplier.style.color = fortune.color;
    this.fortuneResultDesc.textContent = descriptions[fortune.fortuneId] || descriptions.middle;
    
    if (this.fortuneResultAnimation) {
      this.fortuneResultAnimation.classList.remove('show');
      void this.fortuneResultAnimation.offsetWidth;
      this.fortuneResultAnimation.classList.add('show');
    }
    
    this.fortuneResultPopup.classList.add('active');
    this.isFortuneAnimating = false;
  }

  closeFortuneResultPopup() {
    if (!this.fortuneResultPopup) return;
    this.fortuneResultPopup.classList.remove('active');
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
        
        if (data.userMerits !== undefined) {
          this.userMerits = data.userMerits;
        } else {
          this.userMerits += data.totalReward;
        }
        if (data.rank) {
          this.userRank = data.rank;
        }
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

  initRoomUI() {
    this.loadRoomList();
  }

  openRoomModal() {
    if (!this.roomModal) return;
    this.roomModal.classList.add('active');
    this.loadRoomList();
  }

  closeRoomModal() {
    if (!this.roomModal) return;
    this.roomModal.classList.remove('active');
  }

  async loadRoomList() {
    if (!this.roomList) return;
    try {
      const response = await fetch('/api/room/list');
      const data = await response.json();
      if (data.success) {
        this.renderRoomList(data.rooms);
      }
    } catch (e) {
      console.error('加载房间列表失败:', e);
      this.roomList.innerHTML = '<div class="room-list-loading">加载失败</div>';
    }
  }

  renderRoomList(rooms) {
    if (!rooms || rooms.length === 0) {
      this.roomList.innerHTML = '<div class="room-list-loading">暂无活跃房间</div>';
      return;
    }
    const html = rooms.map(room => `
      <div class="room-list-item" data-room-id="${room.id}">
        <div class="room-list-info">
          <div class="room-list-name">${this.escapeHtml(room.name)}</div>
          <div class="room-list-id">ID: ${room.id}</div>
        </div>
        <div class="room-list-stats">
          <div class="room-list-members">👤 ${room.memberCount}</div>
          <div class="room-list-merits">✨ ${room.totalMerits.toLocaleString()}</div>
        </div>
        <button class="room-list-join-btn" data-room-id="${room.id}">加入</button>
      </div>
    `).join('');
    this.roomList.innerHTML = html;
    this.roomList.querySelectorAll('.room-list-join-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const roomId = btn.dataset.roomId;
        this.roomIdInput.value = roomId;
        this.joinRoom();
      });
    });
  }

  async createRoom() {
    if (!this.userId) return;
    this.roomCreateBtn.disabled = true;
    this.roomCreateBtn.textContent = '创建中...';
    try {
      const roomName = this.roomNameInput.value.trim();
      const response = await fetch('/api/room/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: this.userId,
          username: this.username,
          roomName: roomName || undefined
        })
      });
      const data = await response.json();
      if (data.success) {
        this.currentRoom = data.room;
        this.connectRoomWs(data.room.id);
        this.closeRoomModal();
        this.updateRoomStatusUI();
      } else {
        alert(data.message || '创建失败');
      }
    } catch (e) {
      console.error('创建房间失败:', e);
      alert('创建房间失败');
    }
    this.roomCreateBtn.disabled = false;
    this.roomCreateBtn.textContent = '创建共修房';
  }

  async joinRoom() {
    if (!this.userId) return;
    const roomId = this.roomIdInput.value.trim().toUpperCase();
    if (!roomId) {
      alert('请输入房间ID');
      return;
    }
    this.roomJoinBtn.disabled = true;
    this.roomJoinBtn.textContent = '加入中...';
    try {
      const response = await fetch('/api/room/join', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          roomId: roomId,
          userId: this.userId,
          username: this.username
        })
      });
      const data = await response.json();
      if (data.success) {
        this.currentRoom = data.room;
        this.connectRoomWs(roomId);
        this.closeRoomModal();
        this.updateRoomStatusUI();
      } else {
        alert(data.message || '加入失败');
      }
    } catch (e) {
      console.error('加入房间失败:', e);
      alert('加入房间失败');
    }
    this.roomJoinBtn.disabled = false;
    this.roomJoinBtn.textContent = '加入共修';
  }

  connectRoomWs(roomId) {
    if (this.roomWs) {
      this.roomWs.close();
    }
    const protocol = location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${protocol}//${location.host}`;
    this.roomWs = new WebSocket(wsUrl);
    this.roomWs.onopen = () => {
      this.roomWs.send(JSON.stringify({
        type: 'join_room',
        roomId: roomId,
        userId: this.userId,
        username: this.username
      }));
    };
    this.roomWs.onmessage = (event) => {
      let msg;
      try {
        msg = JSON.parse(event.data);
      } catch (e) {
        return;
      }
      this.handleRoomMessage(msg);
    };
    this.roomWs.onclose = () => {
      if (this.currentRoom) {
        this.scheduleRoomReconnect();
      }
    };
    this.roomWs.onerror = (err) => {
      console.error('房间WebSocket错误:', err);
    };
  }

  scheduleRoomReconnect() {
    if (this.roomReconnectTimer) return;
    this.roomReconnectTimer = setTimeout(() => {
      this.roomReconnectTimer = null;
      if (this.currentRoom) {
        this.connectRoomWs(this.currentRoom.id);
      }
    }, 3000);
  }

  handleRoomMessage(msg) {
    switch (msg.type) {
      case 'room_joined':
        this.currentRoom = msg.room;
        this.updateRoomStatusUI();
        break;
      case 'member_joined':
        this.currentRoom = msg.room;
        this.updateRoomStatusUI();
        break;
      case 'member_knocked':
        this.currentRoom = msg.room;
        this.updateRoomStatusUI();
        if (msg.totalMerits !== undefined) {
          this.totalMerits = msg.totalMerits;
          this.todayMerits = msg.todayMerits;
          this.updateStatsDisplay();
        }
        if (msg.userId !== this.userId) {
          const earned = msg.earnedMerits || 1;
          const multi = msg.multiplier || 1.0;
          this.showRemoteFloatText(msg.username, msg.combo, earned, multi);
          this.playRemoteKnockAnimation();
        } else {
          if (msg.earnedMerits !== undefined) {
            this.userMerits = msg.merits;
            this.updateUserMerits();
            localStorage.setItem('cyberMuyuMerits', this.userMerits.toString());
          }
        }
        if (msg.newlyUnlockedAchievements && msg.newlyUnlockedAchievements.length > 0) {
          if (msg.userId === this.userId) {
            msg.newlyUnlockedAchievements.forEach(achievement => {
              this.showAchievementNotification(achievement);
            });
            this.loadAchievements();
          }
        }
        break;
      case 'member_left':
        this.currentRoom = msg.room;
        this.updateRoomStatusUI();
        break;
      case 'room_left':
        this.currentRoom = null;
        this.updateRoomStatusUI();
        break;
      case 'room_destroyed':
        this.currentRoom = null;
        this.updateRoomStatusUI();
        alert(msg.message || '房间已销毁');
        break;
      case 'error':
        console.error('房间错误:', msg.message);
        break;
    }
  }

  sendRoomKnock(multiplier = 1.0, isCrit = false) {
    if (!this.roomWs || !this.currentRoom || this.roomWs.readyState !== WebSocket.OPEN) return;
    this.roomWs.send(JSON.stringify({
      type: 'knock',
      userId: this.userId,
      username: this.username,
      combo: this.combo,
      multiplier: multiplier,
      isCrit: isCrit
    }));
  }

  async leaveRoom() {
    if (!this.currentRoom) return;
    const roomId = this.currentRoom.id;
    if (this.roomWs && this.roomWs.readyState === WebSocket.OPEN) {
      this.roomWs.send(JSON.stringify({
        type: 'leave_room',
        userId: this.userId
      }));
    }
    if (this.roomWs) {
      this.roomWs.close();
      this.roomWs = null;
    }
    try {
      await fetch('/api/room/leave', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ roomId: roomId, userId: this.userId })
      });
    } catch (e) {
      console.error('离开房间失败:', e);
    }
    this.currentRoom = null;
    if (this.roomReconnectTimer) {
      clearTimeout(this.roomReconnectTimer);
      this.roomReconnectTimer = null;
    }
    this.updateRoomStatusUI();
  }

  updateRoomStatusUI() {
    if (this.currentRoom) {
      this.roomStatusBox.style.display = 'block';
      this.roomStatusName.textContent = `${this.currentRoom.name} (${this.currentRoom.id})`;
      this.roomTotalMerits.textContent = this.currentRoom.totalMerits.toLocaleString();
      this.roomMemberCount.textContent = this.currentRoom.memberCount;
      this.renderRoomRanking(this.currentRoom.members);
    } else {
      this.roomStatusBox.style.display = 'none';
    }
  }

  renderRoomRanking(members) {
    if (!members || members.length === 0) {
      this.roomRankingList.innerHTML = '';
      return;
    }
    const html = members.map((m, i) => `
      <div class="room-ranking-item ${i < 3 ? 'top-' + (i + 1) : ''} ${m.userId === this.userId ? 'self' : ''}">
        <span class="room-ranking-num">${i + 1}</span>
        <span class="room-ranking-name">${this.escapeHtml(m.username)}</span>
        <span class="room-ranking-score">${m.merits.toLocaleString()}</span>
      </div>
    `).join('');
    this.roomRankingList.innerHTML = html;
  }

  showRemoteFloatText(username, combo, earnedMerits = 1, multiplier = 1.0) {
    if (!this.remoteFloatContainer) return;
    const floatText = document.createElement('div');
    floatText.className = 'remote-float-text';
    
    let multiTag = '';
    if (multiplier !== 1.0) {
      const multiText = multiplier > 1 ? `+${Math.round((multiplier - 1) * 100)}%` : `-${Math.round((1 - multiplier) * 100)}%`;
      multiTag = ` <span style="color:${multiplier > 1 ? '#ffd700' : '#ff6b6b'}">${multiText}</span>`;
    }
    
    const comboText = combo && combo > 1 ? ` x${combo}` : '';
    if (earnedMerits === 0) {
      floatText.innerHTML = `${this.escapeHtml(username)} <span style="opacity:0.6">心念微动</span>${comboText}${multiTag}`;
    } else {
      floatText.innerHTML = `${this.escapeHtml(username)} +${earnedMerits}${comboText}${multiTag}`;
    }
    const x = Math.random() * 160 - 80;
    const y = Math.random() * 60 - 30;
    floatText.style.left = `calc(50% + ${x}px)`;
    floatText.style.top = `calc(50% + ${y}px)`;
    if (combo && combo >= 10) {
      floatText.classList.add('combo-high');
    } else if (combo && combo >= 5) {
      floatText.classList.add('combo-mid');
    }
    this.remoteFloatContainer.appendChild(floatText);
    setTimeout(() => {
      floatText.remove();
    }, 1500);
  }

  playRemoteKnockAnimation() {
    if (!this.muyuEl) return;
    this.muyuEl.classList.add('remote-hitting');
    setTimeout(() => {
      this.muyuEl.classList.remove('remote-hitting');
    }, 150);
  }

  openSettingsModal() {
    if (!this.settingsModal) return;
    this.initSettingsUI();
    this.settingsModal.classList.add('active');
  }

  closeSettingsModal() {
    if (!this.settingsModal) return;
    this.settingsModal.classList.remove('active');
  }

  initSettingsUI() {
    if (this.soundStyleList) {
      const items = this.soundStyleList.querySelectorAll('.sound-style-item');
      items.forEach(item => {
        if (item.dataset.style === this.currentSoundStyle) {
          item.classList.add('active');
        } else {
          item.classList.remove('active');
        }
      });
    }
    if (this.knockVolumeSlider) {
      this.knockVolumeSlider.value = Math.round(this.knockVolume * 100);
    }
    if (this.knockVolumeValue) {
      this.knockVolumeValue.textContent = Math.round(this.knockVolume * 100) + '%';
    }
    if (this.bgmVolumeSlider) {
      this.bgmVolumeSlider.value = Math.round(this.bgmVolume * 100);
    }
    if (this.bgmVolumeValue) {
      this.bgmVolumeValue.textContent = Math.round(this.bgmVolume * 100) + '%';
    }
  }

  changeSoundStyle(style) {
    if (!style || style === this.currentSoundStyle) return;
    this.currentSoundStyle = style;
    localStorage.setItem('cyberMuyuSoundStyle', style);
    if (this.soundStyleList) {
      const items = this.soundStyleList.querySelectorAll('.sound-style-item');
      items.forEach(item => {
        if (item.dataset.style === style) {
          item.classList.add('active');
        } else {
          item.classList.remove('active');
        }
      });
    }
    this.playKnockSound();
  }

  initZenPlayer() {
    this.zenToggleEl = document.getElementById('zenPlayerToggle');
    this.zenPanelEl = document.getElementById('zenPlayerPanel');
    this.zenCollapseBtn = document.getElementById('zenPlayerCollapseBtn');
    this.zenPlayBtn = document.getElementById('zenPlayBtn');
    this.zenPrevBtn = document.getElementById('zenPrevBtn');
    this.zenNextBtn = document.getElementById('zenNextBtn');
    this.zenTrackNameEl = document.getElementById('zenTrackName');
    this.zenTrackDescEl = document.getElementById('zenTrackDesc');
    this.zenVolumeSlider = document.getElementById('zenVolumeSlider');
    this.zenVolumeValueEl = document.getElementById('zenVolumeValue');
    this.zenVisualizerEl = document.getElementById('zenVisualizer');
    this.zenTrackListEl = document.getElementById('zenTrackList');

    if (!this.zenToggleEl) return;

    this.zenToggleEl.addEventListener('click', () => this.toggleZenPanel());
    this.zenCollapseBtn.addEventListener('click', () => this.closeZenPanel());
    this.zenPlayBtn.addEventListener('click', () => this.toggleZenPlay());
    this.zenPrevBtn.addEventListener('click', () => this.zenPrev());
    this.zenNextBtn.addEventListener('click', () => this.zenNext());
    this.zenVolumeSlider.addEventListener('input', (e) => {
      this.zenVolume = parseInt(e.target.value) / 100;
      this.zenVolumeValueEl.textContent = e.target.value + '%';
      if (this.zenMasterGain) {
        this.zenMasterGain.gain.setTargetAtTime(this.zenVolume * 0.6, this.zenPlayerCtx.currentTime, 0.05);
      }
      localStorage.setItem('zenMusicVolume', this.zenVolume.toString());
    });

    this.zenVolumeSlider.value = Math.round(this.zenVolume * 100);
    this.zenVolumeValueEl.textContent = Math.round(this.zenVolume * 100) + '%';

    this.zenCurrentTrack = parseInt(localStorage.getItem('zenMusicTrack') || '0');
    if (this.zenCurrentTrack < 0 || this.zenCurrentTrack >= this.zenTracks.length) {
      this.zenCurrentTrack = 0;
    }

    this.renderZenTrackList();
    this.updateZenTrackInfo();
    this.createZenVisualizer();

    const wasPlaying = localStorage.getItem('zenMusicPlaying') === 'true';
    if (wasPlaying) {
      this.zenIsPlaying = true;
      this.zenPlayBtn.textContent = '⏸';
      this.zenPlayBtn.classList.add('playing');
      this.zenToggleEl.classList.add('playing');
      this.startZenVisualizer();
      document.addEventListener('click', () => {
        this.zenResumeAutoPlay();
      }, { once: true });
    }
  }

  zenResumeAutoPlay() {
    if (this.zenIsPlaying && !this.zenPlayerCtx) {
      this.zenPlayCurrentTrack();
    }
  }

  toggleZenPanel() {
    this.zenPanelEl.classList.toggle('open');
  }

  closeZenPanel() {
    this.zenPanelEl.classList.remove('open');
  }

  toggleZenPlay() {
    if (this.zenIsPlaying) {
      this.zenPause();
    } else {
      this.zenPlayCurrentTrack();
    }
  }

  zenPlayCurrentTrack() {
    if (!this.zenPlayerCtx) {
      this.zenPlayerCtx = new (window.AudioContext || window.webkitAudioContext)();
      this.zenMasterGain = this.zenPlayerCtx.createGain();
      this.zenMasterGain.gain.value = this.zenVolume * 0.6;
      this.zenMasterGain.connect(this.zenPlayerCtx.destination);
    }

    if (this.zenPlayerCtx.state === 'suspended') {
      this.zenPlayerCtx.resume();
    }

    this.zenStopActiveNodes();
    this.zenIsPlaying = true;
    this.zenPlayBtn.textContent = '⏸';
    this.zenPlayBtn.classList.add('playing');
    this.zenToggleEl.classList.add('playing');
    localStorage.setItem('zenMusicPlaying', 'true');
    this.startZenVisualizer();

    const trackFn = [
      () => this.zenTrack1_EmptyMountain(),
      () => this.zenTrack2_SpringWater(),
      () => this.zenTrack3_BellChime(),
      () => this.zenTrack4_LotusBloom()
    ];

    const fn = trackFn[this.zenCurrentTrack % trackFn.length];
    fn();
  }

  zenPause() {
    this.zenStopActiveNodes();
    this.zenIsPlaying = false;
    this.zenPlayBtn.textContent = '▶';
    this.zenPlayBtn.classList.remove('playing');
    this.zenToggleEl.classList.remove('playing');
    localStorage.setItem('zenMusicPlaying', 'false');
    this.stopZenVisualizer();
  }

  zenStopActiveNodes() {
    clearTimeout(this.zenLoopTimer);
    this.zenActiveNodes.forEach(n => {
      try { n.stop(); } catch(e) {}
      try { n.disconnect(); } catch(e) {}
    });
    this.zenActiveNodes = [];
  }

  zenPrev() {
    this.zenCurrentTrack = (this.zenCurrentTrack - 1 + this.zenTracks.length) % this.zenTracks.length;
    localStorage.setItem('zenMusicTrack', this.zenCurrentTrack.toString());
    this.updateZenTrackInfo();
    this.renderZenTrackList();
    if (this.zenIsPlaying) {
      this.zenPlayCurrentTrack();
    }
  }

  zenNext() {
    this.zenCurrentTrack = (this.zenCurrentTrack + 1) % this.zenTracks.length;
    localStorage.setItem('zenMusicTrack', this.zenCurrentTrack.toString());
    this.updateZenTrackInfo();
    this.renderZenTrackList();
    if (this.zenIsPlaying) {
      this.zenPlayCurrentTrack();
    }
  }

  updateZenTrackInfo() {
    const track = this.zenTracks[this.zenCurrentTrack];
    this.zenTrackNameEl.textContent = track.name;
    this.zenTrackDescEl.textContent = track.desc;
  }

  renderZenTrackList() {
    if (!this.zenTrackListEl) return;
    const html = this.zenTracks.map((t, i) => `
      <div class="zen-track-item ${i === this.zenCurrentTrack ? 'active' : ''}" data-index="${i}">
        <span class="zen-track-item-icon">${t.icon}</span>
        <div class="zen-track-item-info">
          <div class="zen-track-item-name">${t.name}</div>
        </div>
        <span class="zen-track-item-duration">${t.duration}s</span>
      </div>
    `).join('');
    this.zenTrackListEl.innerHTML = html;
    this.zenTrackListEl.querySelectorAll('.zen-track-item').forEach(el => {
      el.addEventListener('click', () => {
        this.zenCurrentTrack = parseInt(el.dataset.index);
        localStorage.setItem('zenMusicTrack', this.zenCurrentTrack.toString());
        this.updateZenTrackInfo();
        this.renderZenTrackList();
        if (this.zenIsPlaying) {
          this.zenPlayCurrentTrack();
        }
      });
    });
  }

  createZenVisualizer() {
    if (!this.zenVisualizerEl) return;
    this.zenVisualizerEl.innerHTML = '';
    this.zenVisualizerBars = [];
    for (let i = 0; i < 16; i++) {
      const bar = document.createElement('div');
      bar.className = 'zen-visualizer-bar';
      bar.style.height = '2px';
      this.zenVisualizerEl.appendChild(bar);
      this.zenVisualizerBars.push(bar);
    }
  }

  startZenVisualizer() {
    this.stopZenVisualizer();
    const animate = () => {
      this.zenVisualizerBars.forEach((bar, i) => {
        const h = this.zenIsPlaying
          ? Math.max(2, Math.random() * 28 + 4)
          : 2;
        bar.style.height = h + 'px';
      });
      this.zenVisualizerTimer = setTimeout(animate, 180);
    };
    animate();
  }

  stopZenVisualizer() {
    clearTimeout(this.zenVisualizerTimer);
    this.zenVisualizerBars.forEach(bar => {
      bar.style.height = '2px';
    });
  }

  zenScheduleLoop(duration, fn) {
    this.zenLoopTimer = setTimeout(() => {
      if (this.zenIsPlaying) fn();
    }, duration * 1000);
  }

  zenTrack1_EmptyMountain() {
    const ctx = this.zenPlayerCtx;
    const now = ctx.currentTime;
    const master = this.zenMasterGain;

    const notes = [261.6, 293.7, 329.6, 392.0, 440.0, 392.0, 329.6, 293.7];
    const noteDur = 1.8;

    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      const t = now + i * noteDur;
      gain.gain.setValueAtTime(0, t);
      gain.gain.linearRampToValueAtTime(0.25, t + 0.15);
      gain.gain.exponentialRampToValueAtTime(0.01, t + noteDur);
      osc.connect(gain);
      gain.connect(master);
      osc.start(t);
      osc.stop(t + noteDur);
      this.zenActiveNodes.push(osc);

      const osc2 = ctx.createOscillator();
      const gain2 = ctx.createGain();
      osc2.type = 'sine';
      osc2.frequency.value = freq * 2.0;
      gain2.gain.setValueAtTime(0, t);
      gain2.gain.linearRampToValueAtTime(0.06, t + 0.1);
      gain2.gain.exponentialRampToValueAtTime(0.001, t + noteDur * 0.6);
      osc2.connect(gain2);
      gain2.connect(master);
      osc2.start(t);
      osc2.stop(t + noteDur);
      this.zenActiveNodes.push(osc2);
    });

    const padOsc = ctx.createOscillator();
    const padGain = ctx.createGain();
    const padFilter = ctx.createBiquadFilter();
    padOsc.type = 'sine';
    padOsc.frequency.value = 130.8;
    padFilter.type = 'lowpass';
    padFilter.frequency.value = 300;
    padGain.gain.setValueAtTime(0, now);
    padGain.gain.linearRampToValueAtTime(0.12, now + 2);
    padGain.gain.setValueAtTime(0.12, now + 12);
    padGain.gain.exponentialRampToValueAtTime(0.001, now + 16);
    padOsc.connect(padFilter);
    padFilter.connect(padGain);
    padGain.connect(master);
    padOsc.start(now);
    padOsc.stop(now + 16);
    this.zenActiveNodes.push(padOsc);

    const reverbOsc = ctx.createOscillator();
    const reverbGain = ctx.createGain();
    reverbOsc.type = 'triangle';
    reverbOsc.frequency.value = 196.0;
    reverbGain.gain.setValueAtTime(0, now);
    reverbGain.gain.linearRampToValueAtTime(0.05, now + 3);
    reverbGain.gain.setValueAtTime(0.05, now + 11);
    reverbGain.gain.exponentialRampToValueAtTime(0.001, now + 16);
    reverbOsc.connect(reverbGain);
    reverbGain.connect(master);
    reverbOsc.start(now);
    reverbOsc.stop(now + 16);
    this.zenActiveNodes.push(reverbOsc);

    this.zenScheduleLoop(16, () => this.zenTrack1_EmptyMountain());
  }

  zenTrack2_SpringWater() {
    const ctx = this.zenPlayerCtx;
    const now = ctx.currentTime;
    const master = this.zenMasterGain;

    for (let i = 0; i < 24; i++) {
      const t = now + i * 0.8;
      const baseFreq = 800 + Math.random() * 1200;
      const bufLen = Math.floor(ctx.sampleRate * 0.12);
      const buf = ctx.createBuffer(1, bufLen, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let s = 0; s < bufLen; s++) {
        data[s] = (Math.random() * 2 - 1) * (1 - s / bufLen);
      }
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = baseFreq;
      bp.Q.value = 8;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.15, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
      src.connect(bp);
      bp.connect(g);
      g.connect(master);
      src.start(t);
      src.stop(t + 0.15);
      this.zenActiveNodes.push(src);
    }

    const melody = [523.3, 587.3, 659.3, 523.3, 784.0, 659.3, 587.3, 523.3];
    melody.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      const t = now + i * 2.4;
      gain.gain.setValueAtTime(0, t);
      gain.gain.linearRampToValueAtTime(0.18, t + 0.2);
      gain.gain.exponentialRampToValueAtTime(0.01, t + 2.2);
      osc.connect(gain);
      gain.connect(master);
      osc.start(t);
      osc.stop(t + 2.4);
      this.zenActiveNodes.push(osc);
    });

    const padOsc = ctx.createOscillator();
    const padGain = ctx.createGain();
    const padFilter = ctx.createBiquadFilter();
    padOsc.type = 'sine';
    padOsc.frequency.value = 196.0;
    padFilter.type = 'lowpass';
    padFilter.frequency.value = 250;
    padGain.gain.setValueAtTime(0, now);
    padGain.gain.linearRampToValueAtTime(0.08, now + 2);
    padGain.gain.setValueAtTime(0.08, now + 16);
    padGain.gain.exponentialRampToValueAtTime(0.001, now + 20);
    padOsc.connect(padFilter);
    padFilter.connect(padGain);
    padGain.connect(master);
    padOsc.start(now);
    padOsc.stop(now + 20);
    this.zenActiveNodes.push(padOsc);

    this.zenScheduleLoop(20, () => this.zenTrack2_SpringWater());
  }

  zenTrack3_BellChime() {
    const ctx = this.zenPlayerCtx;
    const now = ctx.currentTime;
    const master = this.zenMasterGain;

    const bellFreqs = [523.3, 659.3, 784.0, 1047];
    const intervals = [0, 4, 7, 12];

    intervals.forEach((offset, idx) => {
      const t = now + offset;
      const freq = bellFreqs[idx];

      const osc1 = ctx.createOscillator();
      const gain1 = ctx.createGain();
      osc1.type = 'sine';
      osc1.frequency.setValueAtTime(freq, t);
      osc1.frequency.exponentialRampToValueAtTime(freq * 0.98, t + 4);
      gain1.gain.setValueAtTime(0.3, t);
      gain1.gain.exponentialRampToValueAtTime(0.001, t + 4);
      osc1.connect(gain1);
      gain1.connect(master);
      osc1.start(t);
      osc1.stop(t + 4);
      this.zenActiveNodes.push(osc1);

      const osc2 = ctx.createOscillator();
      const gain2 = ctx.createGain();
      osc2.type = 'sine';
      osc2.frequency.value = freq * 2.76;
      gain2.gain.setValueAtTime(0.08, t);
      gain2.gain.exponentialRampToValueAtTime(0.001, t + 2.5);
      osc2.connect(gain2);
      gain2.connect(master);
      osc2.start(t);
      osc2.stop(t + 3);
      this.zenActiveNodes.push(osc2);

      const osc3 = ctx.createOscillator();
      const gain3 = ctx.createGain();
      osc3.type = 'sine';
      osc3.frequency.value = freq * 5.4;
      gain3.gain.setValueAtTime(0.03, t);
      gain3.gain.exponentialRampToValueAtTime(0.001, t + 1.5);
      osc3.connect(gain3);
      gain3.connect(master);
      osc3.start(t);
      osc3.stop(t + 2);
      this.zenActiveNodes.push(osc3);
    });

    const drone = ctx.createOscillator();
    const droneGain = ctx.createGain();
    const droneFilter = ctx.createBiquadFilter();
    drone.type = 'sine';
    drone.frequency.value = 130.8;
    droneFilter.type = 'lowpass';
    droneFilter.frequency.value = 200;
    droneGain.gain.setValueAtTime(0, now);
    droneGain.gain.linearRampToValueAtTime(0.1, now + 2);
    droneGain.gain.setValueAtTime(0.1, now + 14);
    droneGain.gain.exponentialRampToValueAtTime(0.001, now + 18);
    drone.connect(droneFilter);
    droneFilter.connect(droneGain);
    droneGain.connect(master);
    drone.start(now);
    drone.stop(now + 18);
    this.zenActiveNodes.push(drone);

    this.zenScheduleLoop(18, () => this.zenTrack3_BellChime());
  }

  zenTrack4_LotusBloom() {
    const ctx = this.zenPlayerCtx;
    const now = ctx.currentTime;
    const master = this.zenMasterGain;

    const padFreqs = [261.6, 329.6, 392.0];
    padFreqs.forEach(freq => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const filter = ctx.createBiquadFilter();
      osc.type = 'sine';
      osc.frequency.value = freq;
      filter.type = 'lowpass';
      filter.frequency.value = 400;
      gain.gain.setValueAtTime(0, now);
      gain.gain.linearRampToValueAtTime(0.1, now + 3);
      gain.gain.setValueAtTime(0.1, now + 17);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 22);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(master);
      osc.start(now);
      osc.stop(now + 22);
      this.zenActiveNodes.push(osc);
    });

    const arpNotes = [523.3, 659.3, 784.0, 1047, 784.0, 659.3, 523.3, 659.3,
                      784.0, 1047, 1318, 1047, 784.0, 659.3, 784.0, 1047];
    arpNotes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      const t = now + i * 1.35;
      gain.gain.setValueAtTime(0, t);
      gain.gain.linearRampToValueAtTime(0.12, t + 0.08);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 1.2);
      osc.connect(gain);
      gain.connect(master);
      osc.start(t);
      osc.stop(t + 1.3);
      this.zenActiveNodes.push(osc);
    });

    for (let i = 0; i < 8; i++) {
      const t = now + 3 + i * 2.2;
      const bufLen = Math.floor(ctx.sampleRate * 0.2);
      const buf = ctx.createBuffer(1, bufLen, ctx.sampleRate);
      const d = buf.getChannelData(0);
      for (let s = 0; s < bufLen; s++) {
        d[s] = (Math.random() * 2 - 1) * (1 - s / bufLen) * 0.3;
      }
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 2000 + i * 300;
      bp.Q.value = 5;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.06, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
      src.connect(bp);
      bp.connect(g);
      g.connect(master);
      src.start(t);
      src.stop(t + 0.25);
      this.zenActiveNodes.push(src);
    }

    this.zenScheduleLoop(22, () => this.zenTrack4_LotusBloom());
  }

  async openShareModal() {
    if (!this.shareModal) return;
    this.shareModal.classList.add('active');
    this.shareCopyTip.style.display = 'none';
    
    await this.loadUserRank();
    this.generateSharePoster();
  }

  closeShareModal() {
    if (!this.shareModal) return;
    this.shareModal.classList.remove('active');
  }

  async generateSharePoster() {
    if (!this.shareCanvas) return;
    
    const canvas = this.shareCanvas;
    const ctx = canvas.getContext('2d');
    const width = canvas.width;
    const height = canvas.height;
    
    ctx.clearRect(0, 0, width, height);
    
    this.drawShareBackground(ctx, width, height);
    this.drawShareGrid(ctx, width, height);
    this.drawShareGlowEffects(ctx, width, height);
    this.drawShareHeader(ctx, width);
    this.drawShareUserInfo(ctx, width);
    this.drawShareStats(ctx, width);
    this.drawShareQRCode(ctx, width, height);
    this.drawShareFooter(ctx, width, height);
  }

  drawShareBackground(ctx, width, height) {
    const gradient = ctx.createLinearGradient(0, 0, width, height);
    gradient.addColorStop(0, '#0a0a1a');
    gradient.addColorStop(0.5, '#0d0d2b');
    gradient.addColorStop(1, '#0a0a1a');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, width, height);
    
    const cornerGradient = ctx.createRadialGradient(0, 0, 0, 0, 0, 300);
    cornerGradient.addColorStop(0, 'rgba(255, 0, 255, 0.15)');
    cornerGradient.addColorStop(1, 'transparent');
    ctx.fillStyle = cornerGradient;
    ctx.fillRect(0, 0, width, height);
    
    const cornerGradient2 = ctx.createRadialGradient(width, height, 0, width, height, 300);
    cornerGradient2.addColorStop(0, 'rgba(0, 255, 255, 0.15)');
    cornerGradient2.addColorStop(1, 'transparent');
    ctx.fillStyle = cornerGradient2;
    ctx.fillRect(0, 0, width, height);
  }

  drawShareGrid(ctx, width, height) {
    ctx.strokeStyle = 'rgba(255, 0, 255, 0.05)';
    ctx.lineWidth = 1;
    const gridSize = 40;
    
    for (let x = 0; x < width; x += gridSize) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
      ctx.stroke();
    }
    
    ctx.strokeStyle = 'rgba(0, 255, 255, 0.05)';
    for (let y = 0; y < height; y += gridSize) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }
  }

  drawShareGlowEffects(ctx, width, height) {
    ctx.save();
    
    const gradient1 = ctx.createRadialGradient(width / 2, 150, 0, width / 2, 150, 200);
    gradient1.addColorStop(0, 'rgba(255, 0, 255, 0.2)');
    gradient1.addColorStop(1, 'transparent');
    ctx.fillStyle = gradient1;
    ctx.fillRect(0, 0, width, 350);
    
    const gradient2 = ctx.createRadialGradient(width / 2, height - 200, 0, width / 2, height - 200, 250);
    gradient2.addColorStop(0, 'rgba(0, 255, 255, 0.15)');
    gradient2.addColorStop(1, 'transparent');
    ctx.fillStyle = gradient2;
    ctx.fillRect(0, height - 450, width, 450);
    
    ctx.restore();
  }

  drawShareHeader(ctx, width) {
    ctx.save();
    
    ctx.shadowColor = '#ff00ff';
    ctx.shadowBlur = 20;
    ctx.strokeStyle = '#ff00ff';
    ctx.lineWidth = 2;
    
    const barWidth = 80;
    const barY = 60;
    const centerX = width / 2;
    
    ctx.beginPath();
    ctx.moveTo(centerX - barWidth - 60, barY);
    ctx.lineTo(centerX - 60, barY);
    ctx.stroke();
    
    ctx.beginPath();
    ctx.moveTo(centerX + 60, barY);
    ctx.lineTo(centerX + barWidth + 60, barY);
    ctx.stroke();
    
    ctx.shadowBlur = 30;
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 36px "Microsoft YaHei", "PingFang SC", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('赛博木鱼', centerX, 70);
    
    ctx.shadowColor = '#00ffff';
    ctx.shadowBlur = 15;
    ctx.fillStyle = '#00ffff';
    ctx.font = '16px "Courier New", monospace';
    ctx.fillText('CYBER MUYU · 电子修行', centerX, 100);
    
    ctx.restore();
  }

  drawShareUserInfo(ctx, width) {
    ctx.save();
    
    const centerX = width / 2;
    const startY = 160;
    
    ctx.shadowColor = '#ffd700';
    ctx.shadowBlur = 10;
    ctx.fillStyle = '#aaa';
    ctx.font = '18px "Microsoft YaHei", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('修士', centerX, startY);
    
    const displayName = this.username || '匿名修士';
    ctx.shadowBlur = 20;
    ctx.shadowColor = '#ff00ff';
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 32px "Microsoft YaHei", sans-serif';
    ctx.fillText(displayName, centerX, startY + 45);
    
    if (this.userEquipment && this.userEquipment.title) {
      ctx.shadowColor = '#ffd700';
      ctx.shadowBlur = 10;
      ctx.fillStyle = '#ffd700';
      ctx.font = '16px "Microsoft YaHei", sans-serif';
      ctx.fillText(`「${this.userEquipment.title}」`, centerX, startY + 75);
    }
    
    ctx.restore();
  }

  drawShareStats(ctx, width) {
    ctx.save();
    
    const centerX = width / 2;
    const startY = 280;
    
    ctx.shadowColor = '#00ffff';
    ctx.shadowBlur = 10;
    ctx.strokeStyle = 'rgba(0, 255, 255, 0.3)';
    ctx.lineWidth = 1;
    
    const cardWidth = 240;
    const cardHeight = 120;
    const cardX = centerX - cardWidth / 2;
    const cardY = startY;
    
    ctx.beginPath();
    ctx.roundRect(cardX, cardY, cardWidth, cardHeight, 15);
    ctx.stroke();
    
    ctx.fillStyle = 'rgba(0, 255, 255, 0.05)';
    ctx.fill();
    
    ctx.shadowBlur = 8;
    ctx.fillStyle = '#00ffff';
    ctx.font = '16px "Microsoft YaHei", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('功德圆满', centerX, cardY + 35);
    
    ctx.shadowColor = '#ffff00';
    ctx.shadowBlur = 15;
    ctx.fillStyle = '#ffff00';
    ctx.font = 'bold 42px "Courier New", monospace';
    ctx.fillText(this.userMerits.toLocaleString(), centerX, cardY + 80);
    
    ctx.shadowColor = '#ff00ff';
    ctx.shadowBlur = 10;
    ctx.fillStyle = '#ff00ff';
    ctx.font = '14px "Microsoft YaHei", sans-serif';
    ctx.fillText('功德', centerX, cardY + 105);
    
    const rankY = startY + 160;
    
    ctx.shadowColor = '#ffd700';
    ctx.shadowBlur = 10;
    ctx.fillStyle = '#ffd700';
    ctx.font = 'bold 24px "Microsoft YaHei", sans-serif';
    ctx.textAlign = 'center';
    
    const rankText = this.userRank ? `第 ${this.userRank} 名` : '修行中';
    ctx.fillText(rankText, centerX - 80, rankY + 30);
    
    ctx.fillStyle = '#aaa';
    ctx.font = '14px "Microsoft YaHei", sans-serif';
    ctx.fillText('今日排行', centerX - 80, rankY + 55);
    
    ctx.shadowColor = '#00ffff';
    ctx.shadowBlur = 10;
    ctx.fillStyle = '#00ffff';
    ctx.font = 'bold 24px "Microsoft YaHei", sans-serif';
    
    const today = new Date();
    const dateStr = `${today.getMonth() + 1}月${today.getDate()}日`;
    ctx.fillText(dateStr, centerX + 80, rankY + 30);
    
    ctx.fillStyle = '#aaa';
    ctx.font = '14px "Microsoft YaHei", sans-serif';
    ctx.fillText('修行日期', centerX + 80, rankY + 55);
    
    ctx.restore();
  }

  drawShareQRCode(ctx, width, height) {
    ctx.save();
    
    const qrSize = 180;
    const qrX = (width - qrSize) / 2;
    const qrY = height - 320;
    
    ctx.shadowColor = '#00ffff';
    ctx.shadowBlur = 15;
    ctx.strokeStyle = '#00ffff';
    ctx.lineWidth = 2;
    
    const padding = 10;
    ctx.strokeRect(qrX - padding, qrY - padding, qrSize + padding * 2, qrSize + padding * 2);
    
    ctx.shadowBlur = 0;
    
    const qrData = this.generateSimpleQRCodeData();
    const cellSize = qrSize / qrData.size;
    
    for (let row = 0; row < qrData.size; row++) {
      for (let col = 0; col < qrData.size; col++) {
        if (qrData.data[row][col]) {
          ctx.fillStyle = '#fff';
          ctx.shadowColor = '#00ffff';
          ctx.shadowBlur = 3;
          ctx.fillRect(qrX + col * cellSize, qrY + row * cellSize, cellSize, cellSize);
        }
      }
    }
    
    ctx.shadowBlur = 0;
    const logoSize = 30;
    const logoX = qrX + (qrSize - logoSize) / 2;
    const logoY = qrY + (qrSize - logoSize) / 2;
    
    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(logoX - 2, logoY - 2, logoSize + 4, logoSize + 4);
    
    ctx.fillStyle = '#ff00ff';
    ctx.shadowColor = '#ff00ff';
    ctx.shadowBlur = 5;
    ctx.font = 'bold 18px "Microsoft YaHei", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('禅', logoX + logoSize / 2, logoY + logoSize / 2 + 7);
    
    ctx.shadowBlur = 10;
    ctx.shadowColor = '#ff00ff';
    ctx.fillStyle = '#ff00ff';
    ctx.font = '14px "Microsoft YaHei", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('扫码体验赛博木鱼', width / 2, qrY + qrSize + 40);
    
    ctx.shadowColor = '#00ffff';
    ctx.shadowBlur = 5;
    ctx.fillStyle = '#00ffff';
    ctx.font = '12px "Courier New", monospace';
    ctx.fillText('CYBER MUYU', width / 2, qrY + qrSize + 60);
    
    ctx.restore();
  }

  generateSimpleQRCodeData() {
    const size = 21;
    const data = [];
    
    for (let i = 0; i < size; i++) {
      data[i] = [];
      for (let j = 0; j < size; j++) {
        data[i][j] = false;
      }
    }
    
    const drawFinderPattern = (row, col) => {
      for (let r = 0; r < 7; r++) {
        for (let c = 0; c < 7; c++) {
          const isOuter = r === 0 || r === 6 || c === 0 || c === 6;
          const isInner = r >= 2 && r <= 4 && c >= 2 && c <= 4;
          if (isOuter || isInner) {
            data[row + r][col + c] = true;
          }
        }
      }
    };
    
    drawFinderPattern(0, 0);
    drawFinderPattern(0, size - 7);
    drawFinderPattern(size - 7, 0);
    
    const seed = this.userId ? this.userId.length * 13 + this.userMerits : 12345;
    
    const pseudoRandom = (n) => {
      let x = Math.sin(n + seed) * 10000;
      return x - Math.floor(x);
    };
    
    for (let row = 0; row < size; row++) {
      for (let col = 0; col < size; col++) {
        if (row < 8 && col < 8) continue;
        if (row < 8 && col > size - 9) continue;
        if (row > size - 9 && col < 8) continue;
        
        if (row === 6 || col === 6) continue;
        
        if (pseudoRandom(row * size + col) > 0.5) {
          data[row][col] = true;
        }
      }
    }
    
    for (let i = 8; i < size - 8; i++) {
      data[6][i] = i % 2 === 0;
      data[i][6] = i % 2 === 0;
    }
    
    return { size, data };
  }

  drawShareFooter(ctx, width, height) {
    ctx.save();
    
    const centerX = width / 2;
    const footerY = height - 60;
    
    ctx.strokeStyle = 'rgba(255, 0, 255, 0.3)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(50, footerY - 20);
    ctx.lineTo(width - 50, footerY - 20);
    ctx.stroke();
    
    ctx.shadowColor = '#ff00ff';
    ctx.shadowBlur = 10;
    ctx.fillStyle = '#ff00ff';
    ctx.font = '14px "Microsoft YaHei", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('电子修行 · 功德无量', centerX, footerY);
    
    ctx.shadowColor = '#00ffff';
    ctx.shadowBlur = 5;
    ctx.fillStyle = '#00ffff';
    ctx.font = '11px "Courier New", monospace';
    ctx.fillText('© 2024 CYBER MUYU', centerX, footerY + 25);
    
    ctx.restore();
  }

  async copyShareImage() {
    if (!this.shareCanvas) return;
    
    try {
      const canvas = this.shareCanvas;
      canvas.toBlob(async (blob) => {
        try {
          await navigator.clipboard.write([
            new ClipboardItem({ 'image/png': blob })
          ]);
          this.showCopyTip();
        } catch (err) {
          try {
            const dataUrl = canvas.toDataURL('image/png');
            const img = new Image();
            img.src = dataUrl;
            this.showCopyTip();
          } catch (e) {
            alert('复制失败，请长按图片保存');
          }
        }
      }, 'image/png');
    } catch (e) {
      alert('复制失败，请长按图片保存');
    }
  }

  showCopyTip() {
    if (this.shareCopyTip) {
      this.shareCopyTip.style.display = 'block';
      setTimeout(() => {
        this.shareCopyTip.style.display = 'none';
      }, 2000);
    }
  }

  downloadShareImage() {
    if (!this.shareCanvas) return;
    
    try {
      const dataUrl = this.shareCanvas.toDataURL('image/png');
      const link = document.createElement('a');
      link.download = `赛博木鱼功德_${Date.now()}.png`;
      link.href = dataUrl;
      link.click();
    } catch (e) {
      alert('保存失败，请长按图片保存');
    }
  }

  async loadUserRank(type) {
    if (!this.userId) return;
    const rankingType = type || this.currentRankingType || 'today';
    
    try {
      const response = await fetch('/api/ranking?type=' + encodeURIComponent(rankingType));
      const data = await response.json();
      
      if (data.ranking && data.ranking.length > 0) {
        const userRankItem = data.ranking.find(item => item.userId === this.userId);
        if (userRankItem) {
          this.userRank = userRankItem.rank;
        } else {
          this.userRank = null;
        }
      }
      this.updateMiniStats();
    } catch (e) {
      console.error('加载用户排名失败:', e);
    }
  }

  async loadUserProfile() {
    if (!this.userId) return;
    try {
      const response = await fetch(`/api/user/profile?userId=${encodeURIComponent(this.userId)}&t=${Date.now()}`);
      const result = await response.json();
      if (result && result.success && result.profile && result.profile.userId) {
        const profile = result.profile;
        this.userProfile = profile;
        this.currentAvatar = (typeof profile.avatar === 'number') ? profile.avatar : 0;
        if (profile.username && profile.username !== '匿名修士') {
          this.username = profile.username;
          localStorage.setItem('cyberMuyuUsername', profile.username);
        }
        if (profile.totalMerits !== undefined) {
          this.userMerits = Math.max(this.userMerits, profile.totalMerits);
          localStorage.setItem('cyberMuyuMerits', this.userMerits.toString());
          this.updateUserMerits();
        }
        if (profile.currentRank) {
          this.userRank = profile.currentRank;
        }
        this.renderProfileData(profile);
        if (this.profileModal && this.profileModal.classList.contains('active')) {
          if (this.profileTodayMerits) this.profileTodayMerits.textContent = (profile.todayMerits !== undefined ? profile.todayMerits : 0).toLocaleString();
          if (this.profileTotalMerits) this.profileTotalMerits.textContent = (profile.totalMerits !== undefined ? profile.totalMerits : 0).toLocaleString();
          if (this.profileMaxCombo) this.profileMaxCombo.textContent = (profile.maxCombo || 0).toLocaleString();
          if (this.profileCurrentRank) this.profileCurrentRank.textContent = profile.currentRank ? `#${profile.currentRank}` : '—';
          if (this.profileDays) this.profileDays.textContent = ((profile.checkinDays || 0)).toLocaleString();
          if (this.profileStreak) this.profileStreak.textContent = ((profile.streak || 0)).toLocaleString();
        }
      }
    } catch (e) {
      console.error('加载用户个人信息失败:', e);
    }
  }

  renderProfileData(profile) {
    this.updateAvatarDisplays();
    this.updateUsernameDisplay();
    this.updateTitleDisplay();

    if (this.profileEquippedTitle) {
      if (this.userEquipment && this.userEquipment.title) {
        this.profileEquippedTitle.textContent = `「${this.userEquipment.title}」`;
        this.profileEquippedTitle.style.display = 'inline-block';
      } else {
        this.profileEquippedTitle.style.display = 'none';
      }
    }

    const checkinDays = profile.checkinDays || Object.keys(this.checkinMap || {}).length || 0;
    const streak = profile.streak || this.checkinStreak || 0;

    if (this.profileCheckinDays) {
      this.profileCheckinDays.textContent = checkinDays;
    } else if (this.profileDaysBadge) {
      this.profileDaysBadge.textContent = `已修行 ${checkinDays} 天`;
    }

    if (this.profileCurrentRank) {
      this.profileCurrentRank.textContent = profile.currentRank ? `#${profile.currentRank}` : '—';
    }
    if (this.profileTodayMerits) {
      this.profileTodayMerits.textContent = (profile.todayMerits !== undefined ? profile.todayMerits : this.todayMerits).toLocaleString();
    }
    if (this.profileTotalMerits) {
      this.profileTotalMerits.textContent = (profile.totalMerits !== undefined ? profile.totalMerits : this.userMerits).toLocaleString();
    }
    if (this.profileMaxCombo) {
      this.profileMaxCombo.textContent = (profile.maxCombo || 0).toLocaleString();
    }
    if (this.profileDays) {
      this.profileDays.textContent = checkinDays.toLocaleString();
    }
    if (this.profileStreak) {
      this.profileStreak.textContent = streak.toLocaleString();
    }

    this.highlightAvatarOption(this.currentAvatar);
    this.updateMiniStats();
  }

  updateAvatarDisplays() {
    const emoji = this.AVATAR_EMOJIS[this.currentAvatar] || this.AVATAR_EMOJIS[0];
    if (this.userAvatar) this.userAvatar.textContent = emoji;
    if (this.profileLargeAvatar) this.profileLargeAvatar.textContent = emoji;
  }

  highlightAvatarOption(activeIndex) {
    if (!this.avatarOptions || this.avatarOptions.length === 0) return;
    this.avatarOptions.forEach((opt, idx) => {
      if (idx === activeIndex) {
        opt.classList.add('active');
      } else {
        opt.classList.remove('active');
      }
    });
  }

  async selectAvatar(index) {
    if (index < 0 || index >= this.AVATAR_EMOJIS.length) return;
    this.currentAvatar = index;
    this.updateAvatarDisplays();
    this.highlightAvatarOption(index);

    if (!this.userId) return;
    try {
      await fetch('/api/user/avatar', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: this.userId,
          avatar: index
        })
      });
    } catch (e) {
      console.error('保存头像失败:', e);
    }
  }

  updateMiniStats() {
    if (this.miniRankValue) {
      this.miniRankValue.textContent = this.userRank ? `#${this.userRank}` : '—';
    }
    if (this.miniTodayValue) {
      this.miniTodayValue.textContent = (this.todayMerits || 0).toLocaleString();
    }
    if (this.miniComboValue) {
      const maxCombo = (this.userProfile && this.userProfile.maxCombo) || 0;
      this.miniComboValue.textContent = maxCombo.toLocaleString();
    }
    this.updateTitleDisplay();
  }

  updateTitleDisplay() {
    if (this.userTitleDisplay) {
      if (this.userEquipment && this.userEquipment.title) {
        this.userTitleDisplay.textContent = `「${this.userEquipment.title}」`;
      } else {
        this.userTitleDisplay.textContent = '点击查看详情';
      }
    }
  }

  toggleUserCard(forceState) {
    if (!this.userProfileCard) return;
    const isExpanded = typeof forceState === 'boolean'
      ? forceState
      : !this.userProfileCard.classList.contains('expanded');

    if (isExpanded) {
      this.userProfileCard.classList.add('expanded');
      if (this.userCardArrow) this.userCardArrow.style.transform = 'rotate(180deg)';
      setTimeout(() => this.openProfileModal(), 200);
    } else {
      this.userProfileCard.classList.remove('expanded');
      if (this.userCardArrow) this.userCardArrow.style.transform = 'rotate(0deg)';
      this.closeProfileModal();
    }
  }

  async openProfileModal() {
    if (!this.profileModal) return;
    this.updateUsernameDisplay();
    this.updateTitleDisplay();
    this.updateAvatarDisplays();
    this.highlightAvatarOption(this.currentAvatar);
    if (this.profileEditRow) {
      this.profileEditRow.style.display = 'none';
    }
    this.profileModal.classList.add('active');
    await this.loadUserProfile();
  }

  closeProfileModal() {
    if (!this.profileModal) return;
    this.profileModal.classList.remove('active');
  }

  toggleProfileNameEdit(forceState) {
    if (!this.profileEditRow || !this.profileEditBtn) return;
    const willShow = typeof forceState === 'boolean'
      ? !forceState
      : this.profileEditRow.style.display === 'none' || this.profileEditRow.style.display === '';

    if (willShow) {
      this.profileEditRow.style.display = 'flex';
      this.profileNameInput.value = this.username || '';
      setTimeout(() => this.profileNameInput && this.profileNameInput.focus(), 50);
    } else {
      this.profileEditRow.style.display = 'none';
    }
  }
}

document.addEventListener('DOMContentLoaded', () => {
  new CyberMuyu();
});
