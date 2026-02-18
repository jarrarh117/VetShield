import React, { useEffect, useState } from 'react';
import { User as FirebaseUser } from 'firebase/auth';
import { calculateAnalytics, AnalyticsData } from '../lib/firestore';
import { 
  ArrowLeft, 
  TrendingUp, 
  TrendingDown,
  Activity,
  PieChart,
  BarChart3,
  Calendar,
  AlertTriangle,
  CheckCircle2,
  Loader2
} from 'lucide-react';

interface InsightsProps {
  onBack: () => void;
  user: FirebaseUser;
}

const Insights: React.FC<InsightsProps> = ({ onBack, user }) => {
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadAnalytics();
  }, [user.uid]);

  const loadAnalytics = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await calculateAnalytics(user.uid);
      setAnalytics(data);
    } catch (err: any) {
      console.error('Error loading analytics:', err);
      setError('Failed to load analytics data');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <Loader2 className="h-8 w-8 text-violet-500 animate-spin mx-auto mb-4" />
          <p className="text-slate-400 text-sm">Loading insights...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="space-y-6 animate-fade-in">
        <div className="flex items-center gap-4">
          <button
            onClick={onBack}
            className="p-3 rounded-xl bg-white/5 border border-white/10 hover:bg-white/10 transition-all group"
          >
            <ArrowLeft className="h-5 w-5 text-slate-400 group-hover:text-white group-hover:-translate-x-1 transition-all" />
          </button>
          <div>
            <h1 className="text-3xl font-black text-white tracking-tight flex items-center gap-3">
              <div className="p-2 bg-gradient-to-br from-emerald-600 to-green-600 rounded-xl">
                <TrendingUp className="h-6 w-6 text-white" />
              </div>
              Health Insights
            </h1>
          </div>
        </div>
        <div className="rounded-2xl bg-red-500/10 border border-red-500/20 p-8 text-center backdrop-blur-sm">
          <AlertTriangle className="h-12 w-12 text-red-400 mx-auto mb-4" />
          <p className="text-red-300 text-sm font-semibold mb-2">{error}</p>
          <button
            onClick={loadAnalytics}
            className="mt-4 px-6 py-3 bg-red-500/20 hover:bg-red-500/30 text-red-300 rounded-xl font-semibold transition-all"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  if (!analytics || analytics.totalDiagnoses === 0) {
    return (
      <div className="space-y-6 animate-fade-in">
        <div className="flex items-center gap-4">
          <button
            onClick={onBack}
            className="p-3 rounded-xl bg-white/5 border border-white/10 hover:bg-white/10 transition-all group"
          >
            <ArrowLeft className="h-5 w-5 text-slate-400 group-hover:text-white group-hover:-translate-x-1 transition-all" />
          </button>
          <div>
            <h1 className="text-3xl font-black text-white tracking-tight flex items-center gap-3">
              <div className="p-2 bg-gradient-to-br from-emerald-600 to-green-600 rounded-xl">
                <TrendingUp className="h-6 w-6 text-white" />
              </div>
              Health Insights
            </h1>
          </div>
        </div>
        <div className="rounded-2xl bg-white/5 border border-white/10 p-12 text-center backdrop-blur-sm">
          <Activity className="h-12 w-12 text-slate-600 mx-auto mb-4" />
          <p className="text-slate-400 text-sm font-medium">No data available yet</p>
          <p className="text-slate-500 text-xs mt-1">Create your first diagnosis to see insights</p>
        </div>
      </div>
    );
  }

  const dangerousRate = analytics.totalDiagnoses > 0 
    ? Math.round((analytics.dangerousCount / analytics.totalDiagnoses) * 100)
    : 0;
  const safeRate = 100 - dangerousRate;

  // Get last 3 months of data
  const monthlyData = Object.entries(analytics.monthlyStats)
    .sort(([a], [b]) => b.localeCompare(a))
    .slice(0, 3)
    .reverse()
    .map(([month, data]) => ({
      month: new Date(month + '-01').toLocaleDateString('en-US', { month: 'short' }),
      count: data.count
    }));

  // Get top diagnoses
  const diagnosisBreakdown = Object.entries(analytics.diagnosisBreakdown)
    .sort(([, a], [, b]) => b - a)
    .slice(0, 5)
    .map(([name, count]) => ({
      name,
      count,
      percentage: Math.round((count / analytics.totalDiagnoses) * 100),
      color: ['from-violet-600 to-purple-600', 'from-blue-600 to-cyan-600', 'from-emerald-600 to-green-600', 'from-amber-600 to-orange-600', 'from-red-600 to-pink-600'][Math.floor(Math.random() * 5)]
    }));

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-center gap-4">
        <button
          onClick={onBack}
          className="p-3 rounded-xl bg-white/5 border border-white/10 hover:bg-white/10 transition-all group"
        >
          <ArrowLeft className="h-5 w-5 text-slate-400 group-hover:text-white group-hover:-translate-x-1 transition-all" />
        </button>
        <div>
          <h1 className="text-3xl font-black text-white tracking-tight flex items-center gap-3">
            <div className="p-2 bg-gradient-to-br from-emerald-600 to-green-600 rounded-xl">
              <TrendingUp className="h-6 w-6 text-white" />
            </div>
            Health Insights
          </h1>
          <p className="text-slate-400 text-sm font-medium mt-1">
            Track and analyze pet health trends
          </p>
        </div>
      </div>

      {/* Key Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl bg-violet-500/10 border border-violet-500/20 p-6 backdrop-blur-sm">
          <div className="flex items-center justify-between mb-3">
            <Activity className="h-5 w-5 text-violet-400" />
            <TrendingUp className="h-4 w-4 text-emerald-400" />
          </div>
          <p className="text-3xl font-black text-white mb-1">{analytics.totalDiagnoses}</p>
          <p className="text-xs text-slate-400 font-medium uppercase tracking-wider">Total Diagnoses</p>
        </div>

        <div className="rounded-2xl bg-red-500/10 border border-red-500/20 p-6 backdrop-blur-sm">
          <div className="flex items-center justify-between mb-3">
            <AlertTriangle className="h-5 w-5 text-red-400" />
            <span className="text-xs font-bold text-red-300">{dangerousRate}%</span>
          </div>
          <p className="text-3xl font-black text-white mb-1">{analytics.dangerousCount}</p>
          <p className="text-xs text-slate-400 font-medium uppercase tracking-wider">Dangerous Cases</p>
        </div>

        <div className="rounded-2xl bg-emerald-500/10 border border-emerald-500/20 p-6 backdrop-blur-sm">
          <div className="flex items-center justify-between mb-3">
            <CheckCircle2 className="h-5 w-5 text-emerald-400" />
            <span className="text-xs font-bold text-emerald-300">{safeRate}%</span>
          </div>
          <p className="text-3xl font-black text-white mb-1">{analytics.safeCount}</p>
          <p className="text-xs text-slate-400 font-medium uppercase tracking-wider">Safe Cases</p>
        </div>

        <div className="rounded-2xl bg-blue-500/10 border border-blue-500/20 p-6 backdrop-blur-sm">
          <div className="flex items-center justify-between mb-3">
            <Activity className="h-5 w-5 text-blue-400" />
            <TrendingDown className="h-4 w-4 text-emerald-400" />
          </div>
          <p className="text-3xl font-black text-white mb-1">{(analytics.avgResponseTime / 1000).toFixed(1)}s</p>
          <p className="text-xs text-slate-400 font-medium uppercase tracking-wider">Avg Response</p>
        </div>
      </div>

      {/* Monthly Trend */}
      <div className="rounded-2xl bg-white/5 border border-white/10 p-6 backdrop-blur-sm">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-black text-white flex items-center gap-2">
            <BarChart3 className="h-5 w-5 text-violet-400" />
            Monthly Trend
          </h2>
          <button className="flex items-center gap-2 px-3 py-2 rounded-lg bg-white/5 border border-white/10 hover:bg-white/10 transition-all text-sm font-semibold text-slate-400 hover:text-white">
            <Calendar className="h-4 w-4" />
            Last 3 Months
          </button>
        </div>
        <div className="flex items-end justify-between gap-4 h-48">
          {monthlyData.map((data, index) => {
            const maxCount = Math.max(...monthlyData.map(d => d.count));
            const height = maxCount > 0 ? (data.count / maxCount) * 100 : 0;
            return (
              <div key={index} className="flex-1 flex flex-col items-center gap-3">
                <div className="w-full flex items-end justify-center h-full">
                  <div
                    className="w-full bg-gradient-to-t from-violet-600 to-indigo-600 rounded-t-xl transition-all duration-1000 hover:from-violet-500 hover:to-indigo-500 cursor-pointer relative group"
                    style={{ height: `${height}%`, minHeight: data.count > 0 ? '20px' : '0' }}
                  >
                    {data.count > 0 && (
                      <span className="absolute -top-8 left-1/2 -translate-x-1/2 text-sm font-bold text-white opacity-0 group-hover:opacity-100 transition-opacity">
                        {data.count}
                      </span>
                    )}
                  </div>
                </div>
                <span className="text-xs font-bold text-slate-400 uppercase">{data.month}</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Diagnosis Breakdown */}
      <div className="rounded-2xl bg-white/5 border border-white/10 p-6 backdrop-blur-sm">
        <h2 className="text-xl font-black text-white mb-6 flex items-center gap-2">
          <PieChart className="h-5 w-5 text-violet-400" />
          Diagnosis Breakdown
        </h2>
        <div className="space-y-4">
          {diagnosisBreakdown.map((item, index) => (
            <div key={index} className="space-y-2">
              <div className="flex items-center justify-between text-sm">
                <span className="text-white font-semibold">{item.name}</span>
                <span className="text-slate-400 font-medium">{item.count} cases ({item.percentage}%)</span>
              </div>
              <div className="h-3 bg-slate-800 rounded-full overflow-hidden">
                <div
                  className={`h-full bg-gradient-to-r ${item.color} rounded-full transition-all duration-1000`}
                  style={{ width: `${item.percentage}%` }}
                ></div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Most Common Diagnosis */}
      <div className="rounded-2xl bg-gradient-to-br from-violet-600/10 via-purple-600/10 to-indigo-600/10 border border-white/10 p-6 backdrop-blur-sm">
        <div className="flex items-start gap-4">
          <div className="p-3 bg-gradient-to-br from-violet-600 to-indigo-600 rounded-xl shadow-lg">
            <TrendingUp className="h-6 w-6 text-white" />
          </div>
          <div>
            <p className="text-xs text-slate-400 font-bold uppercase tracking-wider mb-2">Most Common Diagnosis</p>
            <p className="text-2xl font-black text-white mb-2">{analytics.mostCommonDiagnosis}</p>
            <p className="text-slate-300 text-sm">
              Appears in {diagnosisBreakdown[0]?.percentage || 0}% of all diagnoses
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Insights;
