// Collision warning & sensor UI manager.
// Exposes window.CollisionWarnUI.
(function (global) {
  "use strict";

  function CollisionWarnUI(alertListId, sensorGridId) {
    this.alertList = document.getElementById(alertListId);
    this.sensorGrid = document.getElementById(sensorGridId);
    this.maxAlerts = 10;
  }

  CollisionWarnUI.prototype.addWarning = function (warning) {
    const empty = this.alertList.querySelector(".empty");
    if (empty) empty.remove();

    const div = document.createElement("div");
    div.className = "alert-item " + (warning.severity || "medium");

    const direction = (warning.direction || "unknown").toUpperCase();
    const message = warning.message || "Collision risk detected";
    const time = new Date(warning.timestamp || Date.now()).toLocaleTimeString();

    div.innerHTML =
      "<strong>" + direction + "</strong> — " + message +
      "<small>" + time + "</small>";

    this.alertList.prepend(div);

    while (this.alertList.children.length > this.maxAlerts) {
      this.alertList.lastChild.remove();
    }
  };

  CollisionWarnUI.prototype.updateSensor = function (direction, distance, speed) {
    const card = this.sensorGrid.querySelector('[data-dir="' + direction + '"]');
    if (!card) return;

    const distEl = card.querySelector(".dist");
    const spdEl = card.querySelector(".spd");

    distEl.textContent = Math.round(distance) + " m";
    spdEl.textContent = Math.round(speed) + " km/h";

    if (distance < 50) {
      distEl.style.color = "#ef4444";
      card.classList.add("alert");
    } else if (distance < 150) {
      distEl.style.color = "#f59e0b";
      card.classList.remove("alert");
    } else {
      distEl.style.color = "#e0e6f0";
      card.classList.remove("alert");
    }
  };

  global.CollisionWarnUI = CollisionWarnUI;
})(window);
