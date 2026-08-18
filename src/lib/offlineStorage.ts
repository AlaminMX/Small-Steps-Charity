// Offline-first storage and sync engine for Check-In Staff

export interface OfflineTicketRecord {
  id: string;
  ticketCode: string;
  qrToken: string;
  attendeeName: string;
  attendeeTitle: string;
  ticketTypeName: string;
  status: 'issued' | 'valid' | 'checked_in' | 'invalidated';
  checkedInAt?: string;
}

export interface OfflineCheckInEvent {
  qrTokenOrCode: string;
  scannedAt: string;
  staffId: string;
  staffName: string;
  attendeeName: string;
  ticketTypeName: string;
}

const MANIFEST_KEY = 'ss_offline_ticket_manifest';
const PENDING_SYNCS_KEY = 'ss_pending_checkin_syncs';
const LAST_SYNC_KEY = 'ss_last_manifest_sync_time';

export const offlineStorage = {
  // Save synced manifest to local storage
  saveManifest(tickets: OfflineTicketRecord[]): void {
    try {
      localStorage.setItem(MANIFEST_KEY, JSON.stringify(tickets));
      localStorage.setItem(LAST_SYNC_KEY, new Date().toISOString());
    } catch (e) {
      console.error('Failed to save offline manifest:', e);
    }
  },

  // Get locally cached manifest
  getManifest(): OfflineTicketRecord[] {
    try {
      const raw = localStorage.getItem(MANIFEST_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch (e) {
      return [];
    }
  },

  getLastSyncTime(): string | null {
    return localStorage.getItem(LAST_SYNC_KEY);
  },

  // Perform local offline ticket verification
  verifyOffline(
    identifier: string,
    staffUser: { id: string; name: string }
  ): {
    status: 'success' | 'already_used' | 'invalid';
    message: string;
    ticket?: OfflineTicketRecord;
    scannedAt?: string;
  } {
    const cleanId = identifier.trim();
    const manifest = this.getManifest();

    const ticket = manifest.find(
      (t) =>
        t.qrToken === cleanId ||
        t.ticketCode.toUpperCase() === cleanId.toUpperCase()
    );

    if (!ticket) {
      return {
        status: 'invalid',
        message: 'Invalid Ticket (Offline Mode). No record found in offline manifest.'
      };
    }

    if (ticket.status === 'checked_in') {
      return {
        status: 'already_used',
        message: `Ticket already used locally or previously checked in.`,
        ticket
      };
    }

    if (ticket.status === 'invalidated') {
      return {
        status: 'invalid',
        message: 'This ticket was invalidated by event security.',
        ticket
      };
    }

    // Mark checked in locally
    const scannedAt = new Date().toISOString();
    ticket.status = 'checked_in';
    ticket.checkedInAt = scannedAt;
    this.saveManifest(manifest);

    // Record pending sync event
    this.queuePendingSync({
      qrTokenOrCode: ticket.qrToken,
      scannedAt,
      staffId: staffUser.id,
      staffName: staffUser.name,
      attendeeName: ticket.attendeeName,
      ticketTypeName: ticket.ticketTypeName
    });

    return {
      status: 'success',
      message: `[OFFLINE] Verified: ${ticket.attendeeTitle} ${ticket.attendeeName} (${ticket.ticketTypeName})`,
      ticket,
      scannedAt
    };
  },

  // Queue an offline check-in event for server sync
  queuePendingSync(event: OfflineCheckInEvent): void {
    try {
      const pending = this.getPendingSyncs();
      pending.push(event);
      localStorage.setItem(PENDING_SYNCS_KEY, JSON.stringify(pending));
    } catch (e) {
      console.error('Failed to queue sync:', e);
    }
  },

  getPendingSyncs(): OfflineCheckInEvent[] {
    try {
      const raw = localStorage.getItem(PENDING_SYNCS_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch (e) {
      return [];
    }
  },

  clearPendingSyncs(): void {
    localStorage.removeItem(PENDING_SYNCS_KEY);
  },

  removeSyncedItems(count: number): void {
    const pending = this.getPendingSyncs();
    const remaining = pending.slice(count);
    localStorage.setItem(PENDING_SYNCS_KEY, JSON.stringify(remaining));
  }
};
