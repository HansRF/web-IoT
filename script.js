// 1. SETUP JAM LIVE
setInterval(() => {
  document.getElementById("live-clock").innerText =
    new Date().toLocaleTimeString("id-ID");
}, 1000);

// 2. SETUP GRAFIK (CHART.JS)
const ctx = document.getElementById("suhuChart").getContext("2d");
const suhuChart = new Chart(ctx, {
  type: "line",
  data: {
    labels: [],
    datasets: [
      {
        label: "Suhu (°C)",
        data: [],
        borderColor: "#16836e",
        backgroundColor: "rgba(22, 131, 110, 0.10)",
        borderWidth: 3,
        fill: true,
        tension: 0.4,
        pointRadius: 3,
        pointHoverRadius: 5,
        pointBackgroundColor: "#ffffff",
        pointBorderColor: "#16836e",
        pointBorderWidth: 2,
      },
    ],
  },
  options: {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      tooltip: {
        backgroundColor: "#18332a",
        titleColor: "#a8bdb4",
        bodyColor: "#ffffff",
        padding: 12,
        cornerRadius: 12,
        displayColors: false,
      },
    },
    scales: {
      x: {
        grid: { display: false },
        ticks: { color: "#98a8a1", font: { family: "Manrope", size: 10 } },
        border: { display: false },
      },
      y: {
        min: 30,
        max: 45,
        grid: { color: "rgba(218, 228, 223, 0.75)", drawTicks: false },
        ticks: {
          color: "#98a8a1",
          padding: 10,
          font: { family: "Manrope", size: 10 },
        },
        border: { display: false },
      },
    },
  },
});

// 3. KONFIGURASI MQTT
const brokerUrl = "wss://test.mosquitto.org:8081";
const client = mqtt.connect(brokerUrl);
const statusMqtt = document.getElementById("status-mqtt");

client.on("connect", () => {
  statusMqtt.className =
    "bg-emerald-50 text-emerald-700 text-xs font-bold px-4 py-3 rounded-2xl flex items-center justify-center gap-2 border border-emerald-100";
  statusMqtt.innerHTML =
    '<span class="w-2 h-2 rounded-full bg-emerald-500 shadow-[0_0_0_4px_rgba(16,185,129,.09)]"></span> MQTT Connected';
  client.subscribe("inkubator/suhu");
});

client.on("offline", () => {
  statusMqtt.className =
    "bg-red-50 text-red-600 text-xs font-bold px-4 py-3 rounded-2xl flex items-center justify-center gap-2 border border-red-100";
  statusMqtt.innerHTML =
    '<span class="status-dot w-2 h-2 rounded-full bg-red-500 animate-pulse"></span> MQTT Disconnected';
});

// 4. LOGIK DATA MASUK (HANYA SUHU, LAMPU, ALARM)
client.on("message", (topic, message) => {
  if (topic === "inkubator/suhu") {
    try {
      const data = JSON.parse(message.toString());

      document.getElementById("txt-suhu").innerText = data.suhu ?? "--.-";

      const badgeSuhu = document.getElementById("badge-suhu");
      const suhuValue = Number(data.suhu);
      if (Number.isFinite(suhuValue) && suhuValue >= 37.0 && suhuValue <= 38.5) {
        badgeSuhu.innerText = "✓ Suhu Stabil";
        badgeSuhu.className =
          "bg-[#edf8f4] text-[#16836e] text-[11px] font-bold px-3 py-1.5 rounded-full";
      } else if (Number.isFinite(suhuValue)) {
        badgeSuhu.innerText = "⚠ Suhu di Luar Target";
        badgeSuhu.className =
          "bg-[#fff0ee] text-[#d35d52] text-[11px] font-bold px-3 py-1.5 rounded-full";
      }

      const lampu = document.getElementById("txt-lampu");
      const alarm = document.getElementById("txt-alarm");
      const badgeLampu = document.getElementById("badge-lampu");
      const badgeAlarm = document.getElementById("badge-alarm");

      if (data.buzzer == 1) {
        alarm.innerText = "AKTIF";
        alarm.className = "text-2xl font-bold text-red-600";

        badgeAlarm.innerText = "🔔 Bunyi";
        badgeAlarm.className =
          "bg-red-50 text-red-600 text-[10px] font-bold px-3 py-1 rounded-full";

        lampu.innerText = "OFF";
        lampu.className = "text-3xl font-bold text-slate-500";

        badgeLampu.innerText = "⚫ Mati";
        badgeLampu.className =
          "bg-slate-100 text-slate-600 text-[10px] font-bold px-3 py-1 rounded-full";
      } else {
        alarm.innerText = "NORMAL";
        alarm.className = "text-2xl font-bold text-emerald-600";

        badgeAlarm.innerText = "✅ Aman";
        badgeAlarm.className =
          "bg-emerald-50 text-emerald-600 text-[10px] font-bold px-3 py-1 rounded-full";

        lampu.innerText = "ON";
        lampu.className = "text-3xl font-bold text-amber-500";

        badgeLampu.innerText = "💡 Hidup";
        badgeLampu.className =
          "bg-amber-50 text-amber-600 text-[10px] font-bold px-3 py-1 rounded-full";
      }

      document.getElementById("txt-update").innerText =
        new Date().toLocaleTimeString("id-ID");

      const now = new Date().toLocaleTimeString("id-ID", {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
      });
      if (suhuChart.data.labels.length > 10) {
        suhuChart.data.labels.shift();
        suhuChart.data.datasets[0].data.shift();
      }
      suhuChart.data.labels.push(now);
      suhuChart.data.datasets[0].data.push(data.suhu);
      suhuChart.update();
    } catch (e) {
      console.error("Format JSON tidak valid", e);
    }
  }
});
