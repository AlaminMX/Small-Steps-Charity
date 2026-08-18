import React, { useRef, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import html2canvas from 'html2canvas';
import { Download, FileText, Send, Check } from 'lucide-react';
import { Ticket } from '../types';
import { generateTicketPDF } from '../lib/pdfGenerator';
import { api } from '../lib/api';

interface TicketPassCardProps {
  ticket: Ticket;
  onResendSuccess?: () => void;
}

export const TicketPassCard: React.FC<TicketPassCardProps> = ({ ticket, onResendSuccess }) => {
  const cardRef = useRef<HTMLDivElement>(null);
  const [isDownloadingImage, setIsDownloadingImage] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [resendStatus, setResendStatus] = useState<'idle' | 'success' | 'failed'>('idle');

  // Download high-resolution PNG image of the ticket
  const handleDownloadImage = async () => {
    if (!cardRef.current) return;
    setIsDownloadingImage(true);
    try {
      const canvas = await html2canvas(cardRef.current, {
        scale: 2.5,
        backgroundColor: '#18090E',
        useCORS: true
      });
      const dataUrl = canvas.toDataURL('image/png');
      const link = document.createElement('a');
      link.download = `SmallSteps_GalaPass_${ticket.attendeeName.replace(/\s+/g, '_')}_${ticket.ticketCode}.png`;
      link.href = dataUrl;
      link.click();
    } catch (err) {
      console.error('Failed to generate ticket image:', err);
    } finally {
      setIsDownloadingImage(false);
    }
  };

  // Download PDF
  const handleDownloadPDF = () => {
    generateTicketPDF(ticket);
  };

  // Resend Email
  const handleResend = async () => {
    setIsResending(true);
    setResendStatus('idle');
    try {
      const result = await api.resendTicketEmail(ticket.orderId);
      if (result.success) {
        setResendStatus('success');
        onResendSuccess?.();
        setTimeout(() => setResendStatus('idle'), 4000);
      } else {
        setResendStatus('failed');
      }
    } catch {
      setResendStatus('failed');
    } finally {
      setIsResending(false);
    }
  };

  const isCheckedIn = ticket.status === 'checked_in';

  return (
    <div className="flex flex-col space-y-4 max-w-md w-full mx-auto font-serif">
      {/* Physical-style Gala Pass Card (for capture & display) */}
      <div
        ref={cardRef}
        className="bg-[#200C14] border border-[#C8A251]/50 rounded-[2px] p-6 sm:p-7 text-[#EDE5DB] shadow-2xl relative overflow-hidden"
      >
        {/* Top Header */}
        <div className="text-center pb-4 border-b border-[#3B1522] mb-5">
          <span className="text-[10px] uppercase tracking-[0.3em] text-[#C8A251] font-medium block mb-1">
            Small Steps Charity Initiative
          </span>
          <h3 className="text-xl sm:text-2xl font-serif font-normal text-[#EDE5DB]">
            The Burgundy Affair
          </h3>
          <p className="text-xs font-serif italic text-[#D8A748] mt-0.5 font-light">
            Beyond the Red Carpet
          </p>
        </div>

        {/* Ticket Tier Banner */}
        <div className="bg-[#16080E] border border-[#3B1522] rounded-[2px] py-2 px-4 mb-5 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-[#C8A251] text-xs">◆</span>
            <span className="text-xs uppercase font-semibold tracking-widest text-[#C8A251]">
              {ticket.ticketTypeName} Admission
            </span>
          </div>
          <span
            className={`text-[10px] uppercase font-semibold tracking-wider px-2.5 py-0.5 rounded-[2px] ${
              isCheckedIn
                ? 'bg-red-950/80 text-red-300 border border-red-800/60'
                : 'bg-emerald-950/80 text-emerald-300 border border-emerald-800/60'
            }`}
          >
            {isCheckedIn ? 'Checked In' : 'Valid Entry'}
          </span>
        </div>

        {/* Attendee Details */}
        <div className="space-y-3 mb-6 bg-[#18090E] p-4 rounded-[2px] border border-[#3B1522]">
          <div>
            <span className="block text-[9px] uppercase tracking-widest text-[#A89C8F]">
              Distinguished Guest
            </span>
            <span className="text-lg font-serif font-medium text-[#EDE5DB]">
              {ticket.attendeeTitle} {ticket.attendeeName}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2 text-xs border-t border-[#3B1522] pt-2.5">
            <div>
              <span className="block text-[9px] uppercase tracking-widest text-[#A89C8F]">Date & Time</span>
              <span className="font-light text-[#EDE5DB]">28 Nov 2026 • 4:00 PM</span>
            </div>
            <div>
              <span className="block text-[9px] uppercase tracking-widest text-[#A89C8F]">Dress Code</span>
              <span className="font-light text-[#EDE5DB]">Black Tie</span>
            </div>
          </div>

          <div className="border-t border-[#3B1522] pt-2 flex items-center justify-between text-xs">
            <span className="text-[9px] uppercase tracking-widest text-[#A89C8F]">Ticket Code</span>
            <span className="font-mono font-medium text-[#C8A251]">{ticket.ticketCode}</span>
          </div>
        </div>

        {/* Scannable High-Contrast QR Code */}
        <div className="flex flex-col items-center justify-center p-4 bg-[#EDE5DB] rounded-[2px] mb-4 border border-[#C8A251]/50">
          <QRCodeSVG
            value={ticket.qrToken}
            size={160}
            level="H"
            bgColor="#EDE5DB"
            fgColor="#16080E"
            className="w-36 h-36 sm:w-40 sm:h-40"
          />
          <span className="text-[10px] font-mono tracking-widest text-[#16080E] font-semibold mt-2">
            OFFICIAL SECURE QR PASS
          </span>
        </div>

        {/* Venue Reminder */}
        <div className="text-center text-xs text-[#A89C8F] font-serif font-light border-t border-[#3B1522] pt-3">
          {ticket.eventDetails?.venueNotes || 'Venue details sent via email.'}
        </div>
      </div>

      {/* Action Buttons: PDF, Image, Resend */}
      <div className="grid grid-cols-3 gap-2">
        <button
          onClick={handleDownloadPDF}
          className="flex flex-col items-center justify-center gap-1.5 p-3 bg-[#200C14] hover:bg-[#2C101C] border border-[#3B1522] hover:border-[#C8A251] text-[#EDE5DB] text-[10px] uppercase tracking-wider font-medium rounded-[2px] transition-all cursor-pointer shadow-sm"
        >
          <FileText className="w-4 h-4 text-[#C8A251] stroke-[1.5]" />
          <span>Download PDF</span>
        </button>

        <button
          onClick={handleDownloadImage}
          disabled={isDownloadingImage}
          className="flex flex-col items-center justify-center gap-1.5 p-3 bg-[#200C14] hover:bg-[#2C101C] border border-[#3B1522] hover:border-[#C8A251] text-[#EDE5DB] text-[10px] uppercase tracking-wider font-medium rounded-[2px] transition-all cursor-pointer disabled:opacity-50 shadow-sm"
        >
          <Download className="w-4 h-4 text-[#C8A251] stroke-[1.5]" />
          <span>{isDownloadingImage ? 'Generating...' : 'Save Image'}</span>
        </button>

        <button
          onClick={handleResend}
          disabled={isResending}
          className="flex flex-col items-center justify-center gap-1.5 p-3 bg-[#200C14] hover:bg-[#2C101C] border border-[#3B1522] hover:border-[#C8A251] text-[#EDE5DB] text-[10px] uppercase tracking-wider font-medium rounded-[2px] transition-all cursor-pointer disabled:opacity-50 shadow-sm"
        >
          {resendStatus === 'success' ? (
            <>
              <Check className="w-4 h-4 text-emerald-400 stroke-[2]" />
              <span className="text-emerald-400">Resent!</span>
            </>
          ) : (
            <>
              <Send className="w-4 h-4 text-[#C8A251] stroke-[1.5]" />
              <span>{isResending ? 'Sending...' : 'Resend Email'}</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
};
