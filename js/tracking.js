/* ==========================================
   TRACKING ROBOT - ROS 2 REAL-TIME
   Pengguna hanya melihat status robot. Urusan ROS berjalan
   otomatis di belakang layar. Tim bisa membuka panel teknis
   lewat tracking.html?debug=1
   ========================================== */

(function () {
  "use strict";

  function $(id) { return document.getElementById(id); }

  var debug = /[?&]debug=1/.test(window.location.search);
  if (debug) document.body.classList.add("is-debug");

  var req = AMR.store.get("request");
  var p = req && AMR.findProduct(req.productId);

  var empty = $("trackingEmpty");
  var box = $("trackingBox");

  if (!p) { empty.hidden = false; return; }
  box.hidden = false;

  var shelf = p.shelf;
  $("trkProduct").textContent = p.name;
  $("trkDest").textContent = "Rak " + shelf;
  $("trkStepGo").textContent = "Menuju Rak " + shelf;

  var connectBtn = $("connectRosBtn");
  var newBtn = $("newBtn");
  var robotDot = $("robotDot");
  var layout = document.querySelector(".store-layout");
  var steps = document.querySelectorAll("#trkSteps .progress__step");

  var ros = null;
  var poseTopic = null;
  var navTopic = null;
  var retryTimer = null;
  var connected = false;
  var poseReceived = false;
  var navState = null;
  var markerLive = false;   // true jika marker mengikuti posisi nyata (peta sudah dikalibrasi)
  var arrived = false;

  /* ---------- Tandai rak tujuan di denah ---------- */
  var targetLabel = null;
  Array.prototype.forEach.call(document.querySelectorAll(".rack-label"), function (l) {
    if (l.textContent.trim() === shelf) targetLabel = l;
  });
  if (targetLabel) {
    targetLabel.classList.add("is-target");
    var bar = targetLabel.parentElement.querySelector(".rack-bar");
    if (bar) bar.classList.add(targetLabel.classList.contains("label-left") ? "rack-bar--target-left" : "rack-bar--target-right");
  } else {
    var note = $("mapNote");
    note.textContent = "Rak " + shelf + " belum digambar di denah. Robot tetap akan menuju lokasinya.";
    note.hidden = false;
  }

  /* ---------- Status yang dilihat pengguna ---------- */
  var NAV_TEXT = {
    1: { status: "Tujuan diterima", message: "Robot menerima tujuan ke Rak " + shelf + " dan segera bergerak.", step: 1 },
    2: { status: "Robot menuju Rak " + shelf, message: "Robot sedang bergerak. Ikuti robot menuju lokasi produkmu.", step: 1 },
    3: { status: "Membatalkan", message: "Perjalanan robot sedang dibatalkan.", step: 1 },
    4: { status: "Robot sudah sampai", message: "Robot tiba di Rak " + shelf + ". Produkmu ada di sekitar sini.", step: 2, done: true },
    5: { status: "Dibatalkan", message: "Perjalanan robot dibatalkan.", step: 1, warn: true },
    6: { status: "Gagal mencapai tujuan", message: "Robot belum bisa sampai ke tujuan. Silakan hubungi petugas toko.", step: 1, warn: true }
  };

  function setSteps(active, allDone) {
    Array.prototype.forEach.call(steps, function (li, i) {
      li.classList.toggle("is-done", allDone ? i <= active : i < active);
      li.classList.toggle("is-active", !allDone && i === active);
    });
  }

  function setBadge(text, warn) {
    var b = $("trkStatus");
    b.textContent = text;
    b.classList.toggle("badge--yellow", !!warn);
    b.classList.toggle("badge--green", !warn);
  }

  function updateStatus() {
    var wasArrived = arrived;
    arrived = !!(navState && navState.done);

    if (navState) {
      setBadge(navState.status, navState.warn);
      $("trkMessage").textContent = navState.message;
      setSteps(navState.step, navState.done);
    } else if (connected && poseReceived) {
      setBadge("Robot siap", false);
      $("trkMessage").textContent = "Robot aktif dan menunggu giliran bergerak.";
      setSteps(0, false);
    } else if (connected) {
      setBadge("Menunggu robot", false);
      $("trkMessage").textContent = "Robot sedang bersiap.";
      setSteps(0, false);
    } else {
      setBadge("Menunggu robot", false);
      $("trkMessage").textContent = "Menyambungkan ke robot. Halaman ini akan terus mencoba otomatis.";
      setSteps(0, false);
    }

    // Peta belum dikalibrasi: saat Nav2 bilang sudah sampai, tempatkan robot di rak tujuan
    if (arrived && !markerLive) placeAtTarget();
    if (wasArrived && !arrived && !markerLive) resetMarker();
  }

  /* ---------- Marker robot di denah ---------- */
  function resetMarker() {
    robotDot.style.left = "";
    robotDot.style.top = "";
    robotDot.style.bottom = "";
    robotDot.style.transform = "";
  }

  function placeAtTarget() {
    if (!targetLabel || !layout) return;
    var lr = layout.getBoundingClientRect();
    var r = targetLabel.getBoundingClientRect();
    var x = targetLabel.classList.contains("label-left") ? r.left - 24 : r.right + 24;
    var cx = Math.max(18, Math.min(lr.width - 18, x - lr.left));
    var cy = r.top + r.height / 2 - lr.top;
    robotDot.style.left = cx + "px";
    robotDot.style.top = cy + "px";
    robotDot.style.bottom = "auto";
    robotDot.style.transform = "translate(-50%, -50%)";
  }
  window.addEventListener("resize", function () { if (arrived && !markerLive) placeAtTarget(); });

  // Ikuti posisi nyata jika batas koordinat denah sudah dikalibrasi (js/config.js: mapBounds).
  function updateRobotMarker(x, y) {
    var bounds = AMR_CONFIG.mapBounds;
    if (!robotDot || !bounds) return;

    var values = [bounds.minX, bounds.maxX, bounds.minY, bounds.maxY];
    if (!values.every(Number.isFinite)) return;
    if (bounds.maxX <= bounds.minX || bounds.maxY <= bounds.minY) return;

    var left = ((x - bounds.minX) / (bounds.maxX - bounds.minX)) * 100;
    var top = (1 - (y - bounds.minY) / (bounds.maxY - bounds.minY)) * 100;
    left = Math.max(0, Math.min(100, left));
    top = Math.max(0, Math.min(100, top));

    markerLive = true;
    robotDot.style.left = left + "%";
    robotDot.style.top = top + "%";
    robotDot.style.bottom = "auto";
    robotDot.style.transform = "translate(-50%, -50%)";
  }

  /* ---------- Sambungan ke ROS 2 (otomatis, di belakang layar) ---------- */
  function devStatus(text) { $("rosStatus").textContent = text; }

  function scheduleRetry() {
    if (retryTimer) return;
    retryTimer = setTimeout(function () { retryTimer = null; connectROS(); }, 5000);
  }

  function connectROS() {
    if (ros) return;

    if (typeof ROSLIB === "undefined") {
      console.warn("ROSLIB belum dimuat. Periksa tracking.html.");
      devStatus("ROSLIB tidak tersedia");
      updateStatus();
      scheduleRetry();
      return;
    }

    if (!AMR_CONFIG.rosbridgeUrl) {
      console.warn("rosbridgeUrl belum diisi di js/config.js");
      devStatus("URL belum diatur");
      updateStatus();
      return;
    }

    connectBtn.disabled = true;
    connectBtn.textContent = "Menghubungkan...";
    devStatus("Menghubungkan...");

    var conn;
    try {
      conn = new ROSLIB.Ros({ url: AMR_CONFIG.rosbridgeUrl });
    } catch (err) {
      // Contoh: halaman https tidak boleh membuka ws:// (mixed content)
      console.error("Gagal membuat koneksi ROS:", err);
      devStatus("Diblokir browser: " + (err && err.message ? err.message : err));
      connectBtn.disabled = false;
      connectBtn.textContent = "Coba Hubungkan Lagi";
      updateStatus();
      scheduleRetry();
      return;
    }
    ros = conn;

    conn.on("connection", function () {
      if (ros !== conn) return;
      connected = true;
      devStatus("Terhubung");
      connectBtn.textContent = "ROS Terhubung";

      poseTopic = new ROSLIB.Topic({
        ros: conn,
        name: AMR_CONFIG.poseTopic || "/amcl_pose",
        messageType: "geometry_msgs/msg/PoseWithCovarianceStamped"
      });

      poseTopic.subscribe(function (msg) {
        var pose = msg.pose.pose;
        var x = pose.position.x;
        var y = pose.position.y;

        poseReceived = true;
        $("trkPos").textContent = "X: " + x.toFixed(2) + " m | Y: " + y.toFixed(2) + " m";
        updateRobotMarker(x, y);
        updateStatus();
      });

      var statusTopicName = AMR_CONFIG.navStatusTopic || "/navigate_to_pose/_action/status";

      if (statusTopicName !== false) {
        navTopic = new ROSLIB.Topic({
          ros: conn,
          name: statusTopicName,
          messageType: "action_msgs/msg/GoalStatusArray"
        });

        navTopic.subscribe(function (msg) {
          if (!msg.status_list || msg.status_list.length === 0) return;

          var latest = msg.status_list[msg.status_list.length - 1];
          if (NAV_TEXT[latest.status]) {
            navState = NAV_TEXT[latest.status];
            updateStatus();
          }
        });
      }

      updateStatus();
    });

    conn.on("error", function (error) {
      if (ros !== conn) return;
      console.error("ROS error:", error);
      devStatus("Error koneksi");
    });

    conn.on("close", function () {
      if (ros !== conn) return;
      devStatus("Terputus");
      connectBtn.disabled = false;
      connectBtn.textContent = "Hubungkan ROS";

      ros = null;
      connected = false;
      poseReceived = false;
      navState = null;
      updateStatus();
      scheduleRetry();
    });
  }

  connectBtn.addEventListener("click", connectROS);

  newBtn.addEventListener("click", function () {
    if (retryTimer) clearTimeout(retryTimer);
    if (ros) ros.close();

    AMR.store.remove("request");
    AMR.store.remove("selected");

    window.location.href = "shop.html";
  });

  updateStatus();
  connectROS();   // otomatis, pengguna tidak perlu menekan apa pun
})();