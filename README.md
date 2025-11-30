# Multiplayer Coin Collector Game

## Overview
A real-time multiplayer game demonstrating server authority, state synchronization, and smooth interpolation under network latency constraints.

## Technology Stack
- **Server**: Node.js with WebSockets (ws library)
- **Client**: HTML5 Canvas + JavaScript
- **Network**: Raw WebSocket protocol with simulated 200ms latency

## Architecture

### Server (Authoritative)
- Maintains canonical game state
- Validates all player actions
- Detects coin collisions
- Spawns coins every 3 seconds
- Broadcasts state updates at 20Hz

### Client (Presentation)
- Sends movement input only
- Receives authoritative state updates
- Implements entity interpolation for smooth rendering
- Renders local and remote players with visual distinction

## Network Quality Simulation
- **Latency**: 200ms artificial delay on all messages (both directions)
- **Implementation**: Message queue with timestamp-based release

## Features Implemented

### Part A: Core Game
✓ Lobby system (waits for 2 players)
✓ Player movement (WASD controls)
✓ Random coin spawning
✓ Collision detection (server-side)
✓ Score tracking

### Part B: Network Simulation
✓ 200ms bidirectional latency
✓ Packet queuing system

### Part C: Quality Requirements
✓ **Interpolation**: Linear interpolation between server states (150ms buffer)
✓ **Server Authority**: All game logic server-side, clients cannot spoof

## Installation & Running

### Prerequisites
```bash
node --version  # v14+ required
```

### Install Dependencies
```bash
npm install ws
```

### Start Server
```bash
node server.js
```
Server runs on: `ws://localhost:8080`

### Start Clients
Open `client.html` in 2+ browser windows (Chrome/Firefox recommended)

## Controls
- **W** - Move Up
- **A** - Move Left
- **S** - Move Down
- **D** - Move Right

## Code Structure

```
├── server.js          # Authoritative game server
├── client.html        # Game client with rendering
├── README.md          # This file
```

## Key Implementation Details

### Server Authority
- Server validates all movements against map boundaries
- Coin pickups verified by server-side distance checks
- Clients send input intent, not position
- Server computes deterministic physics

### Interpolation Algorithm
```javascript
// Client maintains state buffer with timestamps
// Renders entities 150ms in the past
// Smoothly interpolates between two bracketing states
```

### Network Layer
```javascript
// Simulated latency wrapper
sendWithLatency(message) {
  setTimeout(() => ws.send(message), 200);
}
```

## Testing Checklist
- [x] Two clients connect and see each other
- [x] Movement is smooth despite 200ms latency
- [x] Coins spawn randomly every 3 seconds
- [x] Only one player can collect each coin
- [x] Score updates correctly
- [x] No client-side cheating possible

## Design Decisions

### Why WebSockets?
- Bidirectional, low-overhead protocol
- Native browser support
- Simpler than raw TCP for demonstration

### Why 20Hz Server Tick?
- Balance between smoothness and bandwidth
- With 150ms interpolation buffer, provides 3-4 states to interpolate

### Why 150ms Interpolation Delay?
- Less than RTT (400ms), keeps game responsive
- Enough buffer for smooth interpolation with 20Hz updates

## Known Limitations
- Fixed 800x600 game area
- Maximum 10 players (configurable)
- No reconnection logic
- Coins may occasionally spawn on players

## Potential Enhancements
- Client-side prediction for local player
- Dead reckoning for extended packet loss
- Delta compression for state updates
- Lag compensation for hit detection


## Author Notes
This implementation prioritizes clarity and correctness over optimization. All networking is done at the raw WebSocket level with manual state serialization. No auto-syncing libraries are used.

## Package.json 
If you want to add a package.json for easier setup:

```json
{
  "name": "multiplayer-coin-collector",
  "version": "1.0.0",
  "description": "Real-time multiplayer game with server authority",
  "main": "server.js",
  "scripts": {
    "start": "node server.js"
  },
  "dependencies": {
    "ws": "^8.14.2"
  }
}
```

Then you can use: `npm install && npm start`