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

    // 点击食材时的弹性抖动 + 盘内剩余食材颤动 + 邻盘连锁轻微震荡
    triggerClickFeedback(plate) {
      if (!plate) return;
      plate.wobbleAmp = 1.0;
      plate.wobblePhase = 0;
      plate.popHighlight = 1.0;
      plate.vy += 58;
      plate.items.forEach((it) => {
        it.jiggle = 1.0;
      });

      const reach = plate.radius * 2.35;
      for (let i = 0; i < this.activePlates.length; i++) {
        const other = this.activePlates[i];
        if (other === plate || other.removing) continue;
        const dx = other.x - plate.x;
        const dy = other.y - plate.y;
        const dist = Math.hypot(dx, dy);
        if (dist > 0.01 && dist < reach) {
          other.wobbleAmp = Math.max(other.wobbleAmp, 0.36);
          other.wobblePhase = Math.random() * Math.PI * 0.5;
          const push = (1 - dist / reach) * 42;
          other.vx += (dx / dist) * push;
          other.vy += (dy / dist) * push * 0.45;
          other.items.forEach((it) => {
            it.jiggle = Math.max(it.jiggle || 0, 0.45);
          });
        }
      }
    }

    step(dtRaw) {
      const dt = Math.min(0.033, Math.max(0.001, dtRaw));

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
          p.removeProgress += dt * 5.2;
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
        this.spawnPlateBurst(plate.x, plate.y, plate.radius);
        if (typeof this.onPlateRemoved === "function") {
          this.onPlateRemoved(plate);
        }
      }
      // 关键优化：不调用 assignSlots，剩余食材锚定在原位置不乱跳，空出的瓷盘面直观提示即将清盘
      return removed;
    }

    // 蓬松奶油白云团 + 金色四角星消除特效（呼应参考视频）
    spawnPlateBurst(x, y, radius) {
      for (let i = 0; i < 11; i++) {
        const ang = (Math.PI * 2 * i) / 11 + (Math.random() - 0.5) * 0.35;
        const dist = radius * (0.28 + Math.random() * 0.42);
        const speed = 55 + Math.random() * 85;
        const maxLife = 0.46 + Math.random() * 0.2;
        this.clouds.push({
          x: x + Math.cos(ang) * dist,
          y: y + Math.sin(ang) * dist,
          vx: Math.cos(ang) * speed,
          vy: Math.sin(ang) * speed,
          startR: radius * (0.24 + Math.random() * 0.22),
          currR: radius * 0.28,
          life: maxLife,
          maxLife,
          color: i % 3 === 0 ? "#fffdf7" : "#f7efe0",
        });
      }
      // 中心一团主云朵
      this.clouds.push({
        x,
        y,
        vx: 0,
        vy: -12,
        startR: radius * 0.56,
        currR: radius * 0.52,
        life: 0.42,
        maxLife: 0.42,
        color: "#ffffff",
      });

      const starColors = ["#ffe86b", "#fff5c2", "#ffbf47"];
      for (let i = 0; i < 8; i++) {
        const ang = (Math.PI * 2 * i) / 8 + Math.random() * 0.3;
        const speed = 110 + Math.random() * 140;
        const maxLife = 0.42 + Math.random() * 0.2;
        this.particles.push({
          x: x + Math.cos(ang) * radius * 0.38,
          y: y + Math.sin(ang) * radius * 0.38,
          vx: Math.cos(ang) * speed,
          vy: Math.sin(ang) * speed - 45,
          r: 6 + Math.random() * 5,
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

      // 1. 盘底接触阴影
      for (let i = 0; i < this.activePlates.length; i++) {
        const p = this.activePlates[i];
        const baseScale = p.removing ? Math.max(0.01, 1 - p.removeProgress * 0.72) : 1;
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
        const baseScale = p.removing ? Math.max(0.01, 1 - p.removeProgress * 0.65) : 1;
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

      // 3. 蓬松白云团消失特效
      for (let i = 0; i < this.clouds.length; i++) {
        const c = this.clouds[i];
        const t = c.life / c.maxLife;
        ctx.save();
        ctx.globalAlpha = Math.max(0, t * t * 0.92);
        ctx.fillStyle = c.color;
        ctx.shadowColor = "rgba(180, 140, 110, 0.25)";
        ctx.shadowBlur = 8;
        ctx.beginPath();
        ctx.arc(c.x, c.y, c.currR, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // 4. 金色四角星闪光
      for (let i = 0; i < this.particles.length; i++) {
        const pt = this.particles[i];
        ctx.save();
        ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
        ctx.fillStyle = pt.color;
        drawStar(ctx, pt.x, pt.y, pt.r, pt.r * 0.38, pt.rot);
        ctx.restore();
      }
    }
  }

  ns.PlatePhysics = PlatePhysics;
})(window);
