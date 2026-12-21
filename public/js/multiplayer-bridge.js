export class EdensPurrMultiplayerBridge {
  constructor(hooks) {
    this.hooks = hooks;
    this.socket = null;
    this.connected = false;
    this.roomId = null;
    this.playerId = null;
    this.moveSendInterval = null;
  }

  async init() {
    if (typeof window.io !== 'function') return;
    if (!await this.syncSessionFromServer()) {
      this.hooks.onConnectionStatusChange(false);
      setTimeout(() => this.init(), 2500);
      return;
    }
    this.connectSocket();
    this.startMovementSender();
  }

  async syncSessionFromServer() {
    try {
      const res = await fetch('/api/session', { credentials: 'include' });
      if (!res.ok) return;
      const data = await res.json();
      if (data.profile) {
        window.dispatchEvent(new CustomEvent('eden-profile',{detail:{
          id:data.profile.userId,friendCode:data.profile.friendCode,registered:data.profile.accountType==='registered',google:data.googleEnabled
        }}));
        this.hooks.applyServerProfile(data.profile, data.regions);
        return true;
      }
    } catch (err) {
      console.warn('[EdenBridge] Offline or local file mode:', err);
    }
  }

  async saveAppearanceToServer(partialProfile) {
    try {
      const res = await fetch('/api/profile/appearance', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(partialProfile)
      });
      if (!res.ok) return null;
      const data = await res.json();
      return data.profile;
    } catch (err) {
      return null;
    }
  }

  async unlockFreeOutfitOnServer(outfitId) {
    const res = await fetch('/api/profile/unlock-outfit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ outfitId })
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'UNLOCK_REJECTED');
    }
    if (data.profile) {
      this.hooks.applyServerProfile(data.profile);
    }
    return data.profile;
  }

  async verifyPremiumPaymentOnServer(outfitId) {
    const res = await fetch('/api/payments/verify-order', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ outfitId })
    });
    const data = await res.json();
    return { ok: res.ok, ...data };
  }

  connectSocket() {
    if (typeof window.io !== 'function') return;

    this.socket = window.io({
      withCredentials: true,
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionAttempts: Infinity
    });

    const paused=until=>window.dispatchEvent(new CustomEvent('eden-paused',{detail:until}));
    this.socket.on('support:pause',paused);
    this.socket.on('connect_error', error=>{
      this.hooks.onConnectionStatusChange(false);
      if(error.data?.until)paused(error.data.until);
    });
    this.socket.on('disconnect', () => {
      this.connected = false;
      this.hooks.onConnectionStatusChange?.(false);
    });

    this.socket.on('room:joined', (payload) => {
      this.connected = true;
      this.roomId = payload.roomId;
      this.playerId = payload.playerId;
      if (payload.profile) {
        this.hooks.applyServerProfile(payload.profile);
      }
      if (Array.isArray(payload.collectibles)) {
        this.hooks.syncServerCollectibles?.(payload.collectibles);
      }
      this.hooks.onJoined(payload.match,payload.watch,payload.party,payload.now);
      this.hooks.onConnectionStatusChange(true);
    });

    this.socket.on("party:state", data=>this.hooks.onParty(data));
    this.socket.on("party:error", msg=>this.hooks.onPartyError(msg));
    this.socket.on("watch:start", data=>this.hooks.onWatch(data));
    this.socket.on("watch:result", data=>this.hooks.onWatchResult(data));
    this.socket.on("watch:unavailable", ()=>this.hooks.onWatchEnd());
    this.socket.on('arena:event', event => this.hooks.onArenaEvent?.(event));
    this.socket.on('world:snapshot', (snapshot) => {
      this.hooks.onWorldSnapshot?.(snapshot, this.playerId);
    });

    this.socket.on('collectible:respawn', (colData) => {
      this.hooks.onCollectibleRespawn?.(colData);
    });

    this.socket.on('player:action', (act) => {
      if (act.id === this.playerId) return;
      this.hooks.onRemotePlayerAction?.(act);
    });

    this.socket.on('player:left', ({ id }) => {
      this.hooks.onRemotePlayerLeft?.(id);
    });

    this.socket.on('match:reward', totals => this.hooks.onServerMatchReward(totals));
    this.socket.on('match:state', state => this.hooks.onMatchState(state));
    this.socket.on('match:result', result => this.hooks.onMatchResult(result));
    this.socket.on('match:error', message => this.hooks.onMatchError(message));
  }

  startMovementSender() {
    if (this.moveSendInterval) clearInterval(this.moveSendInterval);
    this.moveSendInterval = setInterval(() => {
      if (!this.connected || !this.socket) return;
      const state = this.hooks.getLocalMovementPayload?.();
      if (state) {
        this.socket.emit('player:move', state);
      }
    }, 66);
  }

  sendAction(type, extra = {}) {
    if (!this.connected || !this.socket) return;
    this.socket.emit('player:action', { type, ...extra });
  }

  notifyMatchStart() {
    if (this.connected && this.socket) this.socket.emit('match:start');
  }

  notifyMidgameQuit() {
    if (this.connected && this.socket) this.socket.emit('match:quit_midgame');
  }

  requestEarly(round) {
    if (this.connected) this.socket.emit('match:round_advance', {early:true, round});
  }

  switchRegion(regionId) {
    if (this.connected && this.socket) {
      this.socket.emit('room:switch_region', { region: regionId });
    }
  }
}
