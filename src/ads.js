(function (global) {
  const ns = (global.HotpotGame = global.HotpotGame || {});

  /**
   * 统一激励视频广告管理器：
   * - 在抖音小游戏运行时（存在 tt.createRewardedVideoAd 且已填写有效 adUnitId）：调用官方真实激励视频广告
   * - 在普通网页/预览模式：展示 5 秒模拟激励视频弹窗，完整验证「看完发奖 / 中途退出不发奖 / 暂停游戏与音效」全闭环
   */
  class AdManager {
    constructor(options = {}) {
      this.adUnitId = options.adUnitId || "";
      this.simulatedMode = options.simulatedMode || "countdown"; // "countdown" | "instant"
      this.demoSeconds = options.demoSeconds || 5;
      this.onPause = options.onPause || null;
      this.onResume = options.onResume || null;
      this.isShowing = false;
      this._ttAd = null;
      this._pendingResolve = null;

      this.initDouyinAd();
    }

    hasRealDouyinAd() {
      return (
        typeof tt !== "undefined" &&
        typeof tt.createRewardedVideoAd === "function" &&
        this.adUnitId &&
        !this.adUnitId.startsWith("REPLACE_")
      );
    }

    initDouyinAd() {
      if (!this.hasRealDouyinAd()) return;
      try {
        this._ttAd = tt.createRewardedVideoAd({ adUnitId: this.adUnitId });
        this._ttAd.onError((err) => {
          console.warn("[AdManager] Douyin ad error:", err);
        });
        this._ttAd.onClose((res) => {
          const rewarded = !!(res && res.isEnded);
          const done = this._pendingResolve;
          this._pendingResolve = null;
          this.finishShow();
          if (done) done({ rewarded, source: "douyin" });
        });
      } catch (e) {
        console.warn("[AdManager] Failed to init Douyin ad:", e);
        this._ttAd = null;
      }
    }

    beginShow() {
      this.isShowing = true;
      if (typeof this.onPause === "function") this.onPause();
    }

    finishShow() {
      this.isShowing = false;
      if (typeof this.onResume === "function") this.onResume();
    }

    showRewarded({ placement = "generic", rewardLabel = "领取奖励" } = {}) {
      if (this.isShowing) {
        return Promise.resolve({ rewarded: false, reason: "busy" });
      }

      // 1. 抖音小游戏真实广告
      if (this._ttAd) {
        return new Promise((resolve) => {
          this.beginShow();
          this._pendingResolve = resolve;
          this._ttAd
            .load()
            .then(() => this._ttAd.show())
            .catch(() => {
              this._ttAd
                .load()
                .then(() => this._ttAd.show())
                .catch((err) => {
                  console.warn("[AdManager] Douyin ad show failed:", err);
                  this._pendingResolve = null;
                  this.finishShow();
                  resolve({ rewarded: false, reason: "load_failed", source: "douyin" });
                });
            });
        });
      }

      // 2. 测试免看模式（便于快速调试）
      if (this.simulatedMode === "instant") {
        return Promise.resolve({ rewarded: true, source: "instant_test", placement });
      }

      // 3. 网页 5 秒激励视频模拟弹窗
      return this.showSimulatedModal(rewardLabel, placement);
    }

    showSimulatedModal(rewardLabel, placement) {
      const modalEl = document.getElementById("ad-modal");
      const titleEl = document.getElementById("ad-reward-label");
      const statusEl = document.getElementById("ad-countdown-text");
      const barEl = document.getElementById("ad-progress-fill");
      const closeBtn = document.getElementById("btn-ad-close");
      const claimBtn = document.getElementById("btn-ad-claim");

      if (!modalEl || !closeBtn || !claimBtn) {
        return Promise.resolve({ rewarded: true, source: "fallback" });
      }

      return new Promise((resolve) => {
        this.beginShow();
        const totalMs = this.demoSeconds * 1000;
        const startTs = Date.now();
        let completed = false;
        let timerId = null;

        if (titleEl) titleEl.textContent = `观看完整视频即可：${rewardLabel}`;
        if (barEl) barEl.style.width = "0%";
        if (statusEl) statusEl.textContent = `${this.demoSeconds} 秒后可领取奖励`;
        closeBtn.textContent = "放弃退出";
        claimBtn.classList.add("hidden");
        modalEl.classList.remove("hidden");

        const cleanup = (rewarded) => {
          if (timerId) {
            clearInterval(timerId);
            timerId = null;
          }
          closeBtn.removeEventListener("click", onAbort);
          claimBtn.removeEventListener("click", onClaim);
          modalEl.classList.add("hidden");
          this.finishShow();
          resolve({ rewarded, source: "simulated", placement });
        };

        const onAbort = () => cleanup(completed);
        const onClaim = () => cleanup(true);

        closeBtn.addEventListener("click", onAbort);
        claimBtn.addEventListener("click", onClaim);

        timerId = setInterval(() => {
          const elapsed = Date.now() - startTs;
          const pct = Math.min(100, (elapsed / totalMs) * 100);
          if (barEl) barEl.style.width = `${pct}%`;

          const remainSec = Math.max(0, Math.ceil((totalMs - elapsed) / 1000));
          if (remainSec > 0) {
            if (statusEl) statusEl.textContent = `${remainSec} 秒后可领取奖励`;
          } else {
            completed = true;
            clearInterval(timerId);
            timerId = null;
            if (statusEl) statusEl.textContent = "✅ 已完整观看，奖励已就绪！";
            closeBtn.textContent = "关闭领取";
            claimBtn.classList.remove("hidden");
          }
        }, 100);
      });
    }
  }

  ns.AdManager = AdManager;
})(window);
