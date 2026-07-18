# FlexTrack — WebSockets & ESP32 Local Server

> A presentation explaining **what WebSockets are**, **how the ESP32 hosts a local Wi-Fi web server**, and **how all the pieces connect** in the FlexTrack system.

---

## Slide 1 — The Problem We're Solving

**Goal**: Show real-time knee angle data on a phone/laptop dashboard with zero internet required.

**Challenges:**
- The sensors are on someone's leg — no Ethernet cable
- We need data updates **50 times per second** — regular HTTP is too slow
- There's no router available in a physiotherapy clinic or gym

**Our Solution:** The ESP32 itself becomes the Wi-Fi router *and* the web server *and* the data streamer — all in one tiny chip.

---

## Slide 2 — What is HTTP? (The Baseline)

Normal web browsing uses HTTP — **H**yper**T**ext **T**ransfer **P**rotocol.

```
┌──────────┐                      ┌──────────┐
│  Browser  │ ── GET /index.html → │  Server   │
│  (Client) │ ← HTML response ──  │           │
└──────────┘                      └──────────┘
```

### How HTTP works:
1. Browser **asks** for something (a "request")
2. Server **responds** with the data
3. Connection **closes** ❌

### The problem for us:
- **One-way**: The server can't push data — the browser must keep asking
- **Overhead**: Every request carries headers (~800 bytes of overhead)
- **Latency**: At 50 Hz, that's 50 HTTP request-response round trips per second!

> **HTTP is like texting** — you send a message, wait for a reply, then send another.

---

## Slide 3 — What is a WebSocket?

A WebSocket is a **persistent, two-way connection** between a browser and a server.

```
┌──────────┐                         ┌──────────┐
│  Browser  │ ── HTTP Upgrade req →  │  Server   │
│  (Client) │ ← 101 Switching ──    │           │
│           │                         │           │
│           │ ←── data frame ──────  │           │
│           │ ←── data frame ──────  │           │
│           │ ←── data frame ──────  │           │
│           │ ──── data frame ─────→ │           │
│           │ ←── data frame ──────  │           │
│           │        ...              │           │
└──────────┘                         └──────────┘
       ▲ Connection stays OPEN the entire time ▲
```

### Key Properties:
| Feature | HTTP | WebSocket |
|---|---|---|
| Connection | Opens & closes each time | **Stays open** |
| Direction | Client → Server only | **Both directions** |
| Overhead per message | ~800 bytes of headers | **2–6 bytes** |
| Latency | High (new connection each time) | **Near-zero** |
| Best for | Loading web pages | **Real-time streaming** |

### The Handshake:
1. Browser sends a normal HTTP request but says *"Hey, let's upgrade to WebSocket"*
2. Server responds *"101 Switching Protocols — OK, let's do it"*
3. From now on, **both sides can send data at any time** over the same connection
4. The connection stays open until one side explicitly closes it

> **WebSocket is like a phone call** — once connected, both people can talk freely without hanging up and re-dialing.

---

## Slide 4 — What is the ESP32?

The **ESP32** is a low-cost microcontroller with built-in **Wi-Fi** and **Bluetooth**.

### Key specs:
- Dual-core 240 MHz processor
- 520 KB SRAM + 4 MB Flash
- Built-in Wi-Fi 802.11 b/g/n
- Can act as a **Wi-Fi Station** (connect to a router) or a **Wi-Fi Access Point** (BE the router)
- Costs ~₹400 / $5

### What makes it special for us:
The ESP32 can run as a **Wi-Fi Access Point** — meaning it creates its own Wi-Fi network. No router needed. Your phone connects directly to the ESP32 like it's a hotspot.

---

## Slide 5 — The Three Jobs of Our ESP32

Our single ESP32 does **three things simultaneously**:

```
┌─────────────────────────────────────────────────┐
│                    ESP32 Chip                     │
│                                                   │
│   ┌─────────────┐                                │
│   │  JOB 1:     │  Creates Wi-Fi network          │
│   │  Wi-Fi AP   │  "FlexTrack" (password: flex1234)│
│   └─────────────┘                                │
│                                                   │
│   ┌─────────────┐                                │
│   │  JOB 2:     │  When browser visits 192.168.4.1│
│   │  Web Server │  → serves the React dashboard   │
│   └─────────────┘  (single HTML file from flash)  │
│                                                   │
│   ┌─────────────┐                                │
│   │  JOB 3:     │  Streams sensor data to browser  │
│   │  WebSocket  │  at 50 frames/second via /ws     │
│   └─────────────┘                                │
│                                                   │
└─────────────────────────────────────────────────┘
```

---

## Slide 6 — The Complete Data Flow

Here is the end-to-end journey from sensor to screen:

```
Step 1: User turns on the device
         ↓
Step 2: ESP32 boots → creates Wi-Fi AP "FlexTrack"
         ↓
Step 3: User connects phone/laptop to "FlexTrack" Wi-Fi
         ↓
Step 4: User opens browser → goes to http://192.168.4.1
         ↓
Step 5: ESP32 HTTP server responds with the full React
        dashboard (a single HTML file with all JS/CSS inlined)
         ↓
Step 6: Browser renders the dashboard
         ↓
Step 7: Dashboard JavaScript opens WebSocket to ws://192.168.4.1/ws
         ↓
Step 8: ESP32 accepts the WebSocket connection (Handshake)
         ↓
Step 9: Every 20ms (50Hz), ESP32 reads IMU sensors,
        builds a JSON frame, and sends it over WebSocket
         ↓
Step 10: Browser receives the frame, updates all the
         UI components in real-time (leg model, gauge,
         chart, rep counter)
```

---

## Slide 7 — The JSON Frame Format

Every 20 milliseconds, the ESP32 sends a tiny JSON message:

```json
{
  "t":  12340,
  "a":  95.3,
  "qt": [0, 0.5736, 0, 0.8192],
  "qs": [0, -0.2588, 0, 0.9659]
}
```

| Field | Meaning | Example |
|-------|---------|---------|
| `t` | Timestamp in milliseconds since session start | `12340` |
| `a` | Knee flexion angle in degrees (0°–180°) | `95.3` |
| `qt` | Thigh IMU quaternion `[i, j, k, r]` | `[0, 0.57, 0, 0.82]` |
| `qs` | Shank IMU quaternion `[i, j, k, r]` | `[0, -0.26, 0, 0.97]` |

**Size**: ~120 bytes per frame (vs ~800+ bytes if using HTTP)

At 50 Hz that's only **6 KB/s** of bandwidth — well within Wi-Fi capacity.

---

## Slide 8 — ESP32 Code Walkthrough

The firmware is in [flextrack_esp32.ino](file:///d:/FREELANCE/FlexTrack/Flextrack-Aarush-Demo/esp32/flextrack_esp32.ino).

### `setup()` — runs once at boot:

```cpp
// 1. Create the Wi-Fi hotspot
WiFi.mode(WIFI_AP);
WiFi.softAP("FlexTrack", "flex1234");

// 2. Serve dashboard HTML at "/"
server.on("/", HTTP_GET, [](AsyncWebServerRequest *request) {
  request->send_P(200, "text/html", DASHBOARD_HTML);
});

// 3. Attach WebSocket handler at "/ws"
ws.onEvent(onWsEvent);
server.addHandler(&ws);

// 4. Start!
server.begin();
```

### `loop()` — runs continuously:

```cpp
void loop() {
  ws.cleanupClients();         // Free memory from disconnected clients

  if (now - lastFrameTime >= 20) {   // Every 20ms = 50Hz
    lastFrameTime = now;
    sendFrame();                // Read sensors → build JSON → broadcast
  }
}
```

### `sendFrame()` — the heart of the streaming:

```cpp
void sendFrame() {
  if (ws.count() == 0) return;   // No one listening? Skip.

  // Build JSON using ArduinoJson
  JsonDocument doc;
  doc["t"] = millis() - sessionStart;
  doc["a"] = angle;
  doc["qt"] = JsonArray{0, sin(halfThigh), 0, cos(halfThigh)};
  doc["qs"] = JsonArray{0, sin(halfShank), 0, cos(halfShank)};

  char buffer[256];
  serializeJson(doc, buffer);
  ws.textAll(buffer);            // Broadcast to ALL connected browsers
}
```

---

## Slide 9 — How the Dashboard Receives Data

On the browser side, the React app uses a custom hook [useWebSocket.js](file:///d:/FREELANCE/FlexTrack/Flextrack-Aarush-Demo/src/hooks/useWebSocket.js):

```javascript
// 1. Open a WebSocket connection
const ws = new WebSocket("ws://192.168.4.1/ws");

// 2. When a message arrives, parse it
ws.onmessage = (event) => {
  const data = JSON.parse(event.data);
  // data = { t: 12340, a: 95.3, qt: [...], qs: [...] }

  setFrame({
    timestamp: data.t,
    angle:     data.a,
    q_thigh: { i: data.qt[0], j: data.qt[1], k: data.qt[2], r: data.qt[3] },
    q_shank: { i: data.qs[0], j: data.qs[1], k: data.qs[2], r: data.qs[3] },
  });
};
```

This `frame` object is then passed to every visual component which re-renders automatically thanks to React's state management.

---

## Slide 10 — The Single-File Trick (`vite-plugin-singlefile`)

### The Problem:
A normal React build produces multiple files:
```
dist/
├── index.html          ← 1 KB
├── assets/
│   ├── index-abc123.js ← 150 KB
│   └── index-def456.css ← 2 KB
```
The ESP32 can't serve multiple files efficiently from flash.

### The Solution:
We use `vite-plugin-singlefile` in [vite.config.js](file:///d:/FREELANCE/FlexTrack/Flextrack-Aarush-Demo/vite.config.js):

```javascript
import { viteSingleFile } from 'vite-plugin-singlefile'

export default defineConfig({
  plugins: [
    react(),
    viteSingleFile()   // ← Inlines ALL JS and CSS into index.html
  ],
})
```

After `npm run build`, everything is packed into **one single `index.html`** file (~150 KB).

This single file is then embedded into the ESP32's firmware as a C string in [dashboard_html.h](file:///d:/FREELANCE/FlexTrack/Flextrack-Aarush-Demo/esp32/dashboard_html.h).

---

## Slide 11 — Network Architecture Diagram

```
                     Wi-Fi "FlexTrack"
                    ┌─────────────────┐
                    │                 │
  ┌─────────┐      │   ┌─────────┐   │      ┌─────────────┐
  │  Phone / │──Wi-Fi──→│  ESP32  │   │      │  IMU Sensor  │
  │  Laptop  │      │   │         │←──I²C───→│  (MPU6050)   │
  │          │←─WS──│   │ 192.168 │   │      │  on Thigh    │
  │ Browser  │      │   │  .4.1   │   │      └─────────────┘
  └─────────┘      │   │         │   │
                    │   │         │←──I²C───→┌─────────────┐
                    │   └─────────┘   │      │  IMU Sensor  │
                    │                 │      │  (MPU6050)   │
                    └─────────────────┘      │  on Shank    │
                                             └─────────────┘
                    No Internet Required!
```

---

## Slide 12 — Summary

| Layer | Technology | Role |
|-------|-----------|------|
| **Hardware** | ESP32 + MPU6050 IMUs | Read rotation data from leg |
| **Networking** | Wi-Fi Access Point | Create local network (no router) |
| **Web Server** | ESPAsyncWebServer | Serve the dashboard HTML |
| **Real-time Data** | WebSocket at `/ws` | Stream 50 JSON frames/second |
| **Frontend** | React + Vite + Recharts | Visualize data in browser |
| **Build Tool** | vite-plugin-singlefile | Pack everything into 1 HTML file |

### Why this approach is powerful:
- ✅ **No internet needed** — works anywhere (gym, clinic, outdoors)
- ✅ **No app install** — just connect to Wi-Fi and open a browser
- ✅ **Cross-platform** — works on any phone, tablet, or laptop
- ✅ **Real-time** — WebSocket delivers data with <1ms latency
- ✅ **Cheap** — ESP32 costs ~₹400 / $5

---

## Slide 13 — How to Flash & Run

```bash
# Step 1: Build the React dashboard into a single HTML file
cd Flextrack-Aarush-Demo
npm run build

# Step 2: Copy dist/index.html content into dashboard_html.h
#         (between the R"rawliteral( ... )rawliteral" markers)

# Step 3: Open esp32/flextrack_esp32.ino in Arduino IDE

# Step 4: Install libraries:
#   - ESPAsyncWebServer
#   - AsyncTCP
#   - ArduinoJson (v7+)

# Step 5: Select board "ESP32 Dev Module" and upload

# Step 6: Connect your phone to Wi-Fi "FlexTrack" (password: flex1234)

# Step 7: Open browser → go to http://192.168.4.1

# Step 8: Click "LIVE" toggle on the dashboard → real-time data!
```
