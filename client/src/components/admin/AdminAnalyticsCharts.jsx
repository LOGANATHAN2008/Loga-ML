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

export default function AdminAnalyticsCharts({ analytics }) {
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
                <XAxis dataKey="package" stroke="#475569" fontSize={11} />
                <YAxis stroke="#475569" fontSize={11} allowDecimals={false} />
                <Tooltip />
                <Bar dataKey="orders" fill="#2563EB" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </ChartRenderBoundary>
        </div>
      </div>

      <div className="card-luxury p-5">
        <h2 className="font-heading text-sm font-bold text-slate-900 mb-4">Project Stages</h2>
        <div className="h-60">
          <ChartRenderBoundary fallbackText="Project stages chart unavailable.">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={stageDistribution}
                  dataKey="count"
                  nameKey="stage"
                  innerRadius={45}
                  outerRadius={75}
                >
                  {stageDistribution.map((entry, idx) => (
                    <Cell key={entry.stage || idx} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </ChartRenderBoundary>
        </div>
      </div>
    </div>
  );
}
