import React, { useState, useEffect } from 'react';
import { User as FirebaseUser } from 'firebase/auth';
import { calculateAnalytics, getUserDiagnoses, DiagnosisData } from '../lib/firestore';
import { 
  Activity, 
  FileText, 
  TrendingUp, 
  Shield, 
  AlertCircle,
  CheckCircle2,
  Clock,
  ArrowRight,
  Sparkles,
  Heart,
  Stethoscope,
  PawPrint,
  Calendar,
  ChevronRight
} from 'lucide-react';

interface DashboardProps {
  user: FirebaseUser;
  onNavigate: (page: string) => void;
}

const Dashboard: React.FC<DashboardProps> = ({ user, onNavigate }) => {
  const [hoveredCard, setHoveredCard] = useState<string | null>(null);
  const [stats, setStats] = useState({
    totalDiagnoses: 0,
    dangerousCount: 0,
    safeCount: 0,
    avgResponseTime: 0
  });
  const [recentDiagnoses, setRecentDiagnoses] = useState<DiagnosisData[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingActivity, setLoadingActivity] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadStats();
    loadRecentActivity();
  }, [user.uid]);

  const loadStats = async () => {
    try {
      setError(null);
      const analytics = await calculateAnalytics(user.uid);
      setStats({
        totalDiagnoses: analytics.totalDiagnoses,
        dangerousCount: analytics.dangerousCount,
        safeCount: analytics.safeCount,
        avgResponseTime: analytics.avgResponseTime / 1000 // Convert to seconds
      });
    } catch (err: any) {
      console.error('Error loading stats:', err);
      setError('Failed to load statistics');
    } finally {
      setLoading(false);
    }
  };

  const loadRecentActivity = async () => {
    try {
      const diagnoses = await getUserDiagnoses(user.uid, 5);
      setRecentDiagnoses(diagnoses);
    } catch (err: any) {
      console.error('Error loading recent activity:', err);
    } finally {
      setLoadingActivity(false);
    }
  };

  const formatDate = (timestamp: any) => {
    if (!timestamp) return '';
    const date = timestamp.toDate();
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  };

  const statsDisplay = [
    { 
      label: 'Total Diagnoses', 
      value: loading ? '...' : stats.totalDiagnoses.toString(), 
      icon: Activity, 
      color: 'from-violet-600 to-purple-600',
      bgGlow: 'bg-violet-500/10',
      borderGlow: 'border-violet-500/20'
    },
    { 
      label: 'Urgent Cases', 
      value: loading ? '...' : stats.dangerousCount.toString(), 
      icon: AlertCircle, 
      color: 'from-red-600 to-orange-600',
      bgGlow: 'bg-red-500/10',
      borderGlow: 'border-red-500/20'
    },
    { 
      label: 'Safe Cases', 
      value: loading ? '...' : stats.safeCount.toString(), 
      icon: CheckCircle2, 
      color: 'from-emerald-600 to-green-600',
      bgGlow: 'bg-emerald-500/10',
      borderGlow: 'border-emerald-500/20'
    },
    { 
      label: 'Avg Response Time', 
      value: loading ? '...' : `${stats.avgResponseTime.toFixed(1)}s`, 
      icon: Clock, 
      color: 'from-blue-600 to-cyan-600',
      bgGlow: 'bg-blue-500/10',
      borderGlow: 'border-blue-500/20'
    }
  ];

  const quickActions = [
    {
      title: 'New Diagnosis',
      description: 'Analyze pet symptoms with AI',
      icon: Stethoscope,
      color: 'from-violet-600 to-indigo-600',
      page: 'diagnosis'
    },
    {
      title: 'View History',
      description: 'Access past diagnoses',
      icon: FileText,
      color: 'from-blue-600 to-cyan-600',
      page: 'history'
    },
    {
      title: 'Health Insights',
      description: 'Track pet health trends',
      icon: TrendingUp,
      color: 'from-emerald-600 to-green-600',
      page: 'insights'
    }
  ];

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Welcome Header */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-violet-600/10 via-purple-600/10 to-indigo-600/10 border border-white/10 p-8 backdrop-blur-xl">
        <div className="absolute top-0 right-0 w-64 h-64 bg-violet-500/20 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2"></div>
        <div className="relative z-10">
          <div className="flex items-center gap-3 mb-4">
            <div className="p-3 bg-gradient-to-br from-violet-600 to-indigo-600 rounded-2xl shadow-lg shadow-violet-500/30">
              <PawPrint className="h-6 w-6 text-white" />
            </div>
            <div>
              <h1 className="text-3xl font-black text-white tracking-tight">
                Welcome back, {user.displayName?.split(' ')[0] || 'User'}!
              </h1>
              <p className="text-slate-400 text-sm font-medium">
                Your pet's health guardian is ready
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 text-emerald-400 text-sm font-semibold">
            <Shield className="h-4 w-4" />
            <span>All systems operational</span>
            <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse"></span>
          </div>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {statsDisplay.map((stat, index) => (
          <div
            key={index}
            className={`group relative overflow-hidden rounded-2xl ${stat.bgGlow} border ${stat.borderGlow} p-6 backdrop-blur-sm transition-all duration-500 hover:scale-105 hover:shadow-2xl cursor-pointer`}
            onMouseEnter={() => setHoveredCard(`stat-${index}`)}
            onMouseLeave={() => setHoveredCard(null)}
          >
            <div className="absolute inset-0 bg-gradient-to-br opacity-0 group-hover:opacity-10 transition-opacity duration-500" 
                 style={{ backgroundImage: `linear-gradient(to bottom right, ${stat.color})` }}></div>
            <div className="relative z-10">
              <div className={`inline-flex p-3 rounded-xl bg-gradient-to-br ${stat.color} shadow-lg mb-4 transform group-hover:scale-110 group-hover:rotate-3 transition-all duration-500`}>
                <stat.icon className="h-5 w-5 text-white" />
              </div>
              <p className="text-slate-400 text-xs font-bold uppercase tracking-wider mb-1">{stat.label}</p>
              <p className="text-3xl font-black text-white">{stat.value}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Quick Actions */}
      <div>
        <h2 className="text-xl font-black text-white mb-4 flex items-center gap-2">
          <Sparkles className="h-5 w-5 text-violet-400" />
          Quick Actions
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {quickActions.map((action, index) => (
            <button
              key={index}
              onClick={() => onNavigate(action.page)}
              className="group relative overflow-hidden rounded-2xl bg-white/5 border border-white/10 p-6 text-left transition-all duration-500 hover:scale-105 hover:bg-white/10 hover:border-white/20 hover:shadow-2xl"
              onMouseEnter={() => setHoveredCard(`action-${index}`)}
              onMouseLeave={() => setHoveredCard(null)}
            >
              <div className={`absolute inset-0 bg-gradient-to-br ${action.color} opacity-0 group-hover:opacity-10 transition-opacity duration-500`}></div>
              <div className="relative z-10">
                <div className={`inline-flex p-3 rounded-xl bg-gradient-to-br ${action.color} shadow-lg mb-4 transform group-hover:scale-110 group-hover:rotate-6 transition-all duration-500`}>
                  <action.icon className="h-6 w-6 text-white" />
                </div>
                <h3 className="text-lg font-bold text-white mb-2">{action.title}</h3>
                <p className="text-slate-400 text-sm mb-4">{action.description}</p>
                <div className="flex items-center gap-2 text-violet-400 font-semibold text-sm group-hover:gap-3 transition-all">
                  <span>Get Started</span>
                  <ArrowRight className="h-4 w-4 transform group-hover:translate-x-1 transition-transform" />
                </div>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Recent Activity */}
      <div className="rounded-2xl bg-white/5 border border-white/10 p-8 backdrop-blur-sm">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-black text-white flex items-center gap-2">
            <Heart className="h-5 w-5 text-red-400" />
            Recent Activity
          </h2>
          {recentDiagnoses.length > 0 && (
            <button
              onClick={() => onNavigate('history')}
              className="text-violet-400 hover:text-violet-300 text-sm font-semibold flex items-center gap-1 transition-colors"
            >
              View All
              <ChevronRight className="h-4 w-4" />
            </button>
          )}
        </div>
        
        {loadingActivity ? (
          <div className="text-center py-12">
            <div className="inline-flex p-4 rounded-full bg-slate-800/50 mb-4">
              <Activity className="h-8 w-8 text-slate-600 animate-pulse" />
            </div>
            <p className="text-slate-400 text-sm font-medium">Loading activity...</p>
          </div>
        ) : recentDiagnoses.length === 0 ? (
          <div className="text-center py-12">
            <div className="inline-flex p-4 rounded-full bg-slate-800/50 mb-4">
              <Activity className="h-8 w-8 text-slate-600" />
            </div>
            <p className="text-slate-400 text-sm font-medium">No recent activity</p>
            <p className="text-slate-500 text-xs mt-1">Start by creating your first diagnosis</p>
            <button
              onClick={() => onNavigate('diagnosis')}
              className="mt-4 px-6 py-2 bg-gradient-to-r from-violet-600 to-indigo-600 hover:shadow-[0_0_20px_rgba(139,92,246,0.3)] text-white text-sm font-semibold rounded-xl transition-all"
            >
              Create Diagnosis
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {recentDiagnoses.map((diagnosis, index) => (
              <div
                key={diagnosis.diagnosisId}
                className="group relative overflow-hidden rounded-xl bg-white/5 border border-white/10 p-4 hover:bg-white/10 hover:border-white/20 transition-all duration-300 cursor-pointer animate-fade-in"
                style={{ animationDelay: `${index * 0.1}s` }}
                onClick={() => onNavigate('history')}
              >
                <div className="flex items-start gap-4">
                  {/* Icon */}
                  <div className={`shrink-0 p-3 rounded-xl ${
                    diagnosis.emergency === 'Dangerous' 
                      ? 'bg-red-500/10 border border-red-500/20' 
                      : 'bg-emerald-500/10 border border-emerald-500/20'
                  }`}>
                    {diagnosis.emergency === 'Dangerous' ? (
                      <AlertCircle className="h-5 w-5 text-red-400" />
                    ) : (
                      <CheckCircle2 className="h-5 w-5 text-emerald-400" />
                    )}
                  </div>
                  
                  {/* Content */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <div>
                        <h3 className="text-white font-bold text-sm mb-1 line-clamp-1">
                          {diagnosis.diagnosis}
                        </h3>
                        <div className="flex items-center gap-3 text-xs text-slate-400">
                          <span className="flex items-center gap-1">
                            <PawPrint className="h-3 w-3" />
                            {diagnosis.species === 'cat' ? '🐱' : '🐶'} {diagnosis.breed}
                          </span>
                          <span className="flex items-center gap-1">
                            <Calendar className="h-3 w-3" />
                            {diagnosis.age} {diagnosis.age === 1 ? 'year' : 'years'}
                          </span>
                        </div>
                      </div>
                      <span className={`shrink-0 px-2 py-1 rounded-lg text-xs font-bold ${
                        diagnosis.emergency === 'Dangerous'
                          ? 'bg-red-500/20 text-red-300'
                          : 'bg-emerald-500/20 text-emerald-300'
                      }`}>
                        {diagnosis.emergency}
                      </span>
                    </div>
                    
                    <p className="text-slate-400 text-xs line-clamp-2 mb-2">
                      {diagnosis.symptoms}
                    </p>
                    
                    <div className="flex items-center justify-between">
                      <span className="text-slate-500 text-xs flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        {formatDate(diagnosis.createdAt)}
                      </span>
                      <ChevronRight className="h-4 w-4 text-slate-500 group-hover:text-violet-400 group-hover:translate-x-1 transition-all" />
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default Dashboard;
