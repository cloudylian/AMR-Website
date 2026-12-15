
/* ==========================================
   TRACKING ROBOT - ROS 2 REAL-TIME
   Tanpa simulasi pergerakan
   ========================================== */

(function () {
  "use strict";

  function $(id) {
    return document.getElementById(id);
  }

  var req = AMR.store.get("request");
  var p = req && AMR.findProduct(req.productId);

  var empty = $("trackingEmpty");
  var box = $("trackingBox");

  // Periksa permintaan produk
  if (!p) {
    empty.hidden = false;
    return;
  }

  box.hidden = false;

  // Tampilkan informasi produk
  $("trkProduct").textContent = p.name;
  $("trkDest").textContent = "Rak " + p.shelf;
  $("trkStatus").textContent = "Belum terhubung";
  $("trkPos").textContent = "Menunggu data robot";
  $("rosStatus").textContent = "Belum terhubung";
  $("trkMessage").textContent =
    "Hubungkan website dengan ROS 2 untuk melihat kondisi robot.";

  var connectBtn = $("connectRosBtn");
  var newBtn = $("newBtn");
  var robotDot = $("robotDot");

  var ros = null;
  var poseTopic = null;
  var navTopic = null;
  var poseReceived = false;
  var navState = null;

  // Posisi robot tidak ditampilkan pada denah
  // sebelum koordinat peta dikalibrasi.
  if (robotDot) {
    robotDot.style.display = "none";
  }

  function updateStatus() {
    if (navState) {
      $("trkStatus").textContent = navState.status;
      $("trkMessage").textContent = navState.message;
      return;
    }

    if (poseReceived) {
      $("trkStatus").textContent = "Robot aktif";
      $("trkMessage").textContent =
        "Koneksi ROS aktif. Data posisi robot diterima.";
    } else {
      $("trkStatus").textContent = "Menunggu data posisi";
      $("trkMessage").textContent =
        "ROS terhubung. Menunggu data lokalisasi robot.";
    }
  }

  // Opsional: tampilkan posisi robot pada denah
  // jika batas koordinat denah sudah dikalibrasi.
  function updateRobotMarker(x, y) {
    var bounds = AMR_CONFIG.mapBounds;

    if (!robotDot || !bounds) return;

    var values = [
      bounds.minX, bounds.maxX,
      bounds.minY, bounds.maxY
    ];

    if (!values.every(Number.isFinite)) return;

    if (
      bounds.maxX <= bounds.minX ||
      bounds.maxY <= bounds.minY
    ) return;

    var left =
      ((x - bounds.minX) /
      (bounds.maxX - bounds.minX)) * 100;

    var top =
      (1 - (y - bounds.minY) /
      (bounds.maxY - bounds.minY)) * 100;

    left = Math.max(0, Math.min(100, left));
    top = Math.max(0, Math.min(100, top));

    robotDot.style.display = "grid";
    robotDot.style.left = left + "%";
    robotDot.style.top = top + "%";
    robotDot.style.bottom = "auto";
    robotDot.style.transform = "translate(-50%, -50%)";
  }

  // Hubungkan ke ROS 2
  function connectROS() {
    if (ros) {
      return;
    }

    if (typeof ROSLIB === "undefined") {
      $("rosStatus").textContent = "ROSLIB tidak tersedia";
      $("trkStatus").textContent = "Gagal koneksi";
      $("trkMessage").textContent =
        "Library ROSLIB belum dimuat. Periksa tracking.html.";
      return;
    }

    if (!AMR_CONFIG.rosbridgeUrl) {
      $("rosStatus").textContent = "URL belum diatur";
      $("trkStatus").textContent = "Belum terhubung";
      $("trkMessage").textContent =
        "Isi rosbridgeUrl pada js/config.js terlebih dahulu.";
      return;
    }

    connectBtn.disabled = true;
    connectBtn.textContent = "Menghubungkan...";

    $("rosStatus").textContent = "Menghubungkan...";
    $("trkStatus").textContent = "Connecting";

    ros = new ROSLIB.Ros({
      url: AMR_CONFIG.rosbridgeUrl
    });

    // Koneksi berhasil
    ros.on("connection", function () {
      $("rosStatus").textContent = "Terhubung";
      connectBtn.textContent = "ROS Terhubung";

      // Subscribe posisi robot dari AMCL
      poseTopic = new ROSLIB.Topic({
        ros: ros,
        name: AMR_CONFIG.poseTopic || "/amcl_pose",
        messageType:
          "geometry_msgs/msg/PoseWithCovarianceStamped"
      });

      poseTopic.subscribe(function (msg) {
        var pose = msg.pose.pose;

        var x = pose.position.x;
        var y = pose.position.y;

        poseReceived = true;

        $("trkPos").textContent =
          "X: " + x.toFixed(2) +
          " m | Y: " + y.toFixed(2) + " m";

        updateRobotMarker(x, y);
        updateStatus();
      });

      // Subscribe status navigasi Nav2
      var statusTopicName =
        AMR_CONFIG.navStatusTopic ||
        "/navigate_to_pose/_action/status";

      if (statusTopicName !== false) {
        navTopic = new ROSLIB.Topic({
          ros: ros,
          name: statusTopicName,
          messageType: "action_msgs/msg/GoalStatusArray"
        });

        navTopic.subscribe(function (msg) {
          if (!msg.status_list || msg.status_list.length === 0) {
            return;
          }

          var latest =
            msg.status_list[msg.status_list.length - 1];

          var status = latest.status;

          var statusMap = {
            1: {
              status: "Goal diterima",
              message: "Nav2 menerima titik tujuan."
            },
            2: {
              status: "Navigasi berjalan",
              message: "Robot sedang bergerak menuju tujuan."
            },
            3: {
              status: "Membatalkan navigasi",
              message: "Permintaan pembatalan navigasi diterima."
            },
            4: {
              status: "Tujuan tercapai",
              message: "Robot berhasil mencapai tujuan."
            },
            5: {
              status: "Navigasi dibatalkan",
              message: "Navigasi dibatalkan."
            },
            6: {
              status: "Navigasi gagal",
              message: "Robot gagal mencapai tujuan."
            }
          };

          if (statusMap[status]) {
            navState = statusMap[status];
            updateStatus();
          }
        });
      }

      updateStatus();
    });

    // Koneksi gagal
    ros.on("error", function (error) {
      $("rosStatus").textContent = "Error koneksi";
      $("trkStatus").textContent = "Koneksi gagal";
      $("trkMessage").textContent =
        "Tidak dapat berkomunikasi dengan rosbridge.";

      console.error("ROS error:", error);

      connectBtn.disabled = false;
      connectBtn.textContent = "Coba Hubungkan Lagi";
      ros = null;
    });

    // Koneksi terputus
    ros.on("close", function () {
      $("rosStatus").textContent = "Terputus";
      $("trkStatus").textContent = "Disconnected";
      $("trkMessage").textContent =
        "Koneksi ROS terputus. Silakan hubungkan kembali.";

      connectBtn.disabled = false;
      connectBtn.textContent = "Hubungkan ROS";

      ros = null;
      poseReceived = false;
      navState = null;
    });
  }

  // Tombol koneksi ROS
  connectBtn.addEventListener("click", connectROS);

  // Tombol kembali belanja
  newBtn.addEventListener("click", function () {
    if (ros) {
      ros.close();
    }

    AMR.store.remove("request");
    AMR.store.remove("selected");

    window.location.href = "shop.html";
  });

})();
