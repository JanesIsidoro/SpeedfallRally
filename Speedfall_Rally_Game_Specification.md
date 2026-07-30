# Game Specification: Speedfall Rally

**Speedfall Rally** is a fast-paced, multi-player arcade party game designed for browser execution, featuring real-time mobile controller input via QR code connection and a centralized host screen display.

---

## 1. System Architecture & Tech Stack

```
                             +-------------------+
                             |   Render Server   |
                             | (Node.js/Express) |
                             |    Socket.io      |
                             +---------+---------+
                                       |
                   +-------------------+-------------------+
                   |                                       |
                   v                                       v
        +--------------------+                   +--------------------+
        |    Host Screen     |                   | Mobile Controller  |
        |  (React + Canvas)  |                   |   (React Mobile)   |
        +--------------------+                   +--------------------+
```

### 1.1 Technology Stack
* **Frontend Host Screen:** React, HTML5 Canvas / Pixi.JS (for 60 FPS rendering), WebSockets client.
* **Frontend Controller:** React (Mobile First), Touch Event Handlers, Web Vibration API.
* **Backend Server:** Node.js, Express, Socket.io (WebSocket real-time communication).
* **Hosting Target:** Render (Web Service).

---

## 2. Core Game Loop & Mechanics

### 2.1 Match Flow
1. **Lobby Creation:** The host loads the main screen, which connects to the server and generates a unique **4-character Room Code** alongside a **QR Code**.
2. **Player Onboarding:** Players scan the QR code using their smartphone cameras to open the mobile controller interface directly in their browser.
3. **Game Start:** Once players have joined, the host initiates the match.
4. **Active Phase (3 Minutes):** 
   * Players navigate their tracks to dodge obstacles and accumulate score points.
   * Game speed dynamically increases over time.
5. **Game Over & Leaderboard:** Final scores are compiled, presenting podium placements and party awards.

---

## 3. Game Mechanics Details

| Parameter | Value / Behavior |
| :--- | :--- |
| **Match Duration** | 180 seconds (3 minutes) fixed duration |
| **Speed Levels** | Scale dynamically from **Level 1 to Level 10** (increases every 18 seconds) |
| **Base Scoring** | +10 points per second alive |
| **Speed Multiplier** | Score rate = $\text{Base Points} \times \text{Current Speed Level}$ |
| **Crash Penalty** | Deducts 20% of current accumulated points + 1.5-second spinout delay |
| **Respawn Mechanic** | Player car invulnerable for 1.5 seconds post-collision, reset on current track lane |

---

## 4. Screen Specifications

### 4.1 Host Screen (TV / Main Display)
* **Track Arena:** Displays individual parallel lanes or shared multi-lane obstacle course.
* **Dynamic Speed Gauge:** Displays current global speed level (1 to 10) with visual and audio cues during speed-ups.
* **Real-time Leaderboard Chart:** Displays live updating bar chart or ranking graph tracking player score differentials.
* **End-of-Game Ceremony:** Highlights Winner, Top 3 Podium, and fun awards (*"Most Crashes"*, *"Shield Master"*).

### 4.2 Controller Screen (Mobile Device)
* **Zero-Install Web App:** Simple UI optimized for touch interaction.
* **Controls:** 
  * Steering: Large Left ($\leftarrow$) and Right ($ightarrow$) touch buttons.
  * Special Action: Sabotage / Boost button (unlocked periodically).
* **Tactile Feedback:** Utilizes native device vibration (`navigator.vibrate`) on collision or speed increase.

---

## 5. WebSockets & Network Communication

### 5.1 Event Matrix

```
Mobile Controller                  Server                    Host Display
      |                              |                            |
      | --- `join_room` -----------> |                            |
      |                              | ---> `player_joined` ----->|
      |                              |                            |
      | --- `player_input` --------> |                            |
      |                              | ---> `update_game_state` ->|
      |                              |                            |
      | <--- `collision_event` ----- | <--- `player_crashed` -----|
```

### 5.2 Key Event Payload Specifications

* `join_room` (Client -> Server)
  ```json
  {
    "roomCode": "XK9L",
    "playerName": "Alex"
  }
  ```

* `player_input` (Client -> Server)
  ```json
  {
    "playerId": "p_98f1",
    "direction": -1, // -1: Left, 0: Neutral, 1: Right
    "action": "use_item"
  }
  ```

* `update_game_state` (Server -> Host/Client @ 30Hz)
  ```json
  {
    "gameTime": 142,
    "speedLevel": 4,
    "players": [
      { "id": "p_98f1", "score": 1240, "lane": 2, "crashed": false },
      { "id": "p_32a9", "score": 890, "lane": 1, "crashed": true }
    ]
  }
  ```

---

## 6. Render Hosting Optimization Strategy

1. **In-Memory State Management:** Keep room data, player tracking, and physics completely inside Node.js RAM to ensure sub-15ms response latency.
2. **Bandwidth Savings:** Send minimal input events from controllers; compute movement trajectory continuously on the Host Screen Canvas.
3. **Render Sleep Prevention:** Implement a simple HTTP health check ping (`/ping`) every 10 minutes to maintain instance readiness during party sessions.
