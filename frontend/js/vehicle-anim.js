// Canvas-based junction & vehicle animation engine.
// Exposes window.VehicleAnimator.
(function (global) {
  "use strict";

  const DIRECTION_COLORS = {
    north: "#3b82f6",
    south: "#ef4444",
    east: "#22c55e",
    west: "#f59e0b",
  };

  function VehicleAnimator(canvasId) {
    this.canvas = document.getElementById(canvasId);
    this.ctx = this.canvas.getContext("2d");
    this.cx = this.canvas.width / 2;
    this.cy = this.canvas.height / 2;
    this.roadWidth = 100;
    this.vehicles = [];
    this.running = false;
    this.lastFrame = performance.now();
  }

  VehicleAnimator.prototype.start = function () {
    if (this.running) return;
    this.running = true;
    this.lastFrame = performance.now();
    requestAnimationFrame(this.loop.bind(this));
  };

  VehicleAnimator.prototype.stop = function () {
    this.running = false;
  };

  VehicleAnimator.prototype.spawnVehicle = function (direction, speed, color) {
    if (!DIRECTION_COLORS[direction]) return;

    const normalizedSpeed = Math.max(0.0015, Math.min(0.012, speed / 6000));

    this.vehicles.push({
      direction: direction,
      progress: 0,
      speed: normalizedSpeed,
      color: color || DIRECTION_COLORS[direction],
      active: true,
      id: Math.random().toString(36).slice(2, 9),
    });
  };

  VehicleAnimator.prototype.drawRoad = function () {
    const ctx = this.ctx;
    const w = this.canvas.width;
    const h = this.canvas.height;
    const { cx, cy, roadWidth } = this;

    // Dark background
    ctx.fillStyle = "#070b14";
    ctx.fillRect(0, 0, w, h);

    // Cross roads
    ctx.fillStyle = "#161f2e";
    ctx.fillRect(cx - roadWidth / 2, 0, roadWidth, h);
    ctx.fillRect(0, cy - roadWidth / 2, w, roadWidth);

    // Road edge lines
    ctx.strokeStyle = "#2d3a4f";
    ctx.lineWidth = 2;
    ctx.beginPath();

    // Vertical road edges
    ctx.moveTo(cx - roadWidth / 2, 0);
    ctx.lineTo(cx - roadWidth / 2, cy - roadWidth / 2);
    ctx.moveTo(cx - roadWidth / 2, cy + roadWidth / 2);
    ctx.lineTo(cx - roadWidth / 2, h);

    ctx.moveTo(cx + roadWidth / 2, 0);
    ctx.lineTo(cx + roadWidth / 2, cy - roadWidth / 2);
    ctx.moveTo(cx + roadWidth / 2, cy + roadWidth / 2);
    ctx.lineTo(cx + roadWidth / 2, h);

    // Horizontal road edges
    ctx.moveTo(0, cy - roadWidth / 2);
    ctx.lineTo(cx - roadWidth / 2, cy - roadWidth / 2);
    ctx.moveTo(cx + roadWidth / 2, cy - roadWidth / 2);
    ctx.lineTo(w, cy - roadWidth / 2);

    ctx.moveTo(0, cy + roadWidth / 2);
    ctx.lineTo(cx - roadWidth / 2, cy + roadWidth / 2);
    ctx.moveTo(cx + roadWidth / 2, cy + roadWidth / 2);
    ctx.lineTo(w, cy + roadWidth / 2);

    ctx.stroke();

    // Center dashed lines
    ctx.strokeStyle = "#3b4a5f";
    ctx.setLineDash([14, 14]);
    ctx.lineWidth = 2;
    ctx.beginPath();

    ctx.moveTo(cx, 0);
    ctx.lineTo(cx, cy - roadWidth / 2);
    ctx.moveTo(cx, cy + roadWidth / 2);
    ctx.lineTo(cx, h);

    ctx.moveTo(0, cy);
    ctx.lineTo(cx - roadWidth / 2, cy);
    ctx.moveTo(cx + roadWidth / 2, cy);
    ctx.lineTo(w, cy);

    ctx.stroke();
    ctx.setLineDash([]);

    // Junction center marker
    ctx.beginPath();
    ctx.arc(cx, cy, 10, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(239, 68, 68, 0.9)";
    ctx.fill();

    // Junction glow
    const gradient = ctx.createRadialGradient(cx, cy, 0, cx, cy, 80);
    gradient.addColorStop(0, "rgba(239, 68, 68, 0.15)");
    gradient.addColorStop(1, "rgba(239, 68, 68, 0)");
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.arc(cx, cy, 80, 0, Math.PI * 2);
    ctx.fill();
  };

  VehicleAnimator.prototype.drawVehicle = function (v) {
    const ctx = this.ctx;
    const { cx, cy, roadWidth } = this;
    const p = v.progress;
    const w = this.canvas.width;
    const h = this.canvas.height;

    let x, y, vw, vh;

    if (v.direction === "north") {
      x = cx - roadWidth / 4 - 12;
      y = -40 + p * (cy - 40);
      vw = 24;
      vh = 42;
    } else if (v.direction === "south") {
      x = cx + roadWidth / 4 - 12;
      y = h + 40 - p * (h + 40 - cy);
      vw = 24;
      vh = 42;
    } else if (v.direction === "east") {
      x = -40 + p * (cx - 40);
      y = cy + roadWidth / 4 - 12;
      vw = 42;
      vh = 24;
    } else {
      x = w + 40 - p * (w + 40 - cx);
      y = cy - roadWidth / 4 - 12;
      vw = 42;
      vh = 24;
    }

    // Glow
    ctx.shadowColor = v.color;
    ctx.shadowBlur = 18;

    // Body
    ctx.fillStyle = v.color;
    ctx.beginPath();
    ctx.roundRect(x, y, vw, vh, 6);
    ctx.fill();
    ctx.shadowBlur = 0;

    // Windshield
    ctx.fillStyle = "#0a0e17";
    if (v.direction === "north" || v.direction === "south") {
      ctx.fillRect(x + 4, y + 10, vw - 8, 10);
      ctx.fillRect(x + 4, y + vh - 16, vw - 8, 6);
    } else {
      ctx.fillRect(x + 10, y + 4, 10, vh - 8);
      ctx.fillRect(x + vw - 16, y + 4, 6, vh - 8);
    }
  };

  VehicleAnimator.prototype.loop = function (now) {
    if (!this.running) return;

    const dt = Math.min(now - this.lastFrame, 50) / 16.67;
    this.lastFrame = now;

    this.drawRoad();

    const survivors = [];
    for (let i = 0; i < this.vehicles.length; i++) {
      const v = this.vehicles[i];
      v.progress += v.speed * dt;
      if (v.progress < 1.25) {
        this.drawVehicle(v);
        survivors.push(v);
      }
    }
    this.vehicles = survivors;

    requestAnimationFrame(this.loop.bind(this));
  };

  global.VehicleAnimator = VehicleAnimator;
})(window);
