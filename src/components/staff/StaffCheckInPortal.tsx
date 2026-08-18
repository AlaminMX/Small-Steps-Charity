import React, { useState, useEffect, useRef } from 'react';
import { Html5Qrcode } from 'html5-qrcode';
import {
  Camera,
  Keyboard,
  Wifi,
  WifiOff,
  CheckCircle2,
  XCircle,
  AlertOctagon,
  RefreshCw,
  ArrowLeft
} from 'lucide-react';
import { api } from '../../lib/api';
import { offlineStorage } from '../../lib/offlineStorage';

interface StaffCheckInPortalProps {
  onBackToHome: () => void;
  currentUser?: any;
}

export const StaffCheckInPortal: React.FC<StaffCheckInPortalProps> = ({
  onBackToHome,
  currentUser
}) => {
  const [activeTab, setActiveTab] = useState<'camera' | 'manual'>('camera');
  const [manualCode, setManualCode] = useState('');
  const [isOfflineMode, setIsOfflineMode] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [pendingSyncCount, setPendingSyncCount] = useState(0);
  const [lastSyncTime, setLastSyncTime] = useState<string | null>(null);

  // Scan Result State
  const [scanResult, setScanResult] = useState<{
    status: 'success' | 'already_used' | 'invalid';
    message: string;
    ticket?: any;
    scannedAt?: string;
  } | null>(null);

  const [scannerActive, setScannerActive] = useState(false);
  const [scannerError, setScannerError] = useState('');
  const html5QrCodeRef = useRef<Html5Qrcode | null>(null);

  // Staff identity
  const staffUser = {
    id: currentUser?.id || 'staff-01',
    name: currentUser?.displayName || 'Check-In Staff'
  };

  const updatePendingCount = () => {
    const pending = offlineStorage.getPendingSyncs();
    setPendingSyncCount(pending.length);
    setLastSyncTime(offlineStorage.getLastSyncTime());
  };

  useEffect(() => {
    updatePendingCount();
  }, []);

  // Download Manifest for offline capability
  const handleDownloadOfflineManifest = async () => {
    setIsSyncing(true);
    try {
      const manifest = await api.getOfflineManifest();
      offlineStorage.saveManifest(manifest.tickets || []);
      updatePendingCount();
      alert(`Successfully downloaded manifest with ${manifest.tickets?.length || 0} tickets for offline check-in.`);
    } catch (err: any) {
      alert('Failed to download offline manifest: ' + err.message);
    } finally {
      setIsSyncing(false);
    }
  };

  // Synchronize pending offline check-ins back to server
  const handleSyncPendingCheckIns = async () => {
    const pending = offlineStorage.getPendingSyncs();
    if (pending.length === 0) return;

    setIsSyncing(true);
    try {
      const res = await api.syncBatchCheckIns(pending);
      offlineStorage.clearPendingSyncs();
      updatePendingCount();
      alert(`Synchronized ${res.synced} check-in(s) with server. ${res.conflicts > 0 ? `(${res.conflicts} conflicts)` : ''}`);
    } catch (err: any) {
      alert('Sync failed: ' + err.message);
    } finally {
      setIsSyncing(false);
    }
  };

  // Perform Verification
  const processCheckIn = async (identifier: string) => {
    if (!identifier.trim()) return;

    try {
      if (isOfflineMode) {
        const result = offlineStorage.verifyOffline(identifier, staffUser);
        setScanResult(result);
        updatePendingCount();
      } else {
        const result = await api.checkInTicket({
          identifier,
          staffId: staffUser.id,
          staffName: staffUser.name,
          deviceInfo: navigator.userAgent.slice(0, 50)
        });
        setScanResult(result);
      }
    } catch (err: any) {
      setScanResult({
        status: 'invalid',
        message: err.message || 'Verification failed. Please check network connection.'
      });
    }
  };

  // Camera Scanner Lifecycle
  useEffect(() => {
    if (activeTab !== 'camera') {
      stopCameraScanner();
      return;
    }

    let isMounted = true;

    async function startScanner() {
      try {
        setScannerError('');
        const qrScannerId = 'qr-reader-container';
        const element = document.getElementById(qrScannerId);
        if (!element) return;

        if (!html5QrCodeRef.current) {
          html5QrCodeRef.current = new Html5Qrcode(qrScannerId);
        }

        // Check if mediaDevices is supported
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
          if (isMounted) {
            setScannerError('Camera video stream is not supported in this browser environment. Please use manual code entry.');
            setScannerActive(false);
          }
          return;
        }

        const cameras = await Html5Qrcode.getCameras().catch((err: any) => {
          console.warn('Camera device listing notice:', err?.message || err);
          return [];
        });

        if (!cameras || cameras.length === 0) {
          if (isMounted) {
            setScannerError('Camera access was not granted or no camera was found. You can switch to Manual Entry anytime.');
            setScannerActive(false);
          }
          return;
        }

        // Prefer back camera on mobile
        const cameraId = cameras.length > 1 ? cameras[cameras.length - 1].id : cameras[0].id;

        await html5QrCodeRef.current.start(
          cameraId,
          {
            fps: 10,
            qrbox: { width: 250, height: 250 }
          },
          (decodedText) => {
            // Success QR Scan
            processCheckIn(decodedText);
          },
          () => {
            // Ignore frame-by-frame decode noise
          }
        );

        if (isMounted) setScannerActive(true);
      } catch (err: any) {
        // Silently catch permission or hardware errors and display helpful UI notice
        if (isMounted) {
          const isPermission = err?.message?.toLowerCase().includes('permission') || err?.name === 'NotAllowedError';
          setScannerError(
            isPermission
              ? 'Camera permission was not granted. Please allow camera access in your browser or use Manual Entry.'
              : 'Camera unavailable. You can enter the Ticket ID or QR Code manually below.'
          );
          setScannerActive(false);
        }
      }
    }

    startScanner();

    return () => {
      isMounted = false;
      stopCameraScanner();
    };
  }, [activeTab, isOfflineMode]);

  const stopCameraScanner = async () => {
    if (html5QrCodeRef.current && html5QrCodeRef.current.isScanning) {
      try {
        await html5QrCodeRef.current.stop();
      } catch (e) {
        // Silently handle
      }
    }
    setScannerActive(false);
  };

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualCode.trim()) return;
    processCheckIn(manualCode.trim());
    setManualCode('');
  };

  const clearResult = () => {
    setScanResult(null);
  };

  return (
    <div className="min-h-screen bg-[#18090E] text-[#EDE5DB] flex flex-col font-serif">
      {/* Top Header without border */}
      <header className="bg-[#1C0B12] px-4 py-4 flex items-center justify-between shadow-sm">
        <div className="flex items-center gap-3">
          <button
            onClick={onBackToHome}
            className="p-2 hover:bg-[#2C101C] rounded-[2px] text-[#EDE5DB] transition-colors cursor-pointer"
            aria-label="Back to website"
          >
            <ArrowLeft className="w-5 h-5 stroke-[1.5]" />
          </button>
          <div>
            <span className="text-[10px] uppercase tracking-[0.25em] text-[#C8A251] font-semibold block">
              Event Reception Desk
            </span>
            <h1 className="text-base font-medium text-[#EDE5DB]">
              Staff Check-In Scanner
            </h1>
          </div>
        </div>

        {/* Online / Offline Mode Toggle */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => setIsOfflineMode(!isOfflineMode)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-[2px] text-xs font-medium uppercase tracking-wider border transition-all cursor-pointer ${
              isOfflineMode
                ? 'bg-amber-950/80 text-amber-300 border-amber-800/60'
                : 'bg-emerald-950/80 text-emerald-300 border-emerald-800/60'
            }`}
          >
            {isOfflineMode ? <WifiOff className="w-3.5 h-3.5 stroke-[1.5]" /> : <Wifi className="w-3.5 h-3.5 stroke-[1.5]" />}
            <span>{isOfflineMode ? 'Offline Mode' : 'Online'}</span>
          </button>
        </div>
      </header>

      {/* Offline Sync Status Bar if offline or pending */}
      {(isOfflineMode || pendingSyncCount > 0) && (
        <div className="bg-[#200C14] border-b border-[#3B1522] px-4 py-2 flex flex-wrap items-center justify-between text-xs gap-2">
          <div className="flex items-center gap-2 text-[#C7BCAD]">
            <span>Pending Syncs: <strong className="text-[#C8A251]">{pendingSyncCount}</strong></span>
            {lastSyncTime && (
              <span className="text-[10px] text-[#A89C8F] hidden sm:inline">
                • Manifest Cached: {new Date(lastSyncTime).toLocaleTimeString()}
              </span>
            )}
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handleDownloadOfflineManifest}
              disabled={isSyncing}
              className="px-2.5 py-1 bg-[#18090E] border border-[#3B1522] text-[#C8A251] text-[10px] uppercase font-medium rounded-[2px] hover:bg-[#C8A251] hover:text-[#16070B] transition-colors cursor-pointer"
            >
              Update Manifest
            </button>
            {pendingSyncCount > 0 && (
              <button
                onClick={handleSyncPendingCheckIns}
                disabled={isSyncing}
                className="px-2.5 py-1 bg-[#C8A251] text-[#16070B] text-[10px] uppercase font-semibold rounded-[2px] hover:bg-[#D8B468] transition-colors flex items-center gap-1 cursor-pointer"
              >
                <RefreshCw className={`w-3 h-3 stroke-[1.5] ${isSyncing ? 'animate-spin' : ''}`} />
                <span>Sync Now</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* Main View Area */}
      <main className="flex-1 max-w-lg w-full mx-auto p-4 sm:p-6 flex flex-col justify-between">
        {/* Navigation Tabs (Camera vs Manual) */}
        <div className="grid grid-cols-2 gap-2 mb-6 bg-[#16080E] p-1 border border-[#3B1522] rounded-[2px]">
          <button
            onClick={() => setActiveTab('camera')}
            className={`py-2.5 text-xs font-semibold uppercase tracking-widest rounded-[2px] flex items-center justify-center gap-2 transition-all cursor-pointer ${
              activeTab === 'camera'
                ? 'bg-[#C8A251] text-[#16070B]'
                : 'text-[#EDE5DB]/70 hover:text-[#EDE5DB]'
            }`}
          >
            <Camera className="w-4 h-4 stroke-[1.5]" />
            <span>QR Camera</span>
          </button>
          <button
            onClick={() => setActiveTab('manual')}
            className={`py-2.5 text-xs font-semibold uppercase tracking-widest rounded-[2px] flex items-center justify-center gap-2 transition-all cursor-pointer ${
              activeTab === 'manual'
                ? 'bg-[#C8A251] text-[#16070B]'
                : 'text-[#EDE5DB]/70 hover:text-[#EDE5DB]'
            }`}
          >
            <Keyboard className="w-4 h-4 stroke-[1.5]" />
            <span>Manual Code</span>
          </button>
        </div>

        {/* Tab 1: QR Camera View */}
        {activeTab === 'camera' && (
          <div className="flex-1 flex flex-col items-center justify-center">
            <div className="w-full max-w-sm aspect-square bg-[#16080E] border border-[#C8A251]/40 rounded-[2px] overflow-hidden relative shadow-lg">
              <div id="qr-reader-container" className="w-full h-full" />
              {scannerError && (
                <div className="absolute inset-0 bg-[#18090E] p-6 flex flex-col items-center justify-center text-center text-xs text-[#C7BCAD]">
                  <AlertOctagon className="w-8 h-8 text-amber-400 mb-3 stroke-[1.5]" />
                  <p className="mb-4">{scannerError}</p>
                  <button
                    onClick={() => setActiveTab('manual')}
                    className="px-4 py-2 bg-[#C8A251] text-[#16070B] font-semibold text-xs uppercase tracking-wider rounded-[2px]"
                  >
                    Use Manual Input
                  </button>
                </div>
              )}
            </div>
            <p className="text-[11px] text-[#A89C8F] uppercase tracking-widest mt-4 text-center">
              Align guest ticket QR pass inside viewfinder
            </p>
          </div>
        )}

        {/* Tab 2: Manual Ticket Code Entry */}
        {activeTab === 'manual' && (
          <div className="flex-1 flex flex-col justify-center">
            <form onSubmit={handleManualSubmit} className="space-y-4 bg-[#200C14] p-6 border border-[#3B1522] rounded-[2px]">
              <label className="block text-xs uppercase tracking-widest text-[#C8A251] font-semibold">
                Enter Ticket ID or QR Token
              </label>
              <input
                type="text"
                placeholder="e.g. SSCA-2026-EB-84920"
                value={manualCode}
                onChange={(e) => setManualCode(e.target.value)}
                className="w-full bg-[#18090E] border border-[#3B1522] focus:border-[#C8A251] rounded-[2px] px-4 py-3.5 text-base font-mono uppercase text-[#EDE5DB] focus:outline-none transition-colors"
                autoFocus
              />
              <button
                type="submit"
                className="w-full py-3.5 bg-[#C8A251] hover:bg-[#D8B468] text-[#16070B] font-semibold text-xs uppercase tracking-widest rounded-[2px] transition-colors cursor-pointer shadow-sm"
              >
                Verify & Check In
              </button>
            </form>
          </div>
        )}

        {/* Verification Result Modal / Card */}
        {scanResult && (
          <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4">
            <div
              className={`max-w-md w-full rounded-[2px] p-6 text-center border shadow-2xl animate-in zoom-in-95 duration-200 ${
                scanResult.status === 'success'
                  ? 'bg-[#102416] border-emerald-500/70 text-[#EDE5DB]'
                  : scanResult.status === 'already_used'
                  ? 'bg-[#2B140E] border-amber-600/70 text-[#EDE5DB]'
                  : 'bg-[#2B0E14] border-red-600/70 text-[#EDE5DB]'
              }`}
            >
              {/* Status Icon */}
              <div className="mb-4">
                {scanResult.status === 'success' && (
                  <div className="w-16 h-16 bg-emerald-900/50 border border-emerald-400 rounded-full flex items-center justify-center text-emerald-400 mx-auto">
                    <CheckCircle2 className="w-9 h-9 stroke-[1.5]" />
                  </div>
                )}
                {scanResult.status === 'already_used' && (
                  <div className="w-16 h-16 bg-amber-900/50 border border-amber-400 rounded-full flex items-center justify-center text-amber-400 mx-auto">
                    <AlertOctagon className="w-9 h-9 stroke-[1.5]" />
                  </div>
                )}
                {scanResult.status === 'invalid' && (
                  <div className="w-16 h-16 bg-red-900/50 border border-red-400 rounded-full flex items-center justify-center text-red-400 mx-auto">
                    <XCircle className="w-9 h-9 stroke-[1.5]" />
                  </div>
                )}
              </div>

              {/* Status Title */}
              <h2 className="text-2xl font-serif font-medium mb-2">
                {scanResult.status === 'success' && 'CHECK-IN VERIFIED'}
                {scanResult.status === 'already_used' && 'ALREADY USED TICKET'}
                {scanResult.status === 'invalid' && 'INVALID TICKET'}
              </h2>

              <p className="text-sm mb-6 leading-relaxed text-[#C7BCAD]">
                {scanResult.message}
              </p>

              {/* Attendee Details if ticket was identified */}
              {scanResult.ticket && (
                <div className="bg-black/30 border border-[#3B1522] rounded-[2px] p-4 text-left space-y-2 mb-6 text-xs font-serif">
                  <div className="flex justify-between">
                    <span className="text-[#A89C8F]">Guest Name:</span>
                    <span className="font-medium text-sm text-[#EDE5DB]">
                      {scanResult.ticket.attendeeTitle} {scanResult.ticket.attendeeName}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#A89C8F]">Ticket Type:</span>
                    <span className="font-medium text-[#C8A251]">
                      {scanResult.ticket.ticketTypeName}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#A89C8F]">Ticket Code:</span>
                    <span className="font-mono text-[#C8A251]">{scanResult.ticket.ticketCode}</span>
                  </div>
                </div>
              )}

              {/* Clear / Next Guest Button */}
              <button
                onClick={clearResult}
                className="w-full py-3.5 bg-[#C8A251] hover:bg-[#D8B468] text-[#16070B] font-semibold text-xs uppercase tracking-widest rounded-[2px] transition-all cursor-pointer shadow-sm"
              >
                Scan Next Guest
              </button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};
