// Dashboard main controller: WebSocket + animation + UI.
(function () {
  "use strict";

  const wsStatus = document.getElementById("ws-status");
  const junctionIdEl = document.getElementById("junction-id");
  const clientCountEl = document.getElementById("client-count");

  let animator = null;
  let warnUI = null;
  let ws = null;
  let reconnectTimer = null;

  function init() {
    animator = new window.VehicleAnimator("junction-canvas");
    animator.start();

    warnUI = new window.CollisionWarnUI("alert-list", "sensor-grid");

    connectWebSocket();
  }

  function connectWebSocket() {
    const protocol = location.protocol === "https:" ? "wss:" : "ws:";
    const url = protocol + "//" + location.host + "/ws";

    ws = new WebSocket(url);

    ws.onopen = function () {
      wsStatus.textContent = "Connected";
      wsStatus.className = "badge online";
      console.log("[WS] Connected to", url);
    };

    ws.onclose = function () {
      wsStatus.textContent = "Disconnected";
      wsStatus.className = "badge offline";
      console.log("[WS] Disconnected. Reconnecting in 3s...");
      if (reconnectTimer) clearTimeout(reconnectTimer);
      reconnectTimer = setTimeout(connectWebSocket, 3000);
    };

    ws.onerror = function (err) {
      console.error("[WS] Error:", err);
    };

    ws.onmessage = function (event) {
      let data;
      try {
        data = JSON.parse(event.data);
      } catch (e) {
        console.warn("[WS] Invalid JSON:", event.data);
        return;
      }
      handleMessage(data);
    };
  }

  function handleMessage(data) {
    if (!data || !data.type) return;

    if (data.type === "hello") {
      console.log("[WS] Server says:", data.message);
      return;
    }

    if (data.type === "sensor") {
      junctionIdEl.textContent = "Junction: " + data.junctionId;

      if (typeof data.distance === "number" && typeof data.speed === "number") {
        warnUI.updateSensor(data.direction, data.distance, data.speed);

        if (data.distance < 250 && data.speed > 5) {
          animator.spawnVehicle(data.direction, data.speed);
        }
      }
      return;
    }

    if (data.type === "collision_warning") {
      warnUI.addWarning(data);
      console.warn("[ALERT]", data.severity, data.message);
      return;
    }
  }

  // Optional demo simulation (uncomment to test without ESP32)
  function startSimulation() {
    const directions = ["north", "south", "east", "west"];
    setInterval(function () {
      const dir = directions[Math.floor(Math.random() * 4)];
      const dist = Math.random() * 200 + 5;
      const spd = Math.random() * 70 + 5;

      handleMessage({
        type: "sensor",
        junctionId: "J-001",
        direction: dir,
        distance: dist,
        speed: spd,
        timestamp: Date.now(),
      });
    }, 1500);
  }

  init();

  // Uncomment this line to run a demo without an ESP32:
  // startSimulation();
})();
