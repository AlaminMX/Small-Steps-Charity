import jsPDF from 'jspdf';
import { Ticket } from '../types';

/**
 * Generate a luxury digital Gala Pass PDF for a ticket
 */
export function generateTicketPDF(ticket: Ticket): void {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: [105, 170] // Elegant invitation/ticket proportion
  });

  // Background: Deep Burgundy
  doc.setFillColor(31, 3, 11);
  doc.rect(0, 0, 105, 170, 'F');

  // Outer Fine Gold Border
  doc.setDrawColor(212, 175, 55);
  doc.setLineWidth(0.8);
  doc.rect(5, 5, 95, 160);

  // Inner Subtle Border
  doc.setDrawColor(153, 101, 21);
  doc.setLineWidth(0.3);
  doc.rect(7, 7, 91, 156);

  // Top Organization Title
  doc.setTextColor(212, 175, 55);
  doc.setFontSize(8);
  doc.setFont('helvetica', 'bold');
  doc.text('SMALL STEPS CHARITY INITIATIVE', 52.5, 15, { align: 'center' });

  // Event Name
  doc.setTextColor(250, 246, 240);
  doc.setFontSize(16);
  doc.setFont('times', 'bold');
  doc.text('THE BURGUNDY AFFAIR', 52.5, 24, { align: 'center' });

  // Theme
  doc.setTextColor(229, 193, 88);
  doc.setFontSize(10);
  doc.setFont('times', 'italic');
  doc.text('Beyond the Red Carpet', 52.5, 30, { align: 'center' });

  // Decorative Divider
  doc.setDrawColor(212, 175, 55);
  doc.setLineWidth(0.4);
  doc.line(20, 34, 85, 34);

  // Ticket Tier Badge Box
  doc.setFillColor(42, 8, 18);
  doc.roundedRect(15, 38, 75, 14, 2, 2, 'FD');
  doc.setTextColor(212, 175, 55);
  doc.setFontSize(11);
  doc.setFont('helvetica', 'bold');
  doc.text(ticket.ticketTypeName.toUpperCase() + ' PASS', 52.5, 47, { align: 'center' });

  // Attendee Information Box
  doc.setFillColor(18, 9, 11);
  doc.roundedRect(12, 56, 81, 38, 2, 2, 'F');
  doc.setDrawColor(212, 175, 55);
  doc.setLineWidth(0.2);
  doc.roundedRect(12, 56, 81, 38, 2, 2, 'D');

  doc.setTextColor(168, 159, 145);
  doc.setFontSize(7);
  doc.setFont('helvetica', 'normal');
  doc.text('DISTINGUISHED GUEST', 16, 62);

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(13);
  doc.setFont('times', 'bold');
  const attendeeDisplay = `${ticket.attendeeTitle} ${ticket.attendeeName}`;
  doc.text(attendeeDisplay, 16, 70);

  doc.setTextColor(168, 159, 145);
  doc.setFontSize(7);
  doc.setFont('helvetica', 'normal');
  doc.text('DATE & TIME', 16, 78);
  doc.text('DRESS CODE', 58, 78);

  doc.setTextColor(250, 246, 240);
  doc.setFontSize(8.5);
  doc.setFont('helvetica', 'bold');
  doc.text('28 NOV 2026 • 4:00 PM', 16, 84);
  doc.text('BLACK TIE', 58, 84);

  doc.text('TICKET ID', 16, 90);
  doc.setTextColor(229, 193, 88);
  doc.setFont('courier', 'bold');
  doc.setFontSize(8.5);
  doc.text(ticket.ticketCode, 34, 90);

  // QR Code Area
  doc.setFillColor(255, 255, 255);
  doc.roundedRect(30, 98, 45, 45, 2, 2, 'F');

  // Draw simulated or rendered QR placeholder text in doc
  doc.setTextColor(0, 0, 0);
  doc.setFontSize(7);
  doc.setFont('courier', 'bold');
  doc.text('OFFICIAL VERIFIED QR', 52.5, 104, { align: 'center' });

  // Center QR token representation
  doc.setFontSize(5);
  doc.text(ticket.qrToken.slice(0, 24), 52.5, 137, { align: 'center' });
  doc.text(ticket.qrToken.slice(24), 52.5, 140, { align: 'center' });

  // Security & Charity Note
  doc.setTextColor(212, 175, 55);
  doc.setFontSize(7);
  doc.setFont('helvetica', 'normal');
  doc.text('Present this digital pass at the entrance.', 52.5, 149, { align: 'center' });

  doc.setTextColor(168, 159, 145);
  doc.setFontSize(6);
  doc.text('Benefiting Girl Child Education & Secondary School Hygiene', 52.5, 154, { align: 'center' });
  doc.text('Strict No-Refund Policy • Non-Transferable after Check-In', 52.5, 158, { align: 'center' });

  // Trigger download
  doc.save(`SmallSteps_${ticket.ticketTypeName}_${ticket.ticketCode}.pdf`);
}

/**
 * Generate Admin Executive Summary PDF Report
 */
export function generateAdminReportPDF(stats: any, event: any): void {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4'
  });

  // Header Banner
  doc.setFillColor(31, 3, 11);
  doc.rect(0, 0, 210, 45, 'F');

  doc.setTextColor(212, 175, 55);
  doc.setFontSize(10);
  doc.setFont('helvetica', 'bold');
  doc.text('SMALL STEPS CHARITY INITIATIVE', 15, 15);

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(18);
  doc.setFont('times', 'bold');
  doc.text(`${event.title} - Gala Executive Report`, 15, 25);

  doc.setTextColor(229, 193, 88);
  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.text(`Generated: ${new Date().toLocaleString()} | Theme: ${event.theme}`, 15, 33);

  // Key Financial & Sales Metrics
  doc.setTextColor(31, 3, 11);
  doc.setFontSize(14);
  doc.setFont('helvetica', 'bold');
  doc.text('Executive Overview', 15, 56);

  doc.setLineWidth(0.3);
  doc.setDrawColor(200, 200, 200);
  doc.line(15, 59, 195, 59);

  // Metric Boxes
  doc.setFillColor(248, 244, 238);
  doc.roundedRect(15, 64, 42, 24, 2, 2, 'F');
  doc.roundedRect(60, 64, 42, 24, 2, 2, 'F');
  doc.roundedRect(105, 64, 42, 24, 2, 2, 'F');
  doc.roundedRect(150, 64, 45, 24, 2, 2, 'F');

  doc.setFontSize(8);
  doc.setTextColor(100, 100, 100);
  doc.text('TOTAL REVENUE', 18, 70);
  doc.text('TICKETS SOLD', 63, 70);
  doc.text('REMAINING', 108, 70);
  doc.text('CHECK-IN RATE', 153, 70);

  doc.setFontSize(12);
  doc.setTextColor(31, 3, 11);
  doc.setFont('helvetica', 'bold');
  doc.text(`₦${stats.totalRevenue.toLocaleString()}`, 18, 80);
  doc.text(`${stats.totalTicketsSold}`, 63, 80);
  doc.text(`${stats.totalTicketsRemaining}`, 108, 80);
  doc.text(`${stats.checkInPercentage}% (${stats.totalCheckedIn})`, 153, 80);

  // Ticket Type Performance
  doc.setFontSize(14);
  doc.text('Ticket Type Breakdown', 15, 100);
  doc.line(15, 103, 195, 103);

  let y = 112;
  doc.setFontSize(9);
  doc.setFont('helvetica', 'bold');
  doc.text('Category', 15, y);
  doc.text('Sold', 70, y);
  doc.text('Remaining', 100, y);
  doc.text('Total Cap', 135, y);
  doc.text('Revenue', 165, y);

  y += 6;
  doc.setFont('helvetica', 'normal');
  stats.revenueByTicketType.forEach((tt: any) => {
    doc.text(tt.ticketTypeName, 15, y);
    doc.text(`${tt.soldCount}`, 70, y);
    doc.text(`${tt.remaining}`, 100, y);
    doc.text(`${tt.inventory}`, 135, y);
    doc.text(`₦${tt.revenue.toLocaleString()}`, 165, y);
    y += 7;
  });

  // Footer
  doc.setFontSize(8);
  doc.setTextColor(150, 150, 150);
  doc.text('Small Steps Charity Initiative • Confidential Administrative Report', 15, 280);

  doc.save(`SmallSteps_Gala_Report_${new Date().toISOString().slice(0, 10)}.pdf`);
}
