
window.AMR_CONFIG = {
  simulationMode: false,

  // Ganti dengan IP laptop yang menjalankan rosbridge.
  rosbridgeUrl: "ws://192.168.1.10:9090",

  // Topic posisi AMCL.
  poseTopic: "/amcl_pose",

  // Topic status navigasi Nav2.
  navStatusTopic: "/navigate_to_pose/_action/status",

  // Batas koordinat denah belum dikalibrasi.
  mapBounds: null
};
