import React, { useState, useEffect } from 'react';
import { User as FirebaseUser } from 'firebase/auth';
import { getUserDiagnoses, DiagnosisData, deleteDiagnosis } from '../lib/firestore';
import { 
  ArrowLeft, 
  Calendar, 
  Filter,
  Search,
  FileText,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Trash2,
  Loader2,
  AlertCircle,
  Download
} from 'lucide-react';

interface HistoryProps {
  onBack: () => void;
  user: FirebaseUser;
}

const History: React.FC<HistoryProps> = ({ onBack, user }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState('all');
  const [diagnoses, setDiagnoses] = useState<DiagnosisData[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  useEffect(() => {
    loadDiagnoses();
  }, [user.uid]);

  const loadDiagnoses = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await getUserDiagnoses(user.uid);
      setDiagnoses(data);
    } catch (err: any) {
      console.error('Error loading diagnoses:', err);
      setError(err.message || 'Failed to load diagnoses. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (diagnosisId: string) => {
    if (!window.confirm('Are you sure you want to delete this diagnosis? This action cannot be undone.')) {
      return;
    }

    try {
      setDeletingId(diagnosisId);
      setError(null);
      await deleteDiagnosis(diagnosisId);
      setDiagnoses(diagnoses.filter(d => d.diagnosisId !== diagnosisId));
    } catch (err: any) {
      console.error('Error deleting diagnosis:', err);
      setError(err.message || 'Failed to delete diagnosis. Please try again.');
      setTimeout(() => setError(null), 5000);
    } finally {
      setDeletingId(null);
    }
  };

  const handleExport = () => {
    const exportData = filteredHistory.map(item => ({
      date: item.createdAt.toDate().toISOString(),
      species: item.species,
      breed: item.breed,
      age: item.age,
      symptoms: item.symptoms,
      diagnosis: item.diagnosis,
      diagnosisConfidence: item.diagnosisConfidence,
      emergency: item.emergency,
      emergencyConfidence: item.emergencyConfidence,
      recommendation: item.recommendation
    }));

    const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `vetshield-history-${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const filteredHistory = diagnoses.filter(item => {
    const matchesSearch = item.symptoms.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         item.diagnosis.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesFilter = filterType === 'all' || 
                         (filterType === 'dangerous' && item.emergency === 'Dangerous') ||
                         (filterType === 'safe' && item.emergency === 'Safe');
    return matchesSearch && matchesFilter;
  });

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
            <div className="p-2 bg-gradient-to-br from-blue-600 to-cyan-600 rounded-xl">
              <FileText className="h-6 w-6 text-white" />
            </div>
            Diagnosis History
          </h1>
          <p className="text-slate-400 text-sm font-medium mt-1">
            View and manage past diagnoses
          </p>
        </div>
      </div>

      {/* Error Message */}
      {error && (
        <div className="rounded-2xl bg-red-500/10 border border-red-500/20 p-4 backdrop-blur-sm animate-fade-in">
          <div className="flex gap-3">
            <AlertCircle className="h-5 w-5 text-red-400 shrink-0 mt-0.5" />
            <div>
              <p className="text-red-300 text-sm font-semibold mb-1">Error</p>
              <p className="text-red-200/70 text-xs">{error}</p>
            </div>
          </div>
        </div>
      )}

      {/* Search and Filter */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Search */}
        <div className="relative md:col-span-2">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-500" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search symptoms or diagnosis..."
            className="w-full bg-slate-950/50 border border-white/10 rounded-xl py-4 pl-12 pr-4 text-white text-sm focus:outline-none focus:ring-2 focus:ring-violet-500/40 focus:border-violet-500/50 transition-all placeholder-slate-600"
          />
        </div>

        {/* Filter and Export */}
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Filter className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-500" />
            <select
              value={filterType}
              onChange={(e) => setFilterType(e.target.value)}
              className="w-full bg-slate-950/50 border border-white/10 rounded-xl py-4 pl-12 pr-4 text-white text-sm focus:outline-none focus:ring-2 focus:ring-violet-500/40 focus:border-violet-500/50 transition-all appearance-none cursor-pointer"
            >
              <option value="all">All Cases</option>
              <option value="dangerous">Dangerous Only</option>
              <option value="safe">Safe Only</option>
            </select>
          </div>
          
          {filteredHistory.length > 0 && (
            <button
              onClick={handleExport}
              className="px-4 py-4 bg-violet-600 hover:bg-violet-700 text-white rounded-xl transition-all flex items-center gap-2 font-semibold text-sm"
              title="Export to JSON"
            >
              <Download className="h-4 w-4" />
              <span className="hidden sm:inline">Export</span>
            </button>
          )}
        </div>
      </div>

      {/* History List */}
      <div className="space-y-4">
        {loading ? (
          <div className="rounded-2xl bg-white/5 border border-white/10 p-12 text-center backdrop-blur-sm">
            <Loader2 className="h-8 w-8 text-violet-500 animate-spin mx-auto mb-4" />
            <p className="text-slate-400 text-sm font-medium">Loading diagnoses...</p>
          </div>
        ) : filteredHistory.length === 0 ? (
          <div className="rounded-2xl bg-white/5 border border-white/10 p-12 text-center backdrop-blur-sm">
            <div className="inline-flex p-4 rounded-full bg-slate-800/50 mb-4">
              <FileText className="h-8 w-8 text-slate-600" />
            </div>
            <p className="text-slate-400 text-sm font-medium">
              {diagnoses.length === 0 ? 'No diagnoses yet' : 'No diagnoses found'}
            </p>
            <p className="text-slate-500 text-xs mt-1">
              {diagnoses.length === 0 ? 'Create your first diagnosis to get started' : 'Try adjusting your search or filters'}
            </p>
          </div>
        ) : (
          filteredHistory.map((item) => {
            const date = item.createdAt.toDate();
            const formattedDate = date.toLocaleDateString('en-US', { 
              month: 'short', 
              day: 'numeric', 
              year: 'numeric' 
            });
            const formattedTime = date.toLocaleTimeString('en-US', {
              hour: '2-digit',
              minute: '2-digit'
            });

            return (
              <div
                key={item.diagnosisId}
                className="group rounded-2xl bg-white/5 border border-white/10 p-6 backdrop-blur-sm hover:bg-white/10 hover:border-white/20 transition-all duration-300"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1">
                    {/* Date and Time */}
                    <div className="flex items-center gap-4 mb-3">
                      <div className="flex items-center gap-2 text-slate-400 text-xs">
                        <Calendar className="h-4 w-4" />
                        <span>{formattedDate}</span>
                      </div>
                      <div className="flex items-center gap-2 text-slate-400 text-xs">
                        <Clock className="h-4 w-4" />
                        <span>{formattedTime}</span>
                      </div>
                    </div>

                    {/* Emergency Badge */}
                    <div className="flex items-center gap-3 mb-3">
                      <span className={`inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-bold ${
                        item.emergency === 'Dangerous'
                          ? 'bg-red-500/20 text-red-300 border border-red-500/30'
                          : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                      }`}>
                        {item.emergency === 'Dangerous' ? (
                          <AlertTriangle className="h-3 w-3" />
                        ) : (
                          <CheckCircle2 className="h-3 w-3" />
                        )}
                        {item.emergency}
                      </span>
                      <span className="text-slate-500 text-xs">•</span>
                      <span className="text-slate-400 text-xs font-medium">{item.breed}</span>
                    </div>

                    {/* Diagnosis */}
                    <h3 className="text-lg font-bold text-white mb-2">{item.diagnosis}</h3>
                    <p className="text-slate-400 text-sm mb-3 line-clamp-2">{item.symptoms}</p>

                    {/* Confidence */}
                    <div className="flex items-center gap-2">
                      <div className="flex-1 h-2 bg-slate-800 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-r from-violet-600 to-indigo-600 rounded-full transition-all duration-1000"
                          style={{ width: `${item.diagnosisConfidence * 100}%` }}
                        ></div>
                      </div>
                      <span className="text-xs font-bold text-slate-400">
                        {(item.diagnosisConfidence * 100).toFixed(0)}%
                      </span>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex flex-col gap-2">
                    <button 
                      onClick={() => handleDelete(item.diagnosisId!)}
                      disabled={deletingId === item.diagnosisId}
                      className="p-2 rounded-lg bg-red-500/10 border border-red-500/20 hover:bg-red-500/20 transition-all group/btn disabled:opacity-50 disabled:cursor-not-allowed"
                      title="Delete diagnosis"
                    >
                      {deletingId === item.diagnosisId ? (
                        <Loader2 className="h-4 w-4 text-red-400 animate-spin" />
                      ) : (
                        <Trash2 className="h-4 w-4 text-red-400 group-hover/btn:text-red-300 transition-colors" />
                      )}
                    </button>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Stats Summary */}
      {filteredHistory.length > 0 && (
        <div className="grid grid-cols-3 gap-4">
          <div className="rounded-xl bg-white/5 border border-white/10 p-4 text-center backdrop-blur-sm">
            <p className="text-2xl font-black text-white">{filteredHistory.length}</p>
            <p className="text-xs text-slate-400 font-medium uppercase tracking-wider mt-1">Total</p>
          </div>
          <div className="rounded-xl bg-red-500/10 border border-red-500/20 p-4 text-center backdrop-blur-sm">
            <p className="text-2xl font-black text-red-400">
              {filteredHistory.filter(i => i.emergency === 'Dangerous').length}
            </p>
            <p className="text-xs text-red-300/70 font-medium uppercase tracking-wider mt-1">Dangerous</p>
          </div>
          <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/20 p-4 text-center backdrop-blur-sm">
            <p className="text-2xl font-black text-emerald-400">
              {filteredHistory.filter(i => i.emergency === 'Safe').length}
            </p>
            <p className="text-xs text-emerald-300/70 font-medium uppercase tracking-wider mt-1">Safe</p>
          </div>
        </div>
      )}
    </div>
  );
};

export default History;
