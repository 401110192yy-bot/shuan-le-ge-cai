(function (global) {
  const ns = (global.HotpotGame = global.HotpotGame || {});
  const STORAGE_KEY = "shuan_le_ge_cai_save_v1";

  class HotpotGameApp {
    constructor() {
      this.shellEl = document.getElementById("game-shell");
      this.tableTopEl = document.getElementById("table-top");
      this.arenaEl = document.getElementById("arena-wrapper");
      this.gameCanvas = document.getElementById("game-canvas");
      this.gameCtx = this.gameCanvas.getContext("2d");
      this.fxCanvas = document.getElementById("fx-canvas");
      this.fxCtx = this.fxCanvas.getContext("2d");

      this.potsRowEl = document.getElementById("pots-row");
      this.standbyRowEl = document.getElementById("standby-row");
      this.levelLabelEl = document.getElementById("level-label");
      this.progressFillEl = document.getElementById("progress-fill");
      this.progressTextEl = document.getElementById("progress-text");
      this.mascotToastEl = document.getElementById("mascot-toast");
      this.toastTextEl = document.getElementById("toast-text");
      this.toastShibaEl = document.getElementById("toast-shiba");
      this.startBannerEl = document.getElementById("start-banner");

      this.winModalEl = document.getElementById("win-modal");
      this.winRewardSvgEl = document.getElementById("win-reward-svg");
      this.winRewardNameEl = document.getElementById("win-reward-name");
      this.winStatsEl = document.getElementById("win-stats");
      this.loseModalEl = document.getElementById("lose-modal");
      this.loseShibaEl = document.getElementById("lose-shiba");
      this.loseStatsEl = document.getElementById("lose-stats");
      this.loseReviveBtnEl = document.getElementById("btn-lose-revive");
      this.settingsModalEl = document.getElementById("settings-modal");
      this.levelPickerEl = document.getElementById("level-picker");
      this.muteBtnEl = document.getElementById("btn-toggle-mute");
      this.vibeBtnEl = document.getElementById("btn-toggle-vibe");
      this.adModeBtnEl = document.getElementById("btn-toggle-admode");
      this.comboBannerEl = document.getElementById("combo-banner");
      this.comboNumEl = document.getElementById("combo-num");
      this.comboSloganEl = document.getElementById("combo-slogan");

      this.audio = new ns.AudioFX();
      this.imgMap = ns.preloadIngredientImages();
      this.physics = new ns.PlatePhysics(390, 420);
      this.physics.onPlateRemoved = () => {
        this.audio.playPlateClear();
        this.audio.vibratePlate();
        this.physics.triggerCameraShake(6.2, this.audio.getShakeScale());
      };

      this.saveData = this.loadSave();
      this.audio.muted = !!this.saveData.muted;
      this.audio.setVibrationLevel(this.saveData.vibrationLevel || (this.saveData.vibration === false ? "off" : "strong"));

      this.adPaused = false;
      this.ads = new ns.AdManager({
        adUnitId: "",
        simulatedMode: this.saveData.adMode || "countdown",
        demoSeconds: 5,
        onPause: () => {
          this.adPaused = true;
          if (this.audio.ctx && this.audio.ctx.state === "running") {
            this.audio.ctx.suspend().catch(() => {});
          }
        },
        onResume: () => {
          this.adPaused = false;
          this.lastTs = 0;
          if (!this.audio.muted && this.audio.ctx && this.audio.ctx.state === "suspended") {
            this.audio.ctx.resume().catch(() => {});
          }
        },
      });

      this.currentLevel = this.saveData.currentLevel || 1;
      this.status = "playing"; // playing | won | lost
      this.pots = [];
      this.standby = [];
      this.orderQueue = [];
      this.totalIngredients = 0;
      this.deliveredCount = 0;
      this.unlockRewardId = "drumstick";
      this.powerups = { synthesize: 1, remove: 1, shuffle: 1 };
      this.reviveUsed = false;
      this.flyingItems = [];
      this.fxParticles = [];
      this.tapRipples = [];
      this.hoveredItemUid = null;
      this.nextSynthPlateId = 90000;
      this.toastTimer = null;
      this.bannerTimer = null;
      this.comboCount = 0;
      this.comboTimer = null;
      this.lastWarnedLow = false;
      this.pendingWinTimer = null;
      this.pendingLoseTimer = null;

      this.lastTs = 0;
      this.timeSec = 0;

      this.initStaticArt();
      this.bindEvents();
      this.handleResize();
      this.startLevel(this.currentLevel);
      this.exposeDebugHook();

      requestAnimationFrame((ts) => this.loop(ts));
    }

    loadSave() {
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed && typeof parsed === "object") {
            const vibLevel =
              parsed.vibrationLevel === "off" || parsed.vibrationLevel === "medium" || parsed.vibrationLevel === "strong"
                ? parsed.vibrationLevel
                : parsed.vibration === false
                  ? "off"
                  : "strong";
            return {
              currentLevel: Math.max(1, Number(parsed.currentLevel) || 1),
              maxUnlocked: Math.max(1, Number(parsed.maxUnlocked) || 1),
              muted: !!parsed.muted,
              vibration: vibLevel !== "off",
              vibrationLevel: vibLevel,
              adMode: parsed.adMode === "instant" ? "instant" : "countdown",
            };
          }
        }
      } catch (_) {}
      return {
        currentLevel: 1,
        maxUnlocked: 1,
        muted: false,
        vibration: true,
        vibrationLevel: "strong",
        adMode: "countdown",
      };
    }

    persistSave() {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(this.saveData));
      } catch (_) {}
    }

    initStaticArt() {
      const shibaHtml = ns.getUiImgHtml("shiba", "柴犬大厨");
      this.toastShibaEl.innerHTML = shibaHtml;
      this.loseShibaEl.innerHTML = shibaHtml;
      document.getElementById("icon-synthesize").innerHTML = ns.getUiImgHtml("propSynthesize", "合成");
      document.getElementById("icon-remove").innerHTML = ns.getUiImgHtml("propRemove", "移除");
      document.getElementById("icon-shuffle").innerHTML = ns.getUiImgHtml("propShuffle", "打乱");
      this.updateMuteUI();
    }

    bindEvents() {
      window.addEventListener("resize", () => this.handleResize());

      this.gameCanvas.addEventListener("pointermove", (e) => {
        if (this.status !== "playing") {
          this.hoveredItemUid = null;
          return;
        }
        const pt = this.getCanvasPoint(e);
        const hit = this.physics.hitTest(pt.x, pt.y, this.getPreferredTypesSet());
        this.hoveredItemUid = hit ? hit.item.uid : null;
      });

      this.gameCanvas.addEventListener("pointerleave", () => {
        this.hoveredItemUid = null;
      });

      this.gameCanvas.addEventListener("pointerdown", (e) => {
        if (this.status !== "playing") return;
        this.audio.ensureContext();
        const pt = this.getCanvasPoint(e);
        const hit = this.physics.hitTest(pt.x, pt.y, this.getPreferredTypesSet());
        if (hit) this.onIngredientClick(hit);
      });

      document.getElementById("btn-synthesize").addEventListener("click", () => {
        this.audio.ensureContext();
        this.useSynthesize();
      });
      document.getElementById("btn-remove").addEventListener("click", () => {
        this.audio.ensureContext();
        this.useRemove();
      });
      document.getElementById("btn-shuffle").addEventListener("click", () => {
        this.audio.ensureContext();
        this.useShuffle();
      });

      document.getElementById("btn-restart").addEventListener("click", () => {
        this.audio.ensureContext();
        this.audio.vibrateButton();
        this.audio.playUiClick();
        this.startLevel(this.currentLevel);
      });
      document.getElementById("btn-win-replay").addEventListener("click", () => {
        this.audio.vibrateButton();
        this.audio.playUiClick();
        this.startLevel(this.currentLevel);
      });
      document.getElementById("btn-next-level").addEventListener("click", () => {
        this.audio.vibrateButton();
        this.audio.playUiClick();
        this.startLevel(this.currentLevel + 1);
      });
      document.getElementById("btn-lose-retry").addEventListener("click", () => {
        this.audio.vibrateButton();
        this.audio.playUiClick();
        this.startLevel(this.currentLevel);
      });
      if (this.loseReviveBtnEl) {
        this.loseReviveBtnEl.addEventListener("click", () => {
          this.audio.ensureContext();
          this.audio.vibrateButton();
          this.audio.playUiClick();
          this.reviveFromLose();
        });
      }

      document.getElementById("btn-settings").addEventListener("click", () => {
        this.audio.ensureContext();
        this.audio.vibrateButton();
        this.audio.playUiClick();
        this.openSettings();
      });
      document.getElementById("btn-close-settings").addEventListener("click", () => {
        this.audio.vibrateButton();
        this.audio.playUiClick();
        this.settingsModalEl.classList.add("hidden");
      });
      this.muteBtnEl.addEventListener("click", () => {
        this.audio.muted = !this.audio.muted;
        this.saveData.muted = this.audio.muted;
        this.persistSave();
        this.updateMuteUI();
        this.audio.vibrateButton();
        if (!this.audio.muted) this.audio.playUiClick();
      });
      if (this.vibeBtnEl) {
        this.vibeBtnEl.addEventListener("click", () => {
          this.audio.ensureContext();
          const order = ["strong", "medium", "off"];
          const nextIdx = (order.indexOf(this.audio.vibrationLevel) + 1) % order.length;
          const nextLevel = order[nextIdx];
          this.audio.setVibrationLevel(nextLevel);
          this.saveData.vibrationLevel = nextLevel;
          this.saveData.vibration = nextLevel !== "off";
          this.persistSave();
          this.updateMuteUI();
          if (nextLevel !== "off") {
            this.audio.vibrateTap(true);
            this.audio.playTap(true);
          } else {
            this.audio.playUiClick();
          }
        });
      }
      if (this.adModeBtnEl) {
        this.adModeBtnEl.addEventListener("click", () => {
          this.audio.vibrateButton();
          this.audio.playUiClick();
          const next = this.ads.simulatedMode === "countdown" ? "instant" : "countdown";
          this.ads.simulatedMode = next;
          this.saveData.adMode = next;
          this.persistSave();
          this.updateMuteUI();
        });
      }
      document.getElementById("btn-reset-progress").addEventListener("click", () => {
        this.audio.vibrateButton();
        this.audio.playUiClick();
        this.saveData = {
          currentLevel: 1,
          maxUnlocked: 1,
          muted: this.audio.muted,
          vibration: this.audio.vibrationEnabled,
          vibrationLevel: this.audio.vibrationLevel,
          adMode: this.ads.simulatedMode,
        };
        this.persistSave();
        this.settingsModalEl.classList.add("hidden");
        this.startLevel(1);
      });
      const jumpInputEl = document.getElementById("input-jump-level");
      const doJump = () => {
        this.audio.vibrateButton();
        this.audio.playUiClick();
        const parsed = Math.max(1, Math.min(999, Math.floor(Number(jumpInputEl.value) || 1)));
        this.startLevel(parsed);
      };
      document.getElementById("btn-jump-level").addEventListener("click", doJump);
      jumpInputEl.addEventListener("keydown", (e) => {
        if (e.key === "Enter") doJump();
      });
    }

    handleResize() {
      const dpr = Math.min(2, window.devicePixelRatio || 1);

      const arenaRect = this.arenaEl.getBoundingClientRect();
      if (arenaRect.width > 0 && arenaRect.height > 0) {
        this.gameCanvas.width = Math.round(arenaRect.width * dpr);
        this.gameCanvas.height = Math.round(arenaRect.height * dpr);
        this.gameCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
        this.physics.resize(arenaRect.width, arenaRect.height);
      }

      const shellRect = this.shellEl.getBoundingClientRect();
      if (shellRect.width > 0 && shellRect.height > 0) {
        this.fxCanvas.width = Math.round(shellRect.width * dpr);
        this.fxCanvas.height = Math.round(shellRect.height * dpr);
        this.fxCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
    }

    getCanvasPoint(e) {
      const rect = this.gameCanvas.getBoundingClientRect();
      return {
        x: e.clientX - rect.left,
        y: e.clientY - rect.top,
      };
    }

    toShellCoords(clientX, clientY) {
      const shellRect = this.shellEl.getBoundingClientRect();
      return {
        x: clientX - shellRect.left,
        y: clientY - shellRect.top,
      };
    }

    getElementCenterInShell(el) {
      const r = el.getBoundingClientRect();
      return this.toShellCoords(r.left + r.width / 2, r.top + r.height / 2);
    }

    clearTimers() {
      if (this.toastTimer) {
        clearTimeout(this.toastTimer);
        this.toastTimer = null;
      }
      if (this.bannerTimer) {
        clearTimeout(this.bannerTimer);
        this.bannerTimer = null;
      }
      if (this.comboTimer) {
        clearTimeout(this.comboTimer);
        this.comboTimer = null;
      }
      if (this.pendingWinTimer) {
        clearTimeout(this.pendingWinTimer);
        this.pendingWinTimer = null;
      }
      if (this.pendingLoseTimer) {
        clearTimeout(this.pendingLoseTimer);
        this.pendingLoseTimer = null;
      }
      this.pots.forEach((p) => {
        if (p.completeTimer) {
          clearTimeout(p.completeTimer);
          p.completeTimer = null;
        }
      });
    }

    startLevel(levelNum) {
      this.clearTimers();
      this.currentLevel = Math.max(1, levelNum);
      this.saveData.currentLevel = this.currentLevel;
      this.saveData.maxUnlocked = Math.max(this.saveData.maxUnlocked || 1, this.currentLevel);
      this.persistSave();

      const data = ns.generateLevel(this.currentLevel);
      this.difficulty = data.difficulty;
      this.status = "playing";
      this.orderQueue = data.orders.slice();
      this.totalIngredients = data.totalIngredients;
      this.deliveredCount = 0;
      this.unlockRewardId = data.unlockRewardId;
      this.powerups = { synthesize: 1, remove: 1, shuffle: 1 };
      this.reviveUsed = false;
      this.flyingItems = [];
      this.fxParticles = [];
      this.tapRipples = [];
      this.hoveredItemUid = null;
      this.comboCount = 0;
      if (this.comboBannerEl) this.comboBannerEl.classList.add("hidden");
      this.lastWarnedLow = false;

      // 4 个炉灶：前 2 个默认开启，后 2 个点击即可解锁
      this.pots = [0, 1, 2, 3].map((idx) => ({
        index: idx,
        unlocked: idx < 2,
        order: null,
        completing: false,
        completeTimer: null,
        cookedIcons: [],
        bump: false,
      }));
      this.pots[0].order = this.orderQueue.shift() || null;
      this.pots[1].order = this.orderQueue.shift() || null;

      // 7 个待命格：前 5 个默认开启，后 2 个点击即可解锁
      this.standby = [0, 1, 2, 3, 4, 5, 6].map((idx) => ({
        index: idx,
        unlocked: idx < 5,
        item: null, // { uid, typeId }
        reserved: false, // 有食材正在飞向此格
        draining: false, // 该格食材正在飞往锅里
      }));

      this.winModalEl.classList.add("hidden");
      this.loseModalEl.classList.add("hidden");
      this.settingsModalEl.classList.add("hidden");

      this.levelLabelEl.textContent = `第${this.currentLevel}关`;
      const diffPillEl = document.getElementById("difficulty-pill");
      if (diffPillEl && this.difficulty) {
        diffPillEl.textContent = this.difficulty.tag;
        diffPillEl.className = `diff-pill diff-${this.difficulty.colorKey}`;
      }
      this.updateProgressUI();
      this.updatePowerupUI();
      this.renderPots();
      this.renderStandby();
      this.handleResize();
      this.physics.reset(data.plates, data.isTutorial);

      if (data.isTutorial) {
        this.startBannerEl.classList.add("hidden");
        this.startBannerEl.classList.remove("tier-up");
        this.showMascotToast("准备开吃啦！点击锅底对应的食材！", 5200);
      } else if (this.difficulty && this.difficulty.isTierUpLevel) {
        this.showStartBanner(`难度升级 · ${this.difficulty.name}！`, 2400, true);
        this.showMascotToast(
          `第${this.currentLevel}关进入【${this.difficulty.name}】！食材${this.difficulty.poolSize}种，挑战升级！`,
          3200
        );
      } else {
        this.mascotToastEl.classList.add("hidden");
        this.showStartBanner("准备开吃了！", 1700, false);
      }
    }

    showMascotToast(text, durationMs = 2600) {
      if (this.toastTimer) clearTimeout(this.toastTimer);
      this.toastTextEl.textContent = text;
      this.mascotToastEl.classList.remove("hidden");
      if (durationMs > 0) {
        this.toastTimer = setTimeout(() => {
          this.mascotToastEl.classList.add("hidden");
          this.toastTimer = null;
        }, durationMs);
      }
    }

    showStartBanner(text = "准备开吃了！", durationMs = 1600, isTierUp = false) {
      if (this.bannerTimer) clearTimeout(this.bannerTimer);
      const span = this.startBannerEl.querySelector("span:last-child");
      if (span) span.textContent = text;
      this.startBannerEl.classList.toggle("tier-up", !!isTierUp);
      this.startBannerEl.classList.remove("hidden");
      this.bannerTimer = setTimeout(() => {
        this.startBannerEl.classList.add("hidden");
        this.bannerTimer = null;
      }, durationMs);
    }

    getPreferredTypesSet() {
      const set = new Set();
      this.pots.forEach((p) => {
        if (p.unlocked && p.order && !p.completing) {
          if (p.order.filled + p.order.inFlight < p.order.total) {
            set.add(p.order.typeId);
          }
        }
      });
      return set;
    }

    findMatchingPot(typeId) {
      for (let i = 0; i < this.pots.length; i++) {
        const p = this.pots[i];
        if (!p.unlocked || !p.order || p.completing) continue;
        if (p.order.typeId === typeId && p.order.filled + p.order.inFlight < p.order.total) {
          return p;
        }
      }
      return null;
    }

    findFreeStandbySlot() {
      for (let i = 0; i < this.standby.length; i++) {
        const s = this.standby[i];
        if (s.unlocked && !s.item && !s.reserved && !s.draining) {
          return s;
        }
      }
      return null;
    }

    getFreeStandbyCount() {
      let c = 0;
      for (let i = 0; i < this.standby.length; i++) {
        const s = this.standby[i];
        if (s.unlocked && !s.item && !s.reserved) c++;
      }
      return c;
    }

    triggerTableKick(kind = "light") {
      if (!this.tableTopEl || this.audio.getShakeScale() === 0) return;
      const cls = kind === "heavy" ? "table-kick-heavy" : "table-kick-light";
      this.tableTopEl.classList.remove("table-kick-light", "table-kick-heavy");
      void this.tableTopEl.offsetWidth;
      this.tableTopEl.classList.add(cls);
    }

    triggerStandbyWarnShake() {
      if (!this.standbyRowEl || this.audio.getShakeScale() === 0) return;
      this.standbyRowEl.classList.remove("standby-shake-warn");
      void this.standbyRowEl.offsetWidth;
      this.standbyRowEl.classList.add("standby-shake-warn");
    }

    onIngredientClick(hit) {
      // 第一关提示气泡在第一次点击后自动收起
      if (this.currentLevel === 1 && this.deliveredCount === 0 && !this.mascotToastEl.classList.contains("hidden")) {
        this.mascotToastEl.classList.add("hidden");
      }

      const targetPot = this.findMatchingPot(hit.item.typeId);
      const arenaRect = this.arenaEl.getBoundingClientRect();
      const startPos = this.toShellCoords(arenaRect.left + hit.x, arenaRect.top + hit.y);
      const shakeScale = this.audio.getShakeScale();

      if (targetPot) {
        this.physics.triggerClickFeedback(hit.plate, true);
        this.physics.triggerCameraShake(2.6, shakeScale);
        this.audio.vibrateTap(true);
        this.audio.playTap(true);
        this.spawnTapRipple(startPos.x, startPos.y, "#ffe169", 34);
        this.spawnFxBurst(startPos.x, startPos.y, "#ffe478", 6);
        this.physics.removeItemByUid(hit.plate, hit.item.uid);
        this.hoveredItemUid = null;
        this.sendItemToPot(hit.item, targetPot, startPos);
        return;
      }

      const freeSlot = this.findFreeStandbySlot();
      if (!freeSlot) {
        // 已无空位，触发一次防误判检测与震动警示
        this.audio.vibrateWarn();
        this.audio.playWarning();
        this.triggerStandbyWarnShake();
        this.drainStandbyToPots();
        this.checkLowOrLose();
        return;
      }

      this.physics.triggerClickFeedback(hit.plate, false);
      this.physics.triggerCameraShake(1.8, shakeScale);
      this.audio.vibrateTap(false);
      this.audio.playTap(false);
      this.spawnTapRipple(startPos.x, startPos.y, "#fff5dc", 28);
      this.spawnFxBurst(startPos.x, startPos.y, "#fff4d8", 4);
      this.physics.removeItemByUid(hit.plate, hit.item.uid);
      this.hoveredItemUid = null;
      this.sendItemToStandby(hit.item, freeSlot, startPos);
    }

    sendItemToPot(item, pot, startPos, opts = {}) {
      const order = pot.order;
      order.inFlight++;
      const potEl = this.potsRowEl.querySelector(`.pot-slot[data-index="${pot.index}"] .pot-body`);
      const targetPos = potEl
        ? this.getElementCenterInShell(potEl)
        : { x: this.shellEl.clientWidth * 0.5, y: 150 };

      this.flyingItems.push({
        typeId: item.typeId,
        startX: startPos.x,
        startY: startPos.y,
        endX: targetPos.x,
        endY: targetPos.y,
        arcHeight: opts.arcHeight || 58,
        elapsed: 0,
        duration: opts.duration || 0.34,
        startSize: opts.startSize || 46,
        endSize: 29,
        trail: [],
        onArrive: () => {
          this.handleArriveAtPot(pot, order, item);
        },
      });
    }

    handleArriveAtPot(pot, order, item) {
      if (this.status !== "playing") return;
      order.inFlight = Math.max(0, order.inFlight - 1);
      order.filled = Math.min(order.total, order.filled + 1);
      this.deliveredCount++;

      this.audio.playSplash();
      this.audio.vibrateSplash();
      this.triggerTableKick("light");
      const potEl = this.potsRowEl.querySelector(`.pot-slot[data-index="${pot.index}"] .pot-body`);
      if (potEl) {
        const pCenter = this.getElementCenterInShell(potEl);
        const splashColor = pot.index % 2 === 0 ? "#ff9252" : "#fff4d2";
        this.spawnFxBurst(pCenter.x, pCenter.y - 4, splashColor, 10);
        this.spawnTapRipple(pCenter.x, pCenter.y - 2, "#ffe57a", 34);
      }

      pot.cookedIcons.push(item.typeId);
      if (pot.cookedIcons.length > 3) pot.cookedIcons.shift();
      pot.bump = true;
      setTimeout(() => {
        pot.bump = false;
        this.updatePotVisual(pot);
      }, 260);

      this.updateProgressUI();
      this.updatePotVisual(pot);

      if (order.filled >= order.total && !pot.completing) {
        this.completePotOrder(pot);
      }
      this.checkWinCondition();
    }

    completePotOrder(pot) {
      pot.completing = true;
      pot.cookedIcons = [];
      this.comboCount++;
      this.audio.playPotComplete(this.comboCount);
      this.audio.vibrateCombo();
      this.triggerTableKick("heavy");
      this.physics.triggerCameraShake(4.2, this.audio.getShakeScale());
      this.showComboBanner(this.comboCount);
      this.renderPots();

      pot.completeTimer = setTimeout(() => {
        pot.completeTimer = null;
        if (this.status !== "playing") return;
        pot.completing = false;
        pot.order = this.orderQueue.shift() || null;
        this.renderPots();
        // 新订单出现后立即把待命区匹配的食材自动涮进锅里
        this.drainStandbyToPots();
        this.checkWinCondition();
        this.checkLowOrLose();
      }, 520);
    }

    showComboBanner(combo) {
      if (!this.comboBannerEl) return;
      const slogans = [
        "不错！",
        "安逸！",
        "好香啊！",
        "爽爽爽！",
        "有滋有味！",
        "绝绝子！",
        "香飘十里！",
        "火力全开！",
        "辣翻全场！",
      ];
      const text = slogans[Math.min(slogans.length - 1, Math.max(0, combo - 1))];
      this.comboNumEl.textContent = `×${combo}`;
      this.comboSloganEl.textContent = text;
      // 强制重播弹入动画
      this.comboBannerEl.classList.remove("hidden", "combo-pop");
      void this.comboBannerEl.offsetWidth;
      this.comboBannerEl.classList.add("combo-pop");

      if (this.comboTimer) clearTimeout(this.comboTimer);
      this.comboTimer = setTimeout(() => {
        this.comboBannerEl.classList.add("hidden");
        this.comboBannerEl.classList.remove("combo-pop");
        this.comboCount = 0;
        this.comboTimer = null;
      }, 6500);
    }

    sendItemToStandby(item, slot, startPos) {
      slot.reserved = true;
      slot.item = null;
      this.renderStandby();

      const slotEl = this.standbyRowEl.querySelector(`.standby-slot[data-index="${slot.index}"]`);
      const targetPos = slotEl
        ? this.getElementCenterInShell(slotEl)
        : { x: this.shellEl.clientWidth * 0.5, y: 260 };

      this.flyingItems.push({
        typeId: item.typeId,
        startX: startPos.x,
        startY: startPos.y,
        endX: targetPos.x,
        endY: targetPos.y,
        arcHeight: 42,
        elapsed: 0,
        duration: 0.28,
        startSize: 44,
        endSize: 38,
        trail: [],
        onArrive: () => {
          if (this.status !== "playing") return;
          slot.reserved = false;
          slot.item = { uid: item.uid, typeId: item.typeId };
          this.audio.playStandby();
          this.renderStandby();

          // 落地后再尝试一次自动匹配（防止刚才飞行的瞬间正好出新锅单）
          const drained = this.drainStandbyToPots();
          if (!drained) {
            this.checkLowOrLose();
          }
        },
      });
    }

    drainStandbyToPots() {
      let movedAny = false;
      for (let i = 0; i < this.standby.length; i++) {
        const slot = this.standby[i];
        if (!slot.unlocked || !slot.item || slot.draining) continue;
        const pot = this.findMatchingPot(slot.item.typeId);
        if (!pot) continue;

        const slotEl = this.standbyRowEl.querySelector(`.standby-slot[data-index="${slot.index}"]`);
        const startPos = slotEl
          ? this.getElementCenterInShell(slotEl)
          : { x: this.shellEl.clientWidth * 0.5, y: 260 };

        const item = slot.item;
        slot.item = null;
        slot.draining = false;
        movedAny = true;
        this.sendItemToPot(item, pot, startPos, { duration: 0.3, arcHeight: 38, startSize: 36 });
      }
      if (movedAny) {
        this.compactStandby();
        this.renderStandby();
        this.lastWarnedLow = false;
      }
      return movedAny;
    }

    // 待命区自动向左紧缩对齐，避免中间留空（仅在没有飞行中待命预留格时执行，保证目标安全）
    compactStandby() {
      const anyReserved = this.standby.some((s) => s.reserved);
      if (anyReserved) return;
      const items = [];
      for (let i = 0; i < this.standby.length; i++) {
        if (this.standby[i].unlocked && this.standby[i].item) {
          items.push(this.standby[i].item);
          this.standby[i].item = null;
        }
      }
      let idx = 0;
      for (let i = 0; i < this.standby.length && idx < items.length; i++) {
        if (this.standby[i].unlocked) {
          this.standby[i].item = items[idx++];
        }
      }
    }

    checkLowOrLose() {
      if (this.status !== "playing") return;
      const freeCount = this.getFreeStandbyCount();
      const anyPotCompleting = this.pots.some((p) => p.completing);
      const anyFlightToPot = this.flyingItems.some((f) => f.endY < 210);
      const anyReservedToStandby = this.standby.some((s) => s.reserved);

      if (freeCount === 1) {
        if (!this.lastWarnedLow) {
          this.lastWarnedLow = true;
          this.audio.playWarning();
          this.audio.vibrateWarn();
          this.triggerStandbyWarnShake();
          this.showMascotToast("只剩一个空位啦！小心", 2600);
        }
        this.renderStandby();
        return;
      }

      if (freeCount > 1) {
        this.lastWarnedLow = false;
        this.renderStandby();
        return;
      }

      // 仅当真正无空位、且没有锅在结算、且没有飞行中可缓解项时判定失败
      if (freeCount === 0 && !anyPotCompleting && !anyFlightToPot && !anyReservedToStandby) {
        const drained = this.drainStandbyToPots();
        if (drained) return;
        this.status = "lost";
        this.pendingLoseTimer = setTimeout(() => {
          this.audio.playLose();
          const pct = this.totalIngredients
            ? Math.round((this.deliveredCount / this.totalIngredients) * 100)
            : 0;
          this.loseStatsEl.textContent = `当前进度：${pct}%`;
          if (this.loseReviveBtnEl) {
            this.loseReviveBtnEl.classList.toggle("hidden", this.reviveUsed);
          }
          this.loseModalEl.classList.remove("hidden");
        }, 280);
      }
    }

    checkWinCondition() {
      if (this.status !== "playing") return;
      if (this.deliveredCount >= this.totalIngredients && this.flyingItems.length === 0) {
        if (this.pendingWinTimer) return;
        this.pendingWinTimer = setTimeout(() => {
          if (this.status !== "playing") return;
          this.status = "won";
          this.saveData.maxUnlocked = Math.max(this.saveData.maxUnlocked || 1, this.currentLevel + 1);
          this.persistSave();
          this.audio.playWin();
          const reward = ns.INGREDIENT_MAP[this.unlockRewardId] || ns.INGREDIENTS[0];
          this.winRewardSvgEl.innerHTML = ns.getIngredientHtml(reward.id);
          this.winRewardNameEl.textContent = reward.name;
          this.winStatsEl.textContent = `第${this.currentLevel}关通关 · ${this.difficulty.poolSize}种食材 · 共涮掉 ${this.totalIngredients} 份！`;
          this.winModalEl.classList.remove("hidden");
        }, 620);
      }
    }

    async unlockPot(index) {
      if (this.status !== "playing") return;
      const pot = this.pots[index];
      if (!pot || pot.unlocked) return;
      this.audio.ensureContext();
      this.audio.vibrateButton();
      this.audio.playUiClick();

      const res = await this.ads.showRewarded({
        placement: "unlock_pot",
        rewardLabel: `解锁第 ${index + 1} 口火锅炉灶`,
      });
      if (!res || !res.rewarded) {
        this.showMascotToast("完整看完激励视频才能解锁炉灶哦~", 2200);
        return;
      }
      if (this.status !== "playing" || pot.unlocked) return;
      pot.unlocked = true;
      pot.order = this.orderQueue.shift() || null;
      this.audio.playUnlock();
      this.audio.vibratePowerup();
      this.renderPots();
      this.drainStandbyToPots();
      this.checkWinCondition();
      this.checkLowOrLose();
    }

    async unlockStandby(index) {
      if (this.status !== "playing") return;
      const slot = this.standby[index];
      if (!slot || slot.unlocked) return;
      this.audio.ensureContext();
      this.audio.vibrateButton();
      this.audio.playUiClick();

      const res = await this.ads.showRewarded({
        placement: "unlock_standby",
        rewardLabel: `解锁第 ${index + 1} 个待命空位`,
      });
      if (!res || !res.rewarded) {
        this.showMascotToast("完整看完激励视频才能解锁待命格哦~", 2200);
        return;
      }
      if (this.status !== "playing" || slot.unlocked) return;
      slot.unlocked = true;
      this.lastWarnedLow = false;
      this.audio.playUnlock();
      this.audio.vibratePowerup();
      this.renderStandby();
    }

    async reviveFromLose() {
      if (this.status !== "lost" || this.reviveUsed) return;
      const res = await this.ads.showRewarded({
        placement: "revive",
        rewardLabel: "清空待命区并复活继续",
      });
      if (!res || !res.rewarded) {
        this.showMascotToast("完整看完激励视频即可清空待命区复活哦~", 2200);
        return;
      }
      this.reviveUsed = true;
      this.status = "playing";
      this.lastWarnedLow = false;
      this.loseModalEl.classList.add("hidden");

      const collected = [];
      this.standby.forEach((s) => {
        if (s.unlocked && s.item) {
          collected.push(s.item);
          s.item = null;
          s.reserved = false;
        }
      });
      this.renderStandby();

      for (let i = 0; i < collected.length; i += 4) {
        const chunk = collected.slice(i, i + 4);
        this.physics.spawnExtraPlate({
          id: this.nextSynthPlateId++,
          initialCount: chunk.length,
          items: chunk,
        });
      }
      this.audio.playUnlock();
      this.audio.vibratePowerup();
      this.physics.triggerCameraShake(4.2, this.audio.getShakeScale());
      this.showMascotToast("复活成功！待命区食材已放回盘子，继续涮！", 2400);
    }

    /* ---------------- 道具功能（0 次后看激励视频立即使用） ---------------- */
    async useSynthesize() {
      if (this.status !== "playing") return;
      const pot = this.pots.find(
        (p) => p.unlocked && p.order && !p.completing && p.order.filled + p.order.inFlight < p.order.total
      );
      if (!pot) return;

      if (this.powerups.synthesize <= 0) {
        const res = await this.ads.showRewarded({
          placement: "powerup_synthesize",
          rewardLabel: "立即使用【合成】道具完成当前订单",
        });
        if (!res || !res.rewarded) {
          this.showMascotToast("看完激励视频即可免费使用【合成】哦~", 2200);
          return;
        }
        if (this.status !== "playing") return;
      } else {
        this.powerups.synthesize--;
      }

      const activePot = this.pots.find(
        (p) => p.unlocked && p.order && !p.completing && p.order.filled + p.order.inFlight < p.order.total
      );
      if (!activePot) return;

      let needed = activePot.order.total - activePot.order.filled - activePot.order.inFlight;
      if (needed <= 0) return;
      const typeId = activePot.order.typeId;
      const arenaRect = this.arenaEl.getBoundingClientRect();

      this.audio.playPowerup();
      this.audio.vibratePowerup();
      this.physics.triggerCameraShake(3.6, this.audio.getShakeScale());
      this.updatePowerupUI();

      // 1. 优先从待命区抽取
      for (let i = 0; i < this.standby.length && needed > 0; i++) {
        const s = this.standby[i];
        if (s.unlocked && s.item && s.item.typeId === typeId) {
          const slotEl = this.standbyRowEl.querySelector(`.standby-slot[data-index="${s.index}"]`);
          const startPos = slotEl
            ? this.getElementCenterInShell(slotEl)
            : { x: this.shellEl.clientWidth * 0.5, y: 260 };
          const item = s.item;
          s.item = null;
          this.sendItemToPot(item, activePot, startPos, { duration: 0.34, arcHeight: 50 });
          needed--;
        }
      }

      // 2. 从可见盘子中抽取
      for (let i = 0; i < this.physics.activePlates.length && needed > 0; i++) {
        const plate = this.physics.activePlates[i];
        if (plate.removing) continue;
        for (let j = plate.items.length - 1; j >= 0 && needed > 0; j--) {
          const it = plate.items[j];
          if (it.typeId === typeId) {
            const pos = this.physics.getItemWorldPos(plate, it);
            const startPos = this.toShellCoords(arenaRect.left + pos.x, arenaRect.top + pos.y);
            const removed = this.physics.removeItemByUid(plate, it.uid);
            if (removed) {
              this.sendItemToPot(removed, activePot, startPos, { duration: 0.38, arcHeight: 65 });
              needed--;
            }
          }
        }
      }

      // 3. 从未掉落的队列盘子中抽取
      for (let i = 0; i < this.physics.plateQueue.length && needed > 0; i++) {
        const qPlate = this.physics.plateQueue[i];
        for (let j = qPlate.items.length - 1; j >= 0 && needed > 0; j--) {
          if (qPlate.items[j].typeId === typeId) {
            const [removed] = qPlate.items.splice(j, 1);
            const startPos = this.toShellCoords(
              arenaRect.left + arenaRect.width * (0.25 + Math.random() * 0.5),
              arenaRect.top + 10
            );
            this.sendItemToPot(removed, activePot, startPos, { duration: 0.4, arcHeight: 40 });
            needed--;
          }
        }
      }
      // 清除队列中变空的盘子
      this.physics.plateQueue = this.physics.plateQueue.filter((p) => p.items.length > 0);
      this.renderStandby();
    }

    async useRemove() {
      if (this.status !== "playing") return;
      const hasOccupied = this.standby.some((s) => s.unlocked && s.item);
      if (!hasOccupied) {
        this.showMascotToast("待命区目前是空的，无需移除哦~", 1600);
        return;
      }

      if (this.powerups.remove <= 0) {
        const res = await this.ads.showRewarded({
          placement: "powerup_remove",
          rewardLabel: "立即使用【移除】清空待命区",
        });
        if (!res || !res.rewarded) {
          this.showMascotToast("看完激励视频即可免费使用【移除】哦~", 2200);
          return;
        }
        if (this.status !== "playing") return;
      } else {
        this.powerups.remove--;
      }

      const occupied = this.standby.filter((s) => s.unlocked && s.item);
      if (!occupied.length) return;

      this.lastWarnedLow = false;
      this.audio.playPowerup();
      this.audio.vibratePowerup();
      this.physics.triggerCameraShake(3.6, this.audio.getShakeScale());
      this.updatePowerupUI();

      // 将待命区食材严格守恒地装回新盘子，从顶部重新掉落
      const collected = occupied.map((s) => {
        const item = s.item;
        s.item = null;
        return item;
      });
      this.renderStandby();

      for (let i = 0; i < collected.length; i += 4) {
        const chunk = collected.slice(i, i + 4);
        this.physics.spawnExtraPlate({
          id: this.nextSynthPlateId++,
          initialCount: chunk.length,
          items: chunk,
        });
      }
      this.showMascotToast("已清空待命区，食材放回盘子啦！", 1800);
    }

    async useShuffle() {
      if (this.status !== "playing") return;
      const hasVisible = this.physics.activePlates.some((p) => !p.removing && p.items.length > 0);
      if (!hasVisible) return;

      if (this.powerups.shuffle <= 0) {
        const res = await this.ads.showRewarded({
          placement: "powerup_shuffle",
          rewardLabel: "立即使用【打乱】重排盘面食材",
        });
        if (!res || !res.rewarded) {
          this.showMascotToast("看完激励视频即可免费使用【打乱】哦~", 2200);
          return;
        }
        if (this.status !== "playing") return;
      } else {
        this.powerups.shuffle--;
      }

      const visiblePlates = this.physics.activePlates.filter((p) => !p.removing && p.items.length > 0);
      if (!visiblePlates.length) return;

      this.audio.playPowerup();
      this.audio.vibratePowerup();
      this.physics.triggerCameraShake(3.6, this.audio.getShakeScale());
      this.updatePowerupUI();

      const allItems = [];
      visiblePlates.forEach((p) => {
        p.items.forEach((it) => allItems.push({ uid: it.uid, typeId: it.typeId }));
      });

      // 洗牌，并将当前火锅需要的食材尽量靠前放，提升打乱的解局体验
      const preferred = this.getPreferredTypesSet();
      const wanted = [];
      const others = [];
      allItems.forEach((it) => {
        if (preferred.has(it.typeId)) wanted.push(it);
        else others.push(it);
      });
      const shuffleArr = (arr) => {
        for (let i = arr.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [arr[i], arr[j]] = [arr[j], arr[i]];
        }
      };
      shuffleArr(wanted);
      shuffleArr(others);
      const reordered = wanted.concat(others);

      // 按原盘位数量重新分配，保持严格守恒
      visiblePlates.sort((a, b) => b.y - a.y); // 偏下易点击的盘子优先拿匹配食材
      let cursor = 0;
      visiblePlates.forEach((p) => {
        const count = p.items.length;
        const slice = reordered.slice(cursor, cursor + count);
        cursor += count;
        p.items = slice.map((it) => ({ uid: it.uid, typeId: it.typeId }));
        this.physics.assignSlots(p);
      });

      this.physics.applyBounce();
    }

    /* ---------------- UI 渲染 ---------------- */
    updateProgressUI() {
      const pct = this.totalIngredients
        ? Math.min(100, Math.round((this.deliveredCount / this.totalIngredients) * 100))
        : 0;
      this.progressFillEl.style.width = `${pct}%`;
      this.progressTextEl.textContent = `当前进度: ${pct}%`;
      const track = this.progressFillEl.parentElement;
      if (track) track.setAttribute("aria-valuenow", String(pct));
    }

    updatePowerupUI() {
      ["synthesize", "remove", "shuffle"].forEach((key) => {
        const count = this.powerups[key];
        const countEl = document.getElementById(`count-${key}`);
        const btnEl = document.getElementById(`btn-${key}`);
        if (count > 0) {
          countEl.textContent = String(count);
          countEl.classList.remove("empty", "ad-badge");
        } else {
          countEl.textContent = "🎬";
          countEl.classList.remove("empty");
          countEl.classList.add("ad-badge");
        }
        btnEl.disabled = false;
      });
    }

    updateMuteUI() {
      this.muteBtnEl.textContent = this.audio.muted ? "已静音" : "已开启";
      this.muteBtnEl.classList.toggle("muted", this.audio.muted);
      if (this.vibeBtnEl) {
        const level = this.audio.vibrationLevel;
        this.vibeBtnEl.textContent =
          level === "strong" ? "强力震动" : level === "medium" ? "标准震动" : "已关闭";
        this.vibeBtnEl.classList.toggle("muted", level === "off");
      }
      if (this.adModeBtnEl && this.ads) {
        const isCountdown = this.ads.simulatedMode === "countdown";
        this.adModeBtnEl.textContent = isCountdown ? "5秒演示" : "测试免看";
        this.adModeBtnEl.classList.toggle("muted", !isCountdown);
      }
    }

    openSettings() {
      const quickLevels = [1, 2, 5, 6, 10, 11, 15, 16, 20, 21, 31, 41, 51, 61, 71];
      this.levelPickerEl.innerHTML = "";
      quickLevels.forEach((lvl) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "lvl-chip" + (lvl === this.currentLevel ? " current" : "");
        btn.textContent = `${lvl}`;
        btn.addEventListener("click", () => {
          this.audio.vibrateButton();
          this.audio.playUiClick();
          this.startLevel(lvl);
        });
        this.levelPickerEl.appendChild(btn);
      });
      const jumpInputEl = document.getElementById("input-jump-level");
      if (jumpInputEl) jumpInputEl.value = String(this.currentLevel);
      this.updateMuteUI();
      this.settingsModalEl.classList.remove("hidden");
    }

    renderPots() {
      this.potsRowEl.innerHTML = "";
      this.pots.forEach((pot) => {
        const slotEl = document.createElement("div");
        slotEl.className = "pot-slot";
        slotEl.dataset.index = String(pot.index);

        const stoveUnit = document.createElement("div");
        stoveUnit.className = "stove-unit";

        if (!pot.unlocked) {
          const lockBtn = document.createElement("button");
          lockBtn.type = "button";
          lockBtn.className = "pot-locked-btn";
          lockBtn.title = "观看激励视频解锁炉灶";
          const imgKey = pot.index % 2 === 0 ? "potLockedSpicy" : "potLockedBone";
          lockBtn.innerHTML = `${ns.getUiImgHtml(imgKey, "看视频解锁炉灶", "pot-art-img")}<span class="unlock-chip">🎬 解锁</span>`;
          lockBtn.addEventListener("click", () => this.unlockPot(pot.index));
          stoveUnit.appendChild(lockBtn);
          slotEl.appendChild(stoveUnit);
        } else if (pot.completing) {
          stoveUnit.innerHTML = `<div class="stove-lit-only">${ns.getUiImgHtml("stoveLit", "炉灶")}</div>`;
          const thumbs = document.createElement("div");
          thumbs.className = "pot-thumbs-up";
          thumbs.innerHTML = ns.getUiImgHtml("thumbsUp", "完成点赞");
          stoveUnit.appendChild(thumbs);
          slotEl.appendChild(stoveUnit);
        } else if (pot.order) {
          const potBody = document.createElement("div");
          potBody.className = "pot-body" + (pot.bump ? " bump" : "");
          const imgKey = pot.index % 2 === 0 ? "potSpicy" : "potBone";
          potBody.innerHTML = ns.getUiImgHtml(imgKey, "火锅", "pot-art-img");

          const steam = document.createElement("div");
          steam.className = "pot-steam";
          steam.innerHTML = `<span class="steam-puff"></span><span class="steam-puff"></span><span class="steam-puff"></span>`;
          potBody.appendChild(steam);

          const cooked = document.createElement("div");
          cooked.className = "pot-cooked-items";
          pot.cookedIcons.forEach((typeId, k) => {
            const span = document.createElement("span");
            span.className = "mini-float";
            span.style.left = `${4 + k * 10}px`;
            span.style.top = `${5 + (k % 2) * 5}px`;
            span.innerHTML = ns.getIngredientHtml(typeId);
            cooked.appendChild(span);
          });
          potBody.appendChild(cooked);
          stoveUnit.appendChild(potBody);
          slotEl.appendChild(stoveUnit);
        } else {
          stoveUnit.innerHTML = `<div class="stove-lit-only">${ns.getUiImgHtml("stoveLit", "炉灶")}</div>`;
          slotEl.appendChild(stoveUnit);
        }

        if (pot.unlocked && pot.order && !pot.completing) {
          const remaining = Math.max(0, pot.order.total - pot.order.filled);
          const pct = Math.min(100, (pot.order.filled / pot.order.total) * 100);
          const ticket = document.createElement("div");
          ticket.className = "order-ticket";
          ticket.innerHTML = `
            <div class="order-mini-bar"><div class="order-mini-fill" style="width:${pct}%"></div></div>
            <div class="order-content">
              <div class="order-icon">${ns.getIngredientHtml(pot.order.typeId)}</div>
              <span class="order-count">×${remaining}</span>
            </div>
          `;
          slotEl.appendChild(ticket);
        } else if (pot.unlocked && !pot.order && !pot.completing) {
          const empty = document.createElement("div");
          empty.className = "order-empty";
          empty.textContent = "已涮完";
          slotEl.appendChild(empty);
        }

        this.potsRowEl.appendChild(slotEl);
      });
    }

    updatePotVisual(pot) {
      const slotEl = this.potsRowEl.querySelector(`.pot-slot[data-index="${pot.index}"]`);
      if (!slotEl) return;
      const body = slotEl.querySelector(".pot-body");
      if (body) {
        body.classList.toggle("bump", !!pot.bump);
        const cooked = body.querySelector(".pot-cooked-items");
        if (cooked) {
          cooked.innerHTML = "";
          pot.cookedIcons.forEach((typeId, k) => {
            const span = document.createElement("span");
            span.className = "mini-float";
            span.style.left = `${4 + k * 10}px`;
            span.style.top = `${5 + (k % 2) * 5}px`;
            span.innerHTML = ns.getIngredientHtml(typeId);
            cooked.appendChild(span);
          });
        }
      }
      if (pot.order && !pot.completing) {
        const remaining = Math.max(0, pot.order.total - pot.order.filled);
        const pct = Math.min(100, (pot.order.filled / pot.order.total) * 100);
        const countEl = slotEl.querySelector(".order-count");
        const fillEl = slotEl.querySelector(".order-mini-fill");
        if (countEl) countEl.textContent = `×${remaining}`;
        if (fillEl) fillEl.style.width = `${pct}%`;
      }
    }

    renderStandby() {
      this.standbyRowEl.innerHTML = "";
      const freeCount = this.getFreeStandbyCount();

      this.standby.forEach((slot) => {
        if (!slot.unlocked) {
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = "standby-slot locked";
          btn.title = "观看激励视频解锁待命格";
          btn.innerHTML = `<span class="lock-icon">🎬</span><span>解锁</span>`;
          btn.addEventListener("click", () => this.unlockStandby(slot.index));
          this.standbyRowEl.appendChild(btn);
          return;
        }

        const el = document.createElement("div");
        el.className = "standby-slot";
        el.dataset.index = String(slot.index);
        if (freeCount === 1 && !slot.item && !slot.reserved) {
          el.classList.add("danger-pulse");
        }
        if (slot.item) {
          const inner = document.createElement("div");
          inner.className = "standby-item-svg";
          inner.innerHTML = ns.getIngredientHtml(slot.item.typeId);
          el.appendChild(inner);
        }
        this.standbyRowEl.appendChild(el);
      });
    }

    spawnTapRipple(x, y, color = "#ffe169", maxR = 30) {
      this.tapRipples.push({
        x,
        y,
        r: 8,
        maxR,
        color,
        life: 0.28,
        maxLife: 0.28,
      });
    }

    spawnFxBurst(x, y, color, count) {
      for (let i = 0; i < count; i++) {
        const ang = Math.random() * Math.PI * 2;
        const speed = 50 + Math.random() * 115;
        this.fxParticles.push({
          x,
          y,
          vx: Math.cos(ang) * speed,
          vy: Math.sin(ang) * speed - 35,
          r: 2.8 + Math.random() * 3.8,
          color,
          life: 0.35 + Math.random() * 0.22,
          maxLife: 0.57,
        });
      }
    }

    stepAndRenderFx(dt) {
      const ctx = this.fxCtx;
      ctx.clearRect(0, 0, this.shellEl.clientWidth, this.shellEl.clientHeight);

      // 0. 点击波纹扩散环
      for (let i = this.tapRipples.length - 1; i >= 0; i--) {
        const rp = this.tapRipples[i];
        rp.life -= dt;
        if (rp.life <= 0) {
          this.tapRipples.splice(i, 1);
          continue;
        }
        const p = 1 - rp.life / rp.maxLife;
        const currR = rp.r + (rp.maxR - rp.r) * (1 - Math.pow(1 - p, 2));
        ctx.save();
        ctx.globalAlpha = Math.max(0, (1 - p) * 0.88);
        ctx.strokeStyle = rp.color;
        ctx.lineWidth = Math.max(1, 4 * (1 - p));
        ctx.beginPath();
        ctx.arc(rp.x, rp.y, currR, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // 1. 飞行食材抛物线 + 奶油金色拖尾光带
      for (let i = this.flyingItems.length - 1; i >= 0; i--) {
        const f = this.flyingItems[i];
        f.elapsed += dt;
        const t = Math.min(1, f.elapsed / f.duration);
        const ease = 1 - Math.pow(1 - t, 3);
        const x = f.startX + (f.endX - f.startX) * ease;
        const y =
          f.startY + (f.endY - f.startY) * ease - Math.sin(t * Math.PI) * f.arcHeight;
        const size = f.startSize + (f.endSize - f.startSize) * ease;

        if (!f.trail) f.trail = [];
        f.trail.push({ x, y });
        if (f.trail.length > 10) f.trail.shift();

        // 绘制锥形柔光拖尾
        for (let k = 0; k < f.trail.length - 1; k++) {
          const p0 = f.trail[k];
          const p1 = f.trail[k + 1];
          const ratio = (k + 1) / f.trail.length;
          ctx.save();
          ctx.globalAlpha = ratio * 0.52;
          ctx.strokeStyle = k > f.trail.length - 4 ? "#fffef2" : "#ffe6a3";
          ctx.lineWidth = ratio * size * 0.42;
          ctx.lineCap = "round";
          ctx.beginPath();
          ctx.moveTo(p0.x, p0.y);
          ctx.lineTo(p1.x, p1.y);
          ctx.stroke();
          ctx.restore();
        }

        // 偶尔掉落金色星屑
        if (Math.random() < 0.65) {
          this.fxParticles.push({
            x: x + (Math.random() - 0.5) * 14,
            y: y + (Math.random() - 0.5) * 14,
            vx: (Math.random() - 0.5) * 32,
            vy: 15 + Math.random() * 25,
            r: 2 + Math.random() * 2.5,
            color: Math.random() < 0.5 ? "#fff8d6" : "#ffd65c",
            life: 0.24,
            maxLife: 0.24,
          });
        }

        const img = this.imgMap[f.typeId];
        if (img && img.complete) {
          ctx.save();
          ctx.translate(x, y);
          ctx.rotate(Math.sin(t * Math.PI) * 0.35);
          ctx.shadowColor = "rgba(50, 20, 6, 0.38)";
          ctx.shadowBlur = 10;
          ctx.drawImage(img, -size / 2, -size / 2, size, size);
          ctx.restore();
        }

        if (t >= 1) {
          this.flyingItems.splice(i, 1);
          if (typeof f.onArrive === "function") f.onArrive();
        }
      }

      // 飞溅粒子
      for (let i = this.fxParticles.length - 1; i >= 0; i--) {
        const pt = this.fxParticles[i];
        pt.life -= dt;
        if (pt.life <= 0) {
          this.fxParticles.splice(i, 1);
          continue;
        }
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.vy += 260 * dt;
        ctx.save();
        ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    loop(ts) {
      if (this.adPaused) {
        this.lastTs = ts;
        requestAnimationFrame((nextTs) => this.loop(nextTs));
        return;
      }
      if (!this.lastTs) this.lastTs = ts;
      const dt = Math.min(0.033, Math.max(0.001, (ts - this.lastTs) / 1000));
      this.lastTs = ts;
      this.timeSec += dt;

      this.physics.step(dt);
      this.physics.render(this.gameCtx, this.imgMap, this.hoveredItemUid, this.timeSec);
      this.stepAndRenderFx(dt);

      requestAnimationFrame((nextTs) => this.loop(nextTs));
    }

    exposeDebugHook() {
      global.__hotpotDebug = () => {
        const supplyByType = Object.create(null);
        const demandByType = Object.create(null);

        const addS = (t) => {
          supplyByType[t] = (supplyByType[t] || 0) + 1;
        };
        const addD = (t, n) => {
          if (n > 0) demandByType[t] = (demandByType[t] || 0) + n;
        };

        this.physics.activePlates.forEach((p) => {
          if (!p.removing) p.items.forEach((it) => addS(it.typeId));
        });
        this.physics.plateQueue.forEach((p) => {
          p.items.forEach((it) => addS(it.typeId));
        });
        this.standby.forEach((s) => {
          if (s.item) addS(s.item.typeId);
        });
        this.flyingItems.forEach((f) => addS(f.typeId));

        this.pots.forEach((p) => {
          if (p.order) addD(p.order.typeId, Math.max(0, p.order.total - p.order.filled));
        });
        this.orderQueue.forEach((o) => {
          addD(o.typeId, Math.max(0, o.total - o.filled));
        });

        const totalRemainingSupply = Object.values(supplyByType).reduce((a, b) => a + b, 0);
        const totalRemainingDemand = Object.values(demandByType).reduce((a, b) => a + b, 0);
        const arenaRect = this.arenaEl.getBoundingClientRect();

        return {
          level: this.currentLevel,
          difficulty: this.difficulty,
          status: this.status,
          totalIngredients: this.totalIngredients,
          deliveredCount: this.deliveredCount,
          flyingCount: this.flyingItems.length,
          activePlateCount: this.physics.activePlates.filter((p) => !p.removing).length,
          queuedPlateCount: this.physics.plateQueue.length,
          powerups: { ...this.powerups },
          pots: this.pots.map((p) => ({
            index: p.index,
            unlocked: p.unlocked,
            completing: p.completing,
            order: p.order
              ? {
                  typeId: p.order.typeId,
                  total: p.order.total,
                  filled: p.order.filled,
                  inFlight: p.order.inFlight,
                }
              : null,
          })),
          standby: this.standby.map((s) => ({
            index: s.index,
            unlocked: s.unlocked,
            typeId: s.item ? s.item.typeId : null,
            reserved: s.reserved,
          })),
          visibleItems: this.physics.activePlates
            .filter((p) => !p.removing && p.y >= p.radius * 0.15)
            .flatMap((p) =>
              p.items.map((it) => {
                const pos = this.physics.getItemWorldPos(p, it);
                return {
                  uid: it.uid,
                  typeId: it.typeId,
                  clientX: Math.round(arenaRect.left + pos.x),
                  clientY: Math.round(arenaRect.top + pos.y),
                };
              })
            ),
          supplyByType,
          demandByType,
          totalRemainingSupply,
          totalRemainingDemand,
          conserved: totalRemainingSupply === totalRemainingDemand,
        };
      };
    }
  }

  document.addEventListener("DOMContentLoaded", () => {
    ns.app = new HotpotGameApp();
  });
})(window);
