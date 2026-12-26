(function (global) {
  const ns = (global.HotpotGame = global.HotpotGame || {});

  function getSlotOffsets(items, radius) {
    const n = items.length;
    const allSame = n > 1 && items.every((it) => it.typeId === items[0].typeId);

    if (n <= 1) {
      return [
        {
          dx: (Math.random() - 0.5) * radius * 0.06,
          dy: (Math.random() - 0.5) * radius * 0.06,
          size: radius * 1.32,
          rot: (Math.random() - 0.5) * 0.24,
        },
      ];
    }
    if (n === 2) {
      const s = radius * 1.0;
      const baseRot = allSame ? -0.18 + (Math.random() - 0.5) * 0.14 : -0.14;
      return [
        { dx: -radius * 0.3, dy: radius * 0.1, size: s, rot: baseRot },
        { dx: radius * 0.3, dy: -radius * 0.1, size: s, rot: allSame ? baseRot + 0.08 : 0.16 },
      ];
    }
    if (n === 3) {
      if (allSame) {
        // 同类三件采用餐桌扇形叠放摆盘，视觉更整齐诱人
        const s = radius * 0.94;
        const baseRot = -0.16 + (Math.random() - 0.5) * 0.1;
        return [
          { dx: -radius * 0.32, dy: radius * 0.22, size: s, rot: baseRot - 0.06 },
          { dx: 0, dy: -radius * 0.22, size: s, rot: baseRot },
          { dx: radius * 0.32, dy: radius * 0.2, size: s, rot: baseRot + 0.08 },
        ];
      }
      const s = radius * 0.92;
      const j = () => (Math.random() - 0.5) * radius * 0.08;
      return [
        { dx: j(), dy: -radius * 0.26 + j(), size: s, rot: -0.08 + (Math.random() - 0.5) * 0.18 },
        { dx: -radius * 0.32 + j(), dy: radius * 0.21 + j(), size: s, rot: -0.2 + (Math.random() - 0.5) * 0.16 },
        { dx: radius * 0.32 + j(), dy: radius * 0.2 + j(), size: s, rot: 0.18 + (Math.random() - 0.5) * 0.16 },
      ];
    }
    if (n === 4) {
      // 4 件饱满 2x2 错落摆盘
      const s = radius * 0.85;
      const j = () => (Math.random() - 0.5) * radius * 0.06;
      return [
        { dx: -radius * 0.28 + j(), dy: -radius * 0.24 + j(), size: s, rot: -0.16 + (Math.random() - 0.5) * 0.16 },
        { dx: radius * 0.28 + j(), dy: -radius * 0.22 + j(), size: s, rot: 0.14 + (Math.random() - 0.5) * 0.16 },
        { dx: -radius * 0.28 + j(), dy: radius * 0.26 + j(), size: s, rot: 0.12 + (Math.random() - 0.5) * 0.16 },
        { dx: radius * 0.28 + j(), dy: radius * 0.26 + j(), size: s, rot: -0.14 + (Math.random() - 0.5) * 0.16 },
      ];
    }
    // 5 件豪华大拼盘：四角环绕 + 中心 C 位
    const s = radius * 0.76;
    const j = () => (Math.random() - 0.5) * radius * 0.05;
    return [
      { dx: -radius * 0.34 + j(), dy: -radius * 0.26 + j(), size: s, rot: -0.18 + (Math.random() - 0.5) * 0.14 },
      { dx: radius * 0.34 + j(), dy: -radius * 0.26 + j(), size: s, rot: 0.16 + (Math.random() - 0.5) * 0.14 },
      { dx: -radius * 0.34 + j(), dy: radius * 0.28 + j(), size: s, rot: 0.14 + (Math.random() - 0.5) * 0.14 },
      { dx: radius * 0.34 + j(), dy: radius * 0.28 + j(), size: s, rot: -0.16 + (Math.random() - 0.5) * 0.14 },
      { dx: j(), dy: radius * 0.02 + j(), size: s * 1.04, rot: (Math.random() - 0.5) * 0.18 },
    ];
  }

  function groupItemsByType(items) {
    const groups = new Map();
    items.forEach((it) => {
      if (!groups.has(it.typeId)) groups.set(it.typeId, []);
      groups.get(it.typeId).push(it);
    });
    const sorted = Array.from(groups.values()).sort((a, b) => b.length - a.length);
    const out = [];
    sorted.forEach((g) => g.forEach((it) => out.push(it)));
    return out;
  }

  function drawStar(ctx, x, y, outerR, innerR, rot) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const r = i % 2 === 0 ? outerR : innerR;
      const a = (Math.PI * i) / 4;
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  class PlatePhysics {
    constructor(width, height) {
      this.width = Math.max(240, width || 390);
      this.height = Math.max(240, height || 400);
      this.activePlates = [];
      this.plateQueue = [];
      this.particles = [];
      this.clouds = [];
      this.shards = [];
      this.flashes = [];
      this.camShakeAmp = 0;
      this.camShakeTime = 0;
      this.camShakeX = 0;
      this.camShakeY = 0;
      this.maxActivePlates = 14;
      this.spawnCooldown = 0;
      this.gravity = 1180;
      this.onPlateRemoved = null;
    }

    resize(width, height) {
      const oldW = this.width || width;
      const oldH = this.height || height;
      this.width = Math.max(240, width);
      this.height = Math.max(240, height);
      const scaleX = this.width / oldW;
      const scaleY = this.height / oldH;

      this.activePlates.forEach((p) => {
        p.x *= scaleX;
        p.y *= scaleY;
        const oldR = p.radius || this.computeRadius(p.initialCount);
        p.radius = this.computeRadius(p.initialCount);
        const rScale = p.radius / oldR;
        p.items.forEach((it) => {
          if (typeof it.dx === "number") it.dx *= rScale;
          if (typeof it.dy === "number") it.dy *= rScale;
          if (typeof it.size === "number") it.size *= rScale;
        });
        p.mass = p.radius * p.radius;
        this.clampPlateToWalls(p);
      });
    }

    // 明显区分的大小盘体系：1件小碟 -> 2件中碟 -> 3件标准盘 -> 4件大盘 -> 5件豪华大拼盘
    computeRadius(initialCount) {
      const SIZE_RADII = [36, 44, 53, 61, 67];
      const baseUnit = Math.min(1.06, Math.max(0.76, this.width / 410));
      const idx = Math.max(0, Math.min(SIZE_RADII.length - 1, (initialCount || 3) - 1));
      return SIZE_RADII[idx] * baseUnit;
    }

    reset(plates, isTutorial) {
      this.activePlates = [];
      this.plateQueue = [];
      this.particles = [];
      this.clouds = [];
      this.shards = [];
      this.flashes = [];
      this.camShakeAmp = 0;
      this.camShakeTime = 0;
      this.camShakeX = 0;
      this.camShakeY = 0;
      this.spawnCooldown = 0;

      const list = (plates || []).map((p) => ({
        id: p.id,
        initialCount: p.initialCount || p.items.length || 1,
        items: p.items.map((it) => ({ uid: it.uid, typeId: it.typeId })),
      }));

      if (isTutorial && list.length <= 3) {
        // 新手第一关：三只盘子整齐排在桌面下方（按自身菜量大小自然呈现差异）
        const avgR = this.computeRadius(3);
        const gap = Math.min((this.width - avgR * 2 - 18) / 2, avgR * 2.15);
        const startX = this.width * 0.5 - ((list.length - 1) * gap) / 2;
        list.forEach((raw, i) => {
          const radius = this.computeRadius(raw.initialCount);
          const plate = this.makePlateObject(raw, startX + i * gap, this.height - radius - 14);
          plate.vy = 0;
          plate.vx = 0;
          this.activePlates.push(plate);
        });
      } else {
        // 大小盘错落交错堆积：先投放 12 盘充满桌面，其余排队从上方掉落
        const initialBatchCount = Math.min(list.length, 12);
        const initialBatch = list.slice(0, initialBatchCount);
        this.plateQueue = list.slice(initialBatchCount);

        const avgR = this.computeRadius(3);
        const colStep = avgR * 2.1;
        const rowStep = avgR * 1.85;
        const cols = 3;

        initialBatch.forEach((raw, i) => {
          const radius = this.computeRadius(raw.initialCount);
          const row = Math.floor(i / cols);
          const col = i % cols;
          const rowShift = row % 2 === 1 ? radius * 0.2 : -radius * 0.18;
          const baseCenterX = this.width * 0.5 + (col - 1) * colStep + rowShift;
          const jitterX = (Math.random() - 0.5) * 18;
          const x = Math.max(radius + 8, Math.min(this.width - radius - 8, baseCenterX + jitterX));
          const y = this.height - radius - 12 - row * rowStep - Math.random() * 14;
          const plate = this.makePlateObject(raw, x, y);
          plate.vy = 30 + Math.random() * 50;
          plate.vx = (Math.random() - 0.5) * 20;
          this.clampPlateToWalls(plate);
          this.activePlates.push(plate);
        });
        this.spawnCooldown = 0.26;
      }
    }

    makePlateObject(raw, x, y) {
      const initCount = raw.initialCount || (raw.items && raw.items.length) || 1;
      const radius = this.computeRadius(initCount);
      // 创建时先按食材种类分组，让同类菜自然挨在一起摆盘
      const orderedItems = groupItemsByType(
        raw.items.map((it) => ({
          uid: it.uid,
          typeId: it.typeId,
          jiggle: 0,
        }))
      );
      const plate = {
        id: raw.id,
        initialCount: initCount,
        items: orderedItems,
        x,
        y,
        vx: 0,
        vy: 0,
        radius,
        mass: radius * radius,
        removing: false,
        removeProgress: 0,
        popHighlight: 0,
        wobbleAmp: 0,
        wobblePhase: 0,
        scaleX: 1,
        scaleY: 1,
        shakeX: 0,
        shakeY: 0,
      };
      this.assignSlots(plate);
      return plate;
    }

    assignSlots(plate) {
      const offsets = getSlotOffsets(plate.items, plate.radius);
      plate.items.forEach((it, idx) => {
        const off = offsets[idx] || offsets[offsets.length - 1];
        it.dx = off.dx;
        it.dy = off.dy;
        it.size = off.size;
        it.rot = off.rot;
      });
    }

    clampPlateToWalls(plate) {
      const pad = 5;
      if (plate.x - plate.radius < pad) {
        plate.x = pad + plate.radius;
        if (plate.vx < 0) plate.vx = -plate.vx * 0.18;
      } else if (plate.x + plate.radius > this.width - pad) {
        plate.x = this.width - pad - plate.radius;
        if (plate.vx > 0) plate.vx = -plate.vx * 0.18;
      }
      if (plate.y + plate.radius > this.height - pad) {
        plate.y = this.height - pad - plate.radius;
        if (plate.vy > 0) plate.vy = -plate.vy * 0.1;
        plate.vx *= 0.84;
      }
    }

    spawnExtraPlate(raw) {
      const radius = this.computeRadius(raw.initialCount || raw.items.length || 1);
      const x = this.findBestSpawnX(radius);
      const plate = this.makePlateObject(raw, x, -radius * 0.72);
      plate.vy = 140;
      plate.vx = (Math.random() - 0.5) * 32;
      this.activePlates.push(plate);
      return plate;
    }

    findBestSpawnX(radius) {
      const minX = radius + 8;
      const maxX = Math.max(minX, this.width - radius - 8);
      const candidates = 7;
      let bestX = (minX + maxX) * 0.5;
      let bestTopY = -Infinity;
      for (let i = 0; i < candidates; i++) {
        const t = candidates === 1 ? 0.5 : i / (candidates - 1);
        const cx = minX + (maxX - minX) * t + (Math.random() - 0.5) * 10;
        let topY = this.height;
        for (let j = 0; j < this.activePlates.length; j++) {
          const p = this.activePlates[j];
          if (p.removing) continue;
          if (Math.abs(p.x - cx) < p.radius + radius * 0.86) {
            if (p.y - p.radius < topY) topY = p.y - p.radius;
          }
        }
        if (topY > bestTopY) {
          bestTopY = topY;
          bestX = cx;
        }
      }
      return Math.max(minX, Math.min(maxX, bestX));
    }

    trySpawnFromQueue() {
      if (!this.plateQueue.length) return;
      const liveCount = this.activePlates.filter((p) => !p.removing).length;
      if (liveCount >= this.maxActivePlates) return;

      const peek = this.plateQueue[0];
      const radius = this.computeRadius(peek.initialCount || peek.items.length || 1);
      const spawnX = this.findBestSpawnX(radius);
      const spawnY = -radius * 0.88;

      let blocked = false;
      for (let i = 0; i < this.activePlates.length; i++) {
        const p = this.activePlates[i];
        if (p.removing) continue;
        const dx = p.x - spawnX;
        const dy = p.y - spawnY;
        const minDist = p.radius + radius - 10;
        if (dx * dx + dy * dy < minDist * minDist && p.y < radius * 1.45) {
          blocked = true;
          break;
        }
      }
      if (blocked) return;

      const raw = this.plateQueue.shift();
      const plate = this.makePlateObject(raw, spawnX, spawnY);
      plate.vy = 115;
      plate.vx = (Math.random() - 0.5) * 24;
      this.activePlates.push(plate);
      this.spawnCooldown = 0.2;
    }

    // 桌面微震反馈（60fps 画布内部微震，不偏移 DOM 坐标）
    triggerCameraShake(intensity = 2.6, scale = 1.0) {
      const eff = intensity * scale;
      if (eff <= 0.05) return;
      this.camShakeAmp = Math.min(8.5, Math.max(this.camShakeAmp * 0.65, eff));
      this.camShakeTime = 0;
    }

    // 点击食材时的弹性抖动 + 盘内剩余食材颤动 + 邻盘连锁震荡
    triggerClickFeedback(plate, isMatch = true) {
      if (!plate) return;
      plate.wobbleAmp = isMatch ? 1.28 : 1.05;
      plate.wobblePhase = 0;
      plate.popHighlight = 1.0;
      plate.vy += isMatch ? 78 : 62;
      plate.items.forEach((it) => {
        it.jiggle = isMatch ? 1.25 : 1.0;
      });

      const reach = plate.radius * 2.55;
      for (let i = 0; i < this.activePlates.length; i++) {
        const other = this.activePlates[i];
        if (other === plate || other.removing) continue;
        const dx = other.x - plate.x;
        const dy = other.y - plate.y;
        const dist = Math.hypot(dx, dy);
        if (dist > 0.01 && dist < reach) {
          other.wobbleAmp = Math.max(other.wobbleAmp, isMatch ? 0.5 : 0.38);
          other.wobblePhase = Math.random() * Math.PI * 0.5;
          const push = (1 - dist / reach) * (isMatch ? 54 : 42);
          other.vx += (dx / dist) * push;
          other.vy += (dy / dist) * push * 0.45;
          other.items.forEach((it) => {
            it.jiggle = Math.max(it.jiggle || 0, 0.55);
          });
        }
      }
    }

    step(dtRaw) {
      const dt = Math.min(0.033, Math.max(0.001, dtRaw));

      // 更新桌面微震衰减
      if (this.camShakeAmp > 0.08) {
        this.camShakeAmp *= Math.exp(-20 * dt);
        this.camShakeTime += dt * 72;
        this.camShakeX = Math.sin(this.camShakeTime) * this.camShakeAmp;
        this.camShakeY = Math.cos(this.camShakeTime * 1.37) * this.camShakeAmp * 0.72;
      } else {
        this.camShakeAmp = 0;
        this.camShakeX = 0;
        this.camShakeY = 0;
      }

      this.spawnCooldown -= dt;
      if (this.spawnCooldown <= 0) {
        this.trySpawnFromQueue();
      }

      // 更新云朵消失特效
      for (let i = this.clouds.length - 1; i >= 0; i--) {
        const c = this.clouds[i];
        c.life -= dt;
        if (c.life <= 0) {
          this.clouds.splice(i, 1);
          continue;
        }
        c.x += c.vx * dt;
        c.y += c.vy * dt;
        c.vx *= 0.93;
        c.vy *= 0.93;
        c.vy -= 18 * dt;
        const p = 1 - c.life / c.maxLife;
        c.currR = c.startR * (0.65 + p * 0.72);
      }

      // 更新金星粒子
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const pt = this.particles[i];
        pt.life -= dt;
        if (pt.life <= 0) {
          this.particles.splice(i, 1);
          continue;
        }
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.vy += 260 * dt;
        pt.rot += pt.vRot * dt;
      }

      // 更新碎裂闪光与裂纹
      for (let i = this.flashes.length - 1; i >= 0; i--) {
        const fl = this.flashes[i];
        fl.life -= dt;
        if (fl.life <= 0) {
          this.flashes.splice(i, 1);
        }
      }

      // 更新陶瓷碎片（强重力抛洒并翻滚落过下方餐盘）
      for (let i = this.shards.length - 1; i >= 0; i--) {
        const s = this.shards[i];
        s.life -= dt;
        if (s.life <= 0) {
          this.shards.splice(i, 1);
          continue;
        }
        s.vy += 1080 * dt;
        s.vx *= 0.985;
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.rot += s.vRot * dt;
        s.flipPhase += s.flipSpeed * dt;
        if (s.x < 4) {
          s.x = 4;
          if (s.vx < 0) s.vx = -s.vx * 0.4;
        } else if (s.x > this.width - 4) {
          s.x = this.width - 4;
          if (s.vx > 0) s.vx = -s.vx * 0.4;
        }
      }

      // 更新盘子退场 & 弹簧抖动衰减
      for (let i = this.activePlates.length - 1; i >= 0; i--) {
        const p = this.activePlates[i];
        if (p.popHighlight > 0) p.popHighlight = Math.max(0, p.popHighlight - dt * 3.8);

        if (p.wobbleAmp > 0.005) {
          p.wobbleAmp *= Math.exp(-9.5 * dt);
          p.wobblePhase += dt * 44;
          const s = Math.sin(p.wobblePhase) * 0.075 * p.wobbleAmp;
          p.scaleX = 1 + s;
          p.scaleY = 1 - s;
          p.shakeX = Math.sin(p.wobblePhase * 1.7) * 3.2 * p.wobbleAmp;
          p.shakeY = Math.cos(p.wobblePhase * 1.4) * 1.6 * p.wobbleAmp;
        } else {
          p.wobbleAmp = 0;
          p.scaleX = 1;
          p.scaleY = 1;
          p.shakeX = 0;
          p.shakeY = 0;
        }

        for (let j = 0; j < p.items.length; j++) {
          const it = p.items[j];
          if (it.jiggle && it.jiggle > 0.01) {
            it.jiggle *= Math.exp(-10 * dt);
          } else {
            it.jiggle = 0;
          }
        }

        if (p.removing) {
          p.removeProgress += dt * 22;
          if (p.removeProgress >= 1) {
            this.activePlates.splice(i, 1);
            this.spawnCooldown = Math.min(this.spawnCooldown, 0.05);
          }
        }
      }

      // 重力积分
      const plates = this.activePlates.filter((p) => !p.removing);
      for (let i = 0; i < plates.length; i++) {
        const p = plates[i];
        p.vy += this.gravity * dt;
        p.vx *= 0.99;
        p.vy *= 0.994;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
      }

      // 4 次迭代圆碰撞约束（大盘子堆积紧实且无高频抖动）
      const iterations = 4;
      for (let iter = 0; iter < iterations; iter++) {
        for (let i = 0; i < plates.length; i++) {
          const a = plates[i];
          for (let j = i + 1; j < plates.length; j++) {
            const b = plates[j];
            let dx = b.x - a.x;
            let dy = b.y - a.y;
            let distSq = dx * dx + dy * dy;
            const minDist = a.radius + b.radius + 1;
            if (distSq < minDist * minDist) {
              if (distSq < 0.0001) {
                dx = (Math.random() - 0.5) * 2;
                dy = -1;
                distSq = dx * dx + dy * dy;
              }
              const dist = Math.sqrt(distSq);
              const nx = dx / dist;
              const ny = dy / dist;
              const overlap = minDist - dist;

              const totalMass = a.mass + b.mass;
              const ratioA = b.mass / totalMass;
              const ratioB = a.mass / totalMass;

              const push = overlap * 0.92;
              a.x -= nx * push * ratioA;
              a.y -= ny * push * ratioA;
              b.x += nx * push * ratioB;
              b.y += ny * push * ratioB;

              const rvx = b.vx - a.vx;
              const rvy = b.vy - a.vy;
              const velAlongNormal = rvx * nx + rvy * ny;
              if (velAlongNormal < 0) {
                const restitution = 0.06;
                const jImpulse = -(1 + restitution) * velAlongNormal;
                a.vx -= jImpulse * nx * ratioA;
                a.vy -= jImpulse * ny * ratioA;
                b.vx += jImpulse * nx * ratioB;
                b.vy += jImpulse * ny * ratioB;

                const tx = -ny;
                const ty = nx;
                const vt = rvx * tx + rvy * ty;
                const friction = 0.18;
                a.vx += vt * friction * tx * ratioA;
                a.vy += vt * friction * ty * ratioA;
                b.vx -= vt * friction * tx * ratioB;
                b.vy -= vt * friction * ty * ratioB;
              }
            }
          }
          this.clampPlateToWalls(a);
        }
      }

      for (let i = 0; i < plates.length; i++) {
        const p = plates[i];
        if (Math.abs(p.vx) < 4) p.vx = 0;
        if (Math.abs(p.vy) < 4 && p.y + p.radius >= this.height - 8) p.vy = 0;
      }
    }

    getItemWorldPos(plate, item) {
      return {
        x: plate.x + (item.dx || 0),
        y: plate.y + (item.dy || 0),
        size: item.size || plate.radius * 0.92,
      };
    }

    hitTest(px, py, preferredTypesSet) {
      let bestPlate = null;
      let bestItem = null;
      let bestDist = Infinity;

      for (let i = this.activePlates.length - 1; i >= 0; i--) {
        const p = this.activePlates[i];
        if (p.removing || !p.items.length) continue;
        if (p.y < p.radius * 0.15) continue;

        const dPlate = Math.hypot(px - p.x, py - p.y);
        if (dPlate > p.radius + 6) continue;

        let localBestItem = null;
        let localBestScore = Infinity;
        let localBestDist = Infinity;

        for (let j = 0; j < p.items.length; j++) {
          const it = p.items[j];
          const pos = this.getItemWorldPos(p, it);
          const d = Math.hypot(px - pos.x, py - pos.y);
          const isPreferred = preferredTypesSet && preferredTypesSet.has(it.typeId);
          // 12px 范围内优先选中当前火锅需要的食材
          const score = d - (isPreferred ? 12 : 0);
          if (score < localBestScore) {
            localBestScore = score;
            localBestDist = d;
            localBestItem = it;
          }
        }

        if (localBestItem && localBestDist < bestDist + 10) {
          bestDist = localBestDist;
          bestPlate = p;
          bestItem = localBestItem;
          break;
        }
      }

      if (!bestPlate || !bestItem) return null;
      const pos = this.getItemWorldPos(bestPlate, bestItem);
      return {
        plate: bestPlate,
        item: bestItem,
        x: pos.x,
        y: pos.y,
        size: pos.size,
      };
    }

    removeItemByUid(plate, uid) {
      const idx = plate.items.findIndex((it) => it.uid === uid);
      if (idx === -1) return null;
      const [removed] = plate.items.splice(idx, 1);
      plate.popHighlight = 1;

      if (plate.items.length === 0) {
        plate.removing = true;
        plate.removeProgress = 0;
        this.spawnPlateShatter(plate.x, plate.y, plate.radius);
        if (typeof this.onPlateRemoved === "function") {
          this.onPlateRemoved(plate);
        }
      }
      // 关键优化：不调用 assignSlots，剩余食材锚定在原位置不乱跳，空出的瓷盘面直观提示即将清盘
      return removed;
    }

    // 兼容旧调用别名
    spawnPlateBurst(x, y, radius) {
      this.spawnPlateShatter(x, y, radius);
    }

    // 真实陶瓷盘碎裂特效：瞬时裂纹闪光 + 26片不规则瓷片抛洒翻滚 + 轻烟与金星
    spawnPlateShatter(x, y, radius) {
      // 1. 瞬时裂纹闪光
      const cracks = [];
      const crackCount = 6;
      for (let i = 0; i < crackCount; i++) {
        const baseAng = (Math.PI * 2 * i) / crackCount + (Math.random() - 0.5) * 0.45;
        const pts = [{ x: (Math.random() - 0.5) * radius * 0.08, y: (Math.random() - 0.5) * radius * 0.08 }];
        const segs = 3 + Math.floor(Math.random() * 2);
        for (let s = 1; s <= segs; s++) {
          const frac = s / segs;
          const jitterAng = baseAng + (Math.random() - 0.5) * 0.28;
          const len = radius * (0.22 + frac * 0.74);
          pts.push({
            x: Math.cos(jitterAng) * len,
            y: Math.sin(jitterAng) * len,
          });
        }
        cracks.push(pts);
      }
      this.flashes.push({ x, y, radius, life: 0.13, maxLife: 0.13, cracks });

      // 2. 10 片外缘带描金弧边的陶瓷盘边碎片
      const rimFills = ["#fffdf7", "#f5e8d1", "#e9d5b4"];
      const rimCount = 10;
      for (let i = 0; i < rimCount; i++) {
        const ang = (Math.PI * 2 * i) / rimCount + (Math.random() - 0.5) * 0.26;
        const dist = radius * (0.64 + Math.random() * 0.24);
        const w = radius * (0.24 + Math.random() * 0.09);
        const h = radius * (0.15 + Math.random() * 0.09);
        const pts = [
          { x: -w * 0.55, y: -h * 0.5 },
          { x: w * 0.55, y: -h * 0.45 },
          { x: w * (0.28 + Math.random() * 0.2), y: h * 0.52 },
          { x: (Math.random() - 0.5) * w * 0.24, y: h * (0.62 + Math.random() * 0.16) },
          { x: -w * (0.3 + Math.random() * 0.2), y: h * 0.44 },
        ];
        const speed = 115 + Math.random() * 115;
        const maxLife = 0.54 + Math.random() * 0.24;
        this.shards.push({
          x: x + Math.cos(ang) * dist,
          y: y + Math.sin(ang) * dist,
          vx: Math.cos(ang) * speed + (Math.random() - 0.5) * 60,
          vy: Math.sin(ang) * speed * 0.7 - (85 + Math.random() * 145),
          rot: ang + Math.PI * 0.5 + (Math.random() - 0.5) * 0.5,
          vRot: (Math.random() < 0.5 ? -1 : 1) * (6 + Math.random() * 10),
          flipPhase: Math.random() * Math.PI * 2,
          flipSpeed: 7 + Math.random() * 9,
          pts,
          isRim: true,
          fill: rimFills[i % rimFills.length],
          rimColor: "#c7a272",
          life: maxLife,
          maxLife,
        });
      }

      // 3. 16 片盘心不规则多边形瓷片
      const bodyFills = ["#fffef9", "#f8eedb", "#ebd7b7", "#dbc29c"];
      const bodyCount = 16;
      for (let i = 0; i < bodyCount; i++) {
        const ang = Math.random() * Math.PI * 2;
        const dist = radius * (0.08 + Math.random() * 0.52);
        const verts = 3 + Math.floor(Math.random() * 3); // 3, 4 或 5 边形
        const vAngles = [];
        for (let v = 0; v < verts; v++) {
          vAngles.push((Math.PI * 2 * v) / verts + (Math.random() - 0.5) * (Math.PI * 0.7 / verts));
        }
        vAngles.sort((a, b) => a - b);
        const pts = vAngles.map((va) => {
          const vr = radius * (0.11 + Math.random() * 0.16);
          return { x: Math.cos(va) * vr, y: Math.sin(va) * vr };
        });
        const speed = 65 + Math.random() * 115;
        const maxLife = 0.54 + Math.random() * 0.24;
        this.shards.push({
          x: x + Math.cos(ang) * dist,
          y: y + Math.sin(ang) * dist,
          vx: Math.cos(ang) * speed + (Math.random() - 0.5) * 60,
          vy: Math.sin(ang) * speed * 0.7 - (85 + Math.random() * 145),
          rot: Math.random() * Math.PI * 2,
          vRot: (Math.random() < 0.5 ? -1 : 1) * (6 + Math.random() * 10),
          flipPhase: Math.random() * Math.PI * 2,
          flipSpeed: 7 + Math.random() * 9,
          pts,
          isRim: false,
          fill: bodyFills[i % bodyFills.length],
          rimColor: "#c7a272",
          life: maxLife,
          maxLife,
        });
      }

      // 4. 轻量瓷粉白雾（烘托清脆碎裂，不遮挡瓷片）
      for (let i = 0; i < 6; i++) {
        const ang = (Math.PI * 2 * i) / 6 + (Math.random() - 0.5) * 0.4;
        const dist = radius * (0.2 + Math.random() * 0.35);
        const speed = 45 + Math.random() * 65;
        const maxLife = 0.26 + Math.random() * 0.1;
        this.clouds.push({
          x: x + Math.cos(ang) * dist,
          y: y + Math.sin(ang) * dist,
          vx: Math.cos(ang) * speed,
          vy: Math.sin(ang) * speed,
          startR: radius * (0.14 + Math.random() * 0.08),
          currR: radius * 0.16,
          life: maxLife,
          maxLife,
          color: i % 2 === 0 ? "#fffdf7" : "#f7efe0",
        });
      }

      // 5. 7 颗金色四角星闪烁
      const starColors = ["#ffe86b", "#fff5c2", "#ffbf47"];
      for (let i = 0; i < 7; i++) {
        const ang = (Math.PI * 2 * i) / 7 + Math.random() * 0.3;
        const speed = 115 + Math.random() * 135;
        const maxLife = 0.38 + Math.random() * 0.2;
        this.particles.push({
          x: x + Math.cos(ang) * radius * 0.32,
          y: y + Math.sin(ang) * radius * 0.32,
          vx: Math.cos(ang) * speed,
          vy: Math.sin(ang) * speed - 50,
          r: 5.5 + Math.random() * 4.5,
          rot: Math.random() * Math.PI,
          vRot: (Math.random() - 0.5) * 9,
          color: starColors[i % starColors.length],
          life: maxLife,
          maxLife,
        });
      }
    }

    applyBounce() {
      this.activePlates.forEach((p) => {
        if (p.removing) return;
        p.vy = -210 - Math.random() * 130;
        p.vx = (Math.random() - 0.5) * 160;
        p.wobbleAmp = 0.85;
        p.wobblePhase = 0;
        p.popHighlight = 1;
        p.items.forEach((it) => {
          it.jiggle = 0.8;
        });
      });
    }

    render(ctx, imgMap, hoveredItemUid, timeSec) {
      ctx.clearRect(0, 0, this.width, this.height);
      ctx.save();
      if (this.camShakeAmp > 0.08) {
        ctx.translate(this.camShakeX, this.camShakeY);
      }

      // 1. 盘底接触阴影
      for (let i = 0; i < this.activePlates.length; i++) {
        const p = this.activePlates[i];
        const baseScale = p.removing ? 1 + p.removeProgress * 0.06 : 1;
        const alpha = p.removing ? Math.max(0, 1 - p.removeProgress) : 1;
        ctx.save();
        ctx.globalAlpha = alpha * 0.3;
        ctx.fillStyle = "#3c1c0f";
        ctx.beginPath();
        ctx.ellipse(
          p.x + p.shakeX + 2,
          p.y + p.shakeY + 8,
          p.radius * baseScale * p.scaleX * 0.99,
          p.radius * baseScale * p.scaleY * 0.95,
          0,
          0,
          Math.PI * 2
        );
        ctx.fill();
        ctx.restore();
      }

      // 2. 绘制陶瓷盘与盘内食材
      const plateImg = imgMap && imgMap.__plate;
      const hasPlateImg = plateImg && plateImg.complete && plateImg.naturalWidth > 0;

      for (let i = 0; i < this.activePlates.length; i++) {
        const p = this.activePlates[i];
        const baseScale = p.removing ? 1 + p.removeProgress * 0.06 : 1;
        const alpha = p.removing ? Math.max(0, 1 - p.removeProgress) : 1;

        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.translate(p.x + p.shakeX, p.y + p.shakeY);
        ctx.scale(baseScale * p.scaleX, baseScale * p.scaleY);

        const r = p.radius;
        if (hasPlateImg) {
          const d = r * 2.12;
          ctx.drawImage(plateImg, -d / 2, -d / 2, d, d);
          if (p.popHighlight > 0.25) {
            ctx.beginPath();
            ctx.arc(0, 0, r * 0.98, 0, Math.PI * 2);
            ctx.strokeStyle = `rgba(255, 206, 86, ${p.popHighlight * 0.65})`;
            ctx.lineWidth = 3;
            ctx.stroke();
          }
        } else {
          // 温润厚涂瓷盘：外缘立体厚度 + 暖象牙釉面 + 双层描金浅边 + 柔光弧
          ctx.beginPath();
          ctx.arc(0, 2.5, r, 0, Math.PI * 2);
          ctx.fillStyle = "#b5916a";
          ctx.fill();

          ctx.beginPath();
          ctx.arc(0, 0, r, 0, Math.PI * 2);
          const outerGrad = ctx.createRadialGradient(-r * 0.26, -r * 0.28, r * 0.16, 0, 0, r);
          outerGrad.addColorStop(0, "#fffef9");
          outerGrad.addColorStop(0.62, "#f8edda");
          outerGrad.addColorStop(0.86, "#e6d2b3");
          outerGrad.addColorStop(1, "#c7ab84");
          ctx.fillStyle = outerGrad;
          ctx.fill();
          ctx.lineWidth = 2.8;
          ctx.strokeStyle = p.popHighlight > 0.25 ? "#ffbe4f" : "#6d4a2d";
          ctx.stroke();

          ctx.beginPath();
          ctx.arc(0, 0, r * 0.81, 0, Math.PI * 2);
          const innerGrad = ctx.createRadialGradient(-r * 0.2, -r * 0.22, r * 0.08, 0, 0, r * 0.81);
          innerGrad.addColorStop(0, "#fffdf8");
          innerGrad.addColorStop(0.75, "#f5ead6");
          innerGrad.addColorStop(0.95, "#e0caa8");
          innerGrad.addColorStop(1, "#d1b58f");
          ctx.fillStyle = innerGrad;
          ctx.fill();
          ctx.lineWidth = 1.6;
          ctx.strokeStyle = "rgba(130, 92, 58, 0.42)";
          ctx.stroke();

          ctx.beginPath();
          ctx.arc(0, 0, r * 0.77, 0, Math.PI * 2);
          ctx.lineWidth = 0.9;
          ctx.strokeStyle = "rgba(255, 255, 255, 0.65)";
          ctx.stroke();

          ctx.beginPath();
          ctx.arc(0, 0, r * 0.9, -Math.PI * 0.85, -Math.PI * 0.25);
          ctx.strokeStyle = "rgba(255, 255, 255, 0.8)";
          ctx.lineWidth = 2.5;
          ctx.lineCap = "round";
          ctx.stroke();
        }

        // 绘制盘内食材（带点击颤动与柔和接触阴影）
        for (let j = 0; j < p.items.length; j++) {
          const it = p.items[j];
          const img = imgMap[it.typeId];
          if (!img || !img.complete) continue;
          const isHover = it.uid === hoveredItemUid;
          const jig = it.jiggle || 0;
          const jigRot = jig > 0 ? Math.sin(timeSec * 52 + j * 1.9) * 0.14 * jig : 0;
          const jigScale = jig > 0 ? 1 + Math.sin(timeSec * 46 + j) * 0.08 * jig : 1;
          const lift = isHover ? -4 + Math.sin(timeSec * 12) * 1.2 : 0;
          const drawSize = it.size * (isHover ? 1.1 : 1) * jigScale;

          ctx.save();
          ctx.translate(it.dx || 0, (it.dy || 0) + lift);
          ctx.rotate((it.rot || 0) + jigRot);
          if (isHover) {
            ctx.shadowColor = "rgba(255, 214, 70, 0.92)";
            ctx.shadowBlur = 13;
          } else {
            ctx.shadowColor = "rgba(65, 32, 14, 0.34)";
            ctx.shadowBlur = 6;
            ctx.shadowOffsetX = 1;
            ctx.shadowOffsetY = 3;
          }
          ctx.drawImage(img, -drawSize / 2, -drawSize / 2, drawSize, drawSize);
          ctx.restore();
        }

        ctx.restore();
      }

      // 3. 轻量瓷粉雾团
      for (let i = 0; i < this.clouds.length; i++) {
        const c = this.clouds[i];
        const t = c.life / c.maxLife;
        ctx.save();
        ctx.globalAlpha = Math.max(0, t * t * 0.48);
        ctx.fillStyle = c.color;
        ctx.beginPath();
        ctx.arc(c.x, c.y, c.currR, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // 4. 瞬时碎裂闪光与放射裂纹
      for (let i = 0; i < this.flashes.length; i++) {
        const fl = this.flashes[i];
        const t = fl.life / fl.maxLife;
        ctx.save();
        ctx.translate(fl.x, fl.y);
        const grad = ctx.createRadialGradient(0, 0, fl.radius * 0.05, 0, 0, fl.radius * 1.1);
        grad.addColorStop(0, `rgba(255, 252, 232, ${0.88 * t})`);
        grad.addColorStop(0.55, `rgba(255, 232, 168, ${0.42 * t})`);
        grad.addColorStop(1, "rgba(255, 232, 168, 0)");
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(0, 0, fl.radius * 1.1, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = `rgba(90, 53, 25, ${0.9 * t})`;
        ctx.lineWidth = 2.2;
        ctx.lineJoin = "round";
        ctx.lineCap = "round";
        for (let c = 0; c < fl.cracks.length; c++) {
          const pts = fl.cracks[c];
          if (pts.length < 2) continue;
          ctx.beginPath();
          ctx.moveTo(pts[0].x, pts[0].y);
          for (let k = 1; k < pts.length; k++) {
            ctx.lineTo(pts[k].x, pts[k].y);
          }
          ctx.stroke();
        }
        ctx.restore();
      }

      // 5. 陶瓷碎片（置于餐盘上层，呈真实崩裂飞散翻滚效果）
      for (let i = 0; i < this.shards.length; i++) {
        const s = this.shards[i];
        const t = s.life / s.maxLife;
        const alpha = t < 0.32 ? Math.max(0, t / 0.32) : 1;
        const sc = 0.68 + 0.32 * Math.min(1, t * 2.2);
        const flipY = 0.45 + 0.55 * Math.abs(Math.cos(s.flipPhase));
        const pts = s.pts;

        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.translate(s.x, s.y);
        ctx.rotate(s.rot);
        ctx.scale(sc, sc * flipY);

        // 轻量投影轮廓
        ctx.beginPath();
        ctx.moveTo(pts[0].x + 2, pts[0].y + 2.5);
        for (let k = 1; k < pts.length; k++) ctx.lineTo(pts[k].x + 2, pts[k].y + 2.5);
        ctx.closePath();
        ctx.fillStyle = "rgba(58, 28, 12, 0.24)";
        ctx.fill();

        // 瓷片主体填充
        ctx.beginPath();
        ctx.moveTo(pts[0].x, pts[0].y);
        for (let k = 1; k < pts.length; k++) ctx.lineTo(pts[k].x, pts[k].y);
        ctx.closePath();
        ctx.fillStyle = s.fill;
        ctx.fill();

        // 外缘盘边金棕色釉边与高光
        if (s.isRim) {
          ctx.beginPath();
          ctx.moveTo(pts[0].x, pts[0].y);
          ctx.lineTo(pts[1].x, pts[1].y);
          ctx.strokeStyle = s.rimColor;
          ctx.lineWidth = 2.6;
          ctx.lineCap = "round";
          ctx.stroke();

          ctx.beginPath();
          ctx.moveTo(pts[0].x * 0.85, pts[0].y * 0.55);
          ctx.lineTo(pts[1].x * 0.85, pts[1].y * 0.55);
          ctx.strokeStyle = "rgba(255, 255, 255, 0.75)";
          ctx.lineWidth = 1.2;
          ctx.stroke();
        }

        // 断裂边缘深棕描边
        ctx.beginPath();
        ctx.moveTo(pts[0].x, pts[0].y);
        for (let k = 1; k < pts.length; k++) ctx.lineTo(pts[k].x, pts[k].y);
        ctx.closePath();
        ctx.strokeStyle = "#6e4a2d";
        ctx.lineWidth = 1.5;
        ctx.lineJoin = "round";
        ctx.stroke();

        ctx.restore();
      }

      // 6. 金色四角星闪光
      for (let i = 0; i < this.particles.length; i++) {
        const pt = this.particles[i];
        ctx.save();
        ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
        ctx.fillStyle = pt.color;
        drawStar(ctx, pt.x, pt.y, pt.r, pt.r * 0.38, pt.rot);
        ctx.restore();
      }

      ctx.restore();
    }
  }

  ns.PlatePhysics = PlatePhysics;
})(window);
