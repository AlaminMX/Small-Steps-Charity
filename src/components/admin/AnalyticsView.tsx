import React from 'react';
import { DollarSign, Ticket, CheckCircle, TrendingUp, PieChart } from 'lucide-react';
import { AdminStats, Order } from '../../types';

interface AnalyticsViewProps {
  stats: AdminStats;
  orders: Order[];
}

export const AnalyticsView: React.FC<AnalyticsViewProps> = ({ stats }) => {
  const totalCapacity = stats.totalTicketsSold + stats.totalTicketsRemaining;
  const inventoryUtilization =
    totalCapacity > 0 ? Math.round((stats.totalTicketsSold / totalCapacity) * 100) : 0;

  const averageOrderValue =
    stats.totalOrders > 0 ? Math.round(stats.totalRevenue / (stats.ordersByStatus.paid || 1)) : 0;

  return (
    <div className="space-y-8 animate-in fade-in duration-300 font-serif">
      {/* Top Header */}
      <div>
        <h2 className="text-2xl font-serif font-medium text-[#EDE5DB]">
          Executive Analytics & Performance
        </h2>
        <p className="text-xs text-[#A89C8F] font-light italic">
          Real-time telemetry and revenue performance derived from database transactions.
        </p>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-[#200C14] border border-[#3B1522] p-5 rounded-[2px] shadow-sm">
          <div className="flex items-center justify-between text-xs text-[#A89C8F] mb-2 font-serif">
            <span className="uppercase tracking-widest">Gross Revenue</span>
            <DollarSign className="w-4 h-4 text-[#C8A251] stroke-[1.5]" />
          </div>
          <div className="text-2xl font-serif font-medium text-[#EDE5DB]">
            ₦{stats.totalRevenue.toLocaleString()}
          </div>
          <span className="text-[10px] text-emerald-400 mt-1 block font-sans">
            100% Charity Directed
          </span>
        </div>

        <div className="bg-[#200C14] border border-[#3B1522] p-5 rounded-[2px] shadow-sm">
          <div className="flex items-center justify-between text-xs text-[#A89C8F] mb-2 font-serif">
            <span className="uppercase tracking-widest">Average Order</span>
            <TrendingUp className="w-4 h-4 text-[#C8A251] stroke-[1.5]" />
          </div>
          <div className="text-2xl font-serif font-medium text-[#EDE5DB]">
            ₦{averageOrderValue.toLocaleString()}
          </div>
          <span className="text-[10px] text-[#A89C8F] mt-1 block font-sans">
            Per Paid Checkout
          </span>
        </div>

        <div className="bg-[#200C14] border border-[#3B1522] p-5 rounded-[2px] shadow-sm">
          <div className="flex items-center justify-between text-xs text-[#A89C8F] mb-2 font-serif">
            <span className="uppercase tracking-widest">Inventory Sold</span>
            <Ticket className="w-4 h-4 text-[#C8A251] stroke-[1.5]" />
          </div>
          <div className="text-2xl font-serif font-medium text-[#EDE5DB]">
            {stats.totalTicketsSold} <span className="text-xs font-normal text-[#A89C8F]">/ {totalCapacity}</span>
          </div>
          <span className="text-[10px] text-[#C8A251] mt-1 block font-sans">
            {inventoryUtilization}% Capacity Reserved
          </span>
        </div>

        <div className="bg-[#200C14] border border-[#3B1522] p-5 rounded-[2px] shadow-sm">
          <div className="flex items-center justify-between text-xs text-[#A89C8F] mb-2 font-serif">
            <span className="uppercase tracking-widest">Check-In Rate</span>
            <CheckCircle className="w-4 h-4 text-emerald-400 stroke-[1.5]" />
          </div>
          <div className="text-2xl font-serif font-medium text-[#EDE5DB]">
            {stats.checkInPercentage}%
          </div>
          <span className="text-[10px] text-[#C7BCAD] mt-1 block font-sans">
            {stats.totalCheckedIn} of {stats.totalAttendees} verified at door
          </span>
        </div>
      </div>

      {/* Ticket Category Utilization Progress Bars */}
      <div className="bg-[#200C14] border border-[#3B1522] p-6 rounded-[2px] space-y-6 shadow-sm">
        <h3 className="text-base font-serif font-medium text-[#EDE5DB] flex items-center gap-2">
          <PieChart className="w-4 h-4 text-[#C8A251] stroke-[1.5]" />
          <span>Category Breakdown & Inventory Utilization</span>
        </h3>

        <div className="space-y-5">
          {stats.revenueByTicketType.map((tt) => {
            const pct = tt.inventory > 0 ? Math.round((tt.soldCount / tt.inventory) * 100) : 0;
            return (
              <div key={tt.ticketTypeName} className="space-y-1.5">
                <div className="flex justify-between text-xs font-serif">
                  <span className="font-medium text-[#EDE5DB]">{tt.ticketTypeName} Pass</span>
                  <span className="text-[#C8A251]">
                    ₦{tt.revenue.toLocaleString()} ({tt.soldCount} of {tt.inventory} sold) • {pct}%
                  </span>
                </div>
                <div className="w-full bg-[#16080E] h-2.5 rounded-[1px] overflow-hidden border border-[#3B1522]">
                  <div
                    className="h-full bg-[#C8A251] transition-all duration-500"
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Order Status Breakdown */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        <div className="bg-[#1C0B12] border border-emerald-900/60 p-4 rounded-[2px] text-center shadow-sm">
          <span className="text-[10px] uppercase tracking-wider text-emerald-400 block mb-1">Paid Orders</span>
          <span className="text-2xl font-serif font-medium text-[#EDE5DB]">{stats.ordersByStatus.paid}</span>
        </div>
        <div className="bg-[#1C0B12] border border-amber-900/60 p-4 rounded-[2px] text-center shadow-sm">
          <span className="text-[10px] uppercase tracking-wider text-amber-400 block mb-1">Pending (15m lock)</span>
          <span className="text-2xl font-serif font-medium text-[#EDE5DB]">{stats.ordersByStatus.pending}</span>
        </div>
        <div className="bg-[#1C0B12] border border-[#3B1522] p-4 rounded-[2px] text-center shadow-sm">
          <span className="text-[10px] uppercase tracking-wider text-[#A89C8F] block mb-1">Expired</span>
          <span className="text-2xl font-serif font-medium text-[#EDE5DB]">{stats.ordersByStatus.expired}</span>
        </div>
        <div className="bg-[#1C0B12] border border-red-900/60 p-4 rounded-[2px] text-center shadow-sm">
          <span className="text-[10px] uppercase tracking-wider text-red-400 block mb-1">Failed</span>
          <span className="text-2xl font-serif font-medium text-[#EDE5DB]">{stats.ordersByStatus.failed}</span>
        </div>
        <div className="bg-[#1C0B12] border border-[#3B1522] p-4 rounded-[2px] text-center shadow-sm">
          <span className="text-[10px] uppercase tracking-wider text-[#A89C8F] block mb-1">Total Created</span>
          <span className="text-2xl font-serif font-medium text-[#EDE5DB]">{stats.totalOrders}</span>
        </div>
      </div>
    </div>
  );
};
