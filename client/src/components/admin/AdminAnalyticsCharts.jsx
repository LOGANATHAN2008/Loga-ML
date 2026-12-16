import { Component } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

const PIE_COLORS = ['#1D4ED8', '#2563EB', '#3B82F6', '#60A5FA', '#0EA5E9'];

const STAGE_LABELS = {
  booking_confirmed: 'Booking Confirmed',
  requirements_approved: 'Requirements Approved',
  development_started: 'Development Started',
  testing: 'Testing',
  completed: 'Completed',
};

class ChartRenderBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex h-full items-center justify-center rounded-xl border border-dashed border-blue-200 bg-slate-50 p-4 text-center text-xs text-slate-500">
          {this.props.fallbackText || 'Chart preview unavailable right now.'}
        </div>
      );
    }
    return this.props.children;
  }
}

export default function AdminAnalyticsCharts({ analytics, onOpenProjects }) {
  const monthlyData = Array.isArray(analytics?.monthlySeries)
    ? analytics.monthlySeries.map((m) => ({
        ...m,
        revenueInr: Math.round((m.revenuePaise || 0) / 100),
      }))
    : [];
  const packageSeries = Array.isArray(analytics?.packageSeries) ? analytics.packageSeries : [];
  const stageDistribution = Array.isArray(analytics?.stageDistribution)
    ? analytics.stageDistribution
    : [];
  const totalStageCount = stageDistribution.reduce((sum, s) => sum + Number(s?.count || 0), 0);

  return (
    <div className="grid gap-4 sm:gap-6 lg:grid-cols-3">
      <div className="card-luxury p-4 sm:p-5">
        <h2 className="font-heading text-sm font-bold text-slate-900 mb-3 sm:mb-4">
          Monthly Revenue (INR)
        </h2>
        <div className="h-52 sm:h-60">
          <ChartRenderBoundary fallbackText="Revenue chart unavailable.">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={monthlyData}>
                <CartesianGrid stroke="rgba(37,99,235,0.12)" />
                <XAxis dataKey="month" stroke="#475569" fontSize={11} />
                <YAxis stroke="#475569" fontSize={11} />
                <Tooltip />
                <Line type="monotone" dataKey="revenueInr" stroke="#2563EB" strokeWidth={2.5} />
              </LineChart>
            </ResponsiveContainer>
          </ChartRenderBoundary>
        </div>
      </div>

      <div className="card-luxury p-5">
        <h2 className="font-heading text-sm font-bold text-slate-900 mb-4">Orders by Package</h2>
        <div className="h-60">
          <ChartRenderBoundary fallbackText="Orders chart unavailable.">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={packageSeries}>
                <CartesianGrid stroke="rgba(37,99,235,0.12)" />
                <XAxis dataKey="package" stroke="#475569" fontSize={11} interval={0} />
                <YAxis stroke="#475569" fontSize={11} allowDecimals={false} />
                <Tooltip />
                <Bar dataKey="orders" fill="#2563EB" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </ChartRenderBoundary>
        </div>
      </div>

      <div className="card-luxury p-5 flex flex-col justify-between">
        <div className="flex items-center justify-between gap-2 mb-3">
          <h2 className="font-heading text-sm font-bold text-slate-900">Project Stages</h2>
          {onOpenProjects && (
            <button
              type="button"
              onClick={onOpenProjects}
              className="text-xs font-semibold text-blue-600 hover:underline"
            >
              {totalStageCount === 0 ? '+ Add Project' : 'Manage'}
            </button>
          )}
        </div>

        {totalStageCount === 0 ? (
          <div className="space-y-3">
            <div className="rounded-xl border border-dashed border-blue-200 bg-slate-50/70 px-3 py-3 text-center">
              <p className="text-xs font-medium text-slate-600">No active projects yet.</p>
              {onOpenProjects && (
                <button
                  type="button"
                  onClick={onOpenProjects}
                  className="mt-2 btn-gold-outline min-h-[32px] px-3 text-[11px]"
                >
                  Create Project
                </button>
              )}
            </div>
            <div className="grid grid-cols-1 gap-1.5 text-xs">
              {stageDistribution.map((entry, idx) => (
                <div key={entry.stage || idx} className="flex items-center justify-between text-slate-600">
                  <span className="flex items-center gap-2">
                    <span
                      className="h-2.5 w-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: PIE_COLORS[idx % PIE_COLORS.length] }}
                    />
                    <span>{STAGE_LABELS[entry.stage] || entry.stage}</span>
                  </span>
                  <span className="font-semibold text-slate-900">{entry.count || 0}</span>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="h-44">
              <ChartRenderBoundary fallbackText="Project stages chart unavailable.">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={stageDistribution}
                      dataKey="count"
                      nameKey="stage"
                      innerRadius={40}
                      outerRadius={68}
                    >
                      {stageDistribution.map((entry, idx) => (
                        <Cell key={entry.stage || idx} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(val, name) => [val, STAGE_LABELS[name] || name]}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </ChartRenderBoundary>
            </div>
            <div className="grid grid-cols-1 gap-1 text-[11px]">
              {stageDistribution.map((entry, idx) => (
                <div key={entry.stage || idx} className="flex items-center justify-between text-slate-600">
                  <span className="flex items-center gap-2">
                    <span
                      className="h-2.5 w-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: PIE_COLORS[idx % PIE_COLORS.length] }}
                    />
                    <span>{STAGE_LABELS[entry.stage] || entry.stage}</span>
                  </span>
                  <span className="font-semibold text-slate-900">{entry.count || 0}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
