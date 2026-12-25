export type CallAudioRoute = 'bluetooth' | 'wired_headset' | 'earpiece' | 'speaker';

export interface AudioSessionAdapter {
  configureCommunication?: () => Promise<void>;
  start?: () => Promise<void>;
  stop?: () => Promise<void>;
  selectOutput?: (route: CallAudioRoute) => Promise<void>;
  getAvailableRoutes?: () => Promise<CallAudioRoute[]>;
}

export interface CallAudioState {
  sessionActive: boolean;
  selectedRoute: CallAudioRoute;
  availableRoutes: CallAudioRoute[];
  muted: boolean;
}

const DEFAULT_FALLBACK_ROUTES: CallAudioRoute[] = ['earpiece', 'speaker'];

/**
 * Selects the preferred default audio output route for a private voice call.
 * Order: Bluetooth > Wired headset > Earpiece (never forces loudspeaker by default).
 */
export function selectPreferredDefaultRoute(
  available: readonly CallAudioRoute[],
): CallAudioRoute {
  if (available.includes('bluetooth')) return 'bluetooth';
  if (available.includes('wired_headset')) return 'wired_headset';
  if (available.includes('earpiece')) return 'earpiece';
  if (available.includes('speaker')) return 'speaker';
  return 'earpiece';
}

/**
 * Maps our canonical route to LiveKit's `AudioSession.selectAudioOutput(string)` argument.
 */
export function toLiveKitOutputName(route: CallAudioRoute, os: 'android' | 'ios'): string {
  if (os === 'ios') {
    return route === 'speaker' ? 'force_speaker' : 'default';
  }
  switch (route) {
    case 'bluetooth':
      return 'bluetooth';
    case 'wired_headset':
      return 'headset';
    case 'speaker':
      return 'speaker';
    case 'earpiece':
      return 'earpiece';
  }
}

/**
 * Centralized audio session & output routing manager for LiveKit 1:1 audio calls.
 * Keeps mute state strictly independent from output routing and always releases
 * native audio focus / routing state when the call terminates.
 */
export class CallAudioManager {
  private readonly adapter: AudioSessionAdapter;
  private state: CallAudioState = {
    sessionActive: false,
    selectedRoute: 'earpiece',
    availableRoutes: [...DEFAULT_FALLBACK_ROUTES],
    muted: false,
  };

  constructor(adapter: AudioSessionAdapter = {}) {
    this.adapter = adapter;
  }

  getState(): CallAudioState {
    return {
      ...this.state,
      availableRoutes: [...this.state.availableRoutes],
    };
  }

  async startSession(): Promise<CallAudioState> {
    await this.adapter.configureCommunication?.();
    await this.adapter.start?.();
    this.state.sessionActive = true;

    const routes = await this.refreshAvailableRoutes();
    const preferred = selectPreferredDefaultRoute(routes);
    await this.selectRoute(preferred);
    return this.getState();
  }

  async refreshAvailableRoutes(): Promise<CallAudioRoute[]> {
    try {
      const detected = await this.adapter.getAvailableRoutes?.();
      if (Array.isArray(detected) && detected.length > 0) {
        this.state.availableRoutes = Array.from(new Set(detected));
        return this.state.availableRoutes;
      }
    } catch {
      // Fall back to standard earpiece + speaker
    }
    this.state.availableRoutes = [...DEFAULT_FALLBACK_ROUTES];
    return this.state.availableRoutes;
  }

  /**
   * Switches output route safely. Rejects unavailable devices and keeps mute untouched.
   */
  async selectRoute(route: CallAudioRoute): Promise<{ applied: boolean; route: CallAudioRoute }> {
    if (!this.state.availableRoutes.includes(route)) {
      return { applied: false, route: this.state.selectedRoute };
    }
    try {
      await this.adapter.selectOutput?.(route);
      this.state.selectedRoute = route;
      return { applied: true, route };
    } catch {
      return { applied: false, route: this.state.selectedRoute };
    }
  }

  /**
   * Handles Bluetooth or wired headset disconnection during an active call.
   * Refreshes routes and falls back cleanly without enabling loudspeaker unexpectedly
   * unless no other route is available.
   */
  async handleRouteDisconnected(disconnectedRoute: CallAudioRoute): Promise<CallAudioState> {
    const nextRoutes = (await this.refreshAvailableRoutes()).filter((r) => r !== disconnectedRoute);
    this.state.availableRoutes =
      nextRoutes.length > 0 ? nextRoutes : [...DEFAULT_FALLBACK_ROUTES];

    if (this.state.selectedRoute === disconnectedRoute) {
      const fallback = selectPreferredDefaultRoute(this.state.availableRoutes);
      await this.selectRoute(fallback);
    }
    return this.getState();
  }

  /**
   * Mute state is independent from output route selection.
   */
  setMuted(muted: boolean): void {
    this.state.muted = muted;
  }

  async stopSession(): Promise<void> {
    this.state.sessionActive = false;
    this.state.muted = false;
    this.state.selectedRoute = 'earpiece';
    try {
      await this.adapter.stop?.();
    } catch {
      // Safe cleanup on termination races
    }
  }
}
