// server.js - Authoritative Game Server
const WebSocket = require('ws');

const PORT = 8080;
const TICK_RATE = 20; // 20Hz server update rate
const COIN_SPAWN_INTERVAL = 3000; // 3 seconds
const NETWORK_LATENCY = 200; // 200ms simulated latency
const MAP_WIDTH = 800;
const MAP_HEIGHT = 600;
const PLAYER_SIZE = 30;
const COIN_SIZE = 20;
const PLAYER_SPEED = 4;
const PICKUP_DISTANCE = 40;

class GameServer {
  constructor() {
    this.players = new Map();
    this.coins = [];
    this.nextPlayerId = 1;
    this.gameStarted = false;
    this.lastCoinSpawn = Date.now();
    
    this.wss = new WebSocket.Server({ port: PORT });
    console.log(`🎮 Game Server running on ws://localhost:${PORT}`);
    
    this.wss.on('connection', (ws) => this.handleConnection(ws));
    this.startGameLoop();
  }

  handleConnection(ws) {
    const playerId = this.nextPlayerId++;
    const player = {
      id: playerId,
      x: Math.random() * (MAP_WIDTH - PLAYER_SIZE),
      y: Math.random() * (MAP_HEIGHT - PLAYER_SIZE),
      score: 0,
      color: this.getPlayerColor(playerId),
      ws: ws,
      inputs: { up: false, down: false, left: false, right: false }
    };
    
    this.players.set(playerId, player);
    console.log(`✅ Player ${playerId} connected (${this.players.size} total)`);
    
    // Send player their ID
    this.sendWithLatency(ws, {
      type: 'init',
      playerId: playerId,
      color: player.color
    });
    
    // Start game when 2 players connect
    if (this.players.size === 2 && !this.gameStarted) {
      this.gameStarted = true;
      console.log('🎯 Game Started!');
      this.spawnCoin();
    }
    
    ws.on('message', (data) => this.handleMessage(playerId, data));
    ws.on('close', () => this.handleDisconnect(playerId));
  }

  handleMessage(playerId, data) {
    try {
      const msg = JSON.parse(data);
      const player = this.players.get(playerId);
      
      if (msg.type === 'input' && player) {
        player.inputs = msg.inputs;
      }
    } catch (e) {
      console.error('Invalid message:', e);
    }
  }

  handleDisconnect(playerId) {
    this.players.delete(playerId);
    console.log(`❌ Player ${playerId} disconnected (${this.players.size} remaining)`);
    
    if (this.players.size < 2) {
      this.gameStarted = false;
      console.log('⏸️ Game paused (waiting for players)');
    }
  }

  startGameLoop() {
    setInterval(() => {
      if (this.gameStarted) {
        this.update();
        this.broadcastState();
      }
    }, 1000 / TICK_RATE);
    
    setInterval(() => {
      if (this.gameStarted) {
        this.spawnCoin();
      }
    }, COIN_SPAWN_INTERVAL);
  }

  update() {
    // Update player positions based on inputs
    for (const [id, player] of this.players) {
      let dx = 0, dy = 0;
      
      if (player.inputs.up) dy -= PLAYER_SPEED;
      if (player.inputs.down) dy += PLAYER_SPEED;
      if (player.inputs.left) dx -= PLAYER_SPEED;
      if (player.inputs.right) dx += PLAYER_SPEED;
      
      // Normalize diagonal movement
      if (dx !== 0 && dy !== 0) {
        dx *= 0.707;
        dy *= 0.707;
      }
      
      // Apply movement with boundary checks
      player.x = Math.max(0, Math.min(MAP_WIDTH - PLAYER_SIZE, player.x + dx));
      player.y = Math.max(0, Math.min(MAP_HEIGHT - PLAYER_SIZE, player.y + dy));
    }
    
    // Check coin collisions
    this.coins = this.coins.filter(coin => {
      for (const [id, player] of this.players) {
        const dx = (player.x + PLAYER_SIZE / 2) - coin.x;
        const dy = (player.y + PLAYER_SIZE / 2) - coin.y;
        const distance = Math.sqrt(dx * dx + dy * dy);
        
        if (distance < PICKUP_DISTANCE) {
          player.score++;
          console.log(`💰 Player ${id} collected coin! Score: ${player.score}`);
          return false; // Remove coin
        }
      }
      return true; // Keep coin
    });
  }

  spawnCoin() {
    const coin = {
      id: Date.now(),
      x: Math.random() * (MAP_WIDTH - COIN_SIZE) + COIN_SIZE / 2,
      y: Math.random() * (MAP_HEIGHT - COIN_SIZE) + COIN_SIZE / 2
    };
    this.coins.push(coin);
    console.log(`🪙 Coin spawned at (${Math.round(coin.x)}, ${Math.round(coin.y)})`);
  }

  broadcastState() {
    const state = {
      type: 'state',
      timestamp: Date.now(),
      players: Array.from(this.players.values()).map(p => ({
        id: p.id,
        x: p.x,
        y: p.y,
        score: p.score,
        color: p.color
      })),
      coins: this.coins
    };
    
    for (const [id, player] of this.players) {
      this.sendWithLatency(player.ws, state);
    }
  }

  sendWithLatency(ws, data) {
    setTimeout(() => {
      if (ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify(data));
      }
    }, NETWORK_LATENCY);
  }

  getPlayerColor(id) {
    const colors = ['#4A90E2', '#E24A4A', '#4AE290', '#E2D44A', '#E24AE2'];
    return colors[(id - 1) % colors.length];
  }
}

new GameServer();