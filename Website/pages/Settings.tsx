import React, { useState, useEffect } from 'react';
import { User as FirebaseUser } from 'firebase/auth';
import { updateProfile, updatePassword, EmailAuthProvider, reauthenticateWithCredential, sendEmailVerification } from 'firebase/auth';
import { updateUserDocument } from '../lib/firestore';
import { 
  ArrowLeft, 
  User, 
  Shield, 
  Palette,
  HelpCircle,
  LogOut,
  Save,
  Mail,
  Lock,
  Globe,
  Loader2,
  CheckCircle2,
  AlertCircle,
  Eye,
  EyeOff,
  ExternalLink,
  BookOpen,
  MessageCircle,
  Info
} from 'lucide-react';

interface SettingsProps {
  user: FirebaseUser;
  onBack: () => void;
  onLogout: () => void;
}

const Settings: React.FC<SettingsProps> = ({ user, onBack, onLogout }) => {
  const [activeTab, setActiveTab] = useState('profile');
  
  // Profile state
  const [displayName, setDisplayName] = useState(user.displayName || '');
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileSuccess, setProfileSuccess] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);
  
  // Password change state
  const [showPasswordForm, setShowPasswordForm] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [changingPassword, setChangingPassword] = useState(false);
  const [passwordSuccess, setPasswordSuccess] = useState(false);
  const [passwordError, setPasswordError] = useState<string | null>(null);

  const handleSaveProfile = async () => {
    if (!displayName.trim()) {
      setProfileError('Display name cannot be empty');
      return;
    }

    setSavingProfile(true);
    setProfileError(null);
    setProfileSuccess(false);

    try {
      await updateProfile(user, { displayName: displayName.trim() });
      await updateUserDocument(user.uid, { displayName: displayName.trim() });
      
      setProfileSuccess(true);
      setTimeout(() => setProfileSuccess(false), 3000);
    } catch (error: any) {
      setProfileError(error.message || 'Failed to update profile');
      setTimeout(() => setProfileError(null), 5000);
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (newPassword.length < 6) {
      setPasswordError('Password must be at least 6 characters');
      return;
    }
    
    if (newPassword !== confirmPassword) {
      setPasswordError('Passwords do not match');
      return;
    }

    setChangingPassword(true);
    setPasswordError(null);
    setPasswordSuccess(false);

    try {
      // Re-authenticate user before changing password
      const credential = EmailAuthProvider.credential(
        user.email!,
        currentPassword
      );
      await reauthenticateWithCredential(user, credential);
      
      // Change password
      await updatePassword(user, newPassword);
      
      setPasswordSuccess(true);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setShowPasswordForm(false);
      setTimeout(() => setPasswordSuccess(false), 5000);
    } catch (error: any) {
      if (error.code === 'auth/wrong-password') {
        setPasswordError('Current password is incorrect');
      } else if (error.code === 'auth/weak-password') {
        setPasswordError('Password is too weak');
      } else {
        setPasswordError(error.message || 'Failed to change password');
      }
      setTimeout(() => setPasswordError(null), 5000);
    } finally {
      setChangingPassword(false);
    }
  };

  const handleResendVerification = async () => {
    try {
      await sendEmailVerification(user);
      alert('Verification email sent! Please check your inbox.');
    } catch (error: any) {
      alert(error.message || 'Failed to send verification email');
    }
  };

  const tabs = [
    { id: 'profile', label: 'Profile', icon: User },
    { id: 'security', label: 'Security', icon: Shield },
    { id: 'appearance', label: 'Appearance', icon: Palette },
    { id: 'help', label: 'Help', icon: HelpCircle }
  ];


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
            <div className="p-2 bg-gradient-to-br from-purple-600 to-pink-600 rounded-xl">
              <User className="h-6 w-6 text-white" />
            </div>
            Settings
          </h1>
          <p className="text-slate-400 text-sm font-medium mt-1">
            Manage your account and preferences
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`flex items-center gap-2 px-4 py-3 rounded-xl font-semibold text-sm whitespace-nowrap transition-all ${
              activeTab === tab.id
                ? 'bg-gradient-to-r from-violet-600 to-indigo-600 text-white shadow-lg'
                : 'bg-white/5 text-slate-400 hover:bg-white/10 hover:text-white border border-white/10'
            }`}
          >
            <tab.icon className="h-4 w-4" />
            {tab.label}
          </button>
        ))}
      </div>

      {/* Content */}
      <div className="rounded-2xl bg-white/5 border border-white/10 p-6 backdrop-blur-sm">
        {activeTab === 'profile' && (
          <div className="space-y-6">
            {/* Profile Picture */}
            <div className="flex items-center gap-6">
              <div className="relative">
                <div className="h-24 w-24 rounded-full bg-gradient-to-tr from-violet-600 to-indigo-600 p-1 shadow-2xl">
                  {user.photoURL ? (
                    <img src={user.photoURL} alt="Profile" className="h-full w-full rounded-full object-cover border-4 border-slate-900" />
                  ) : (
                    <div className="h-full w-full rounded-full bg-gradient-to-br from-violet-600 via-purple-600 to-indigo-600 flex items-center justify-center text-3xl font-bold text-white uppercase border-4 border-slate-900 animate-gradient">
                      {user.displayName?.charAt(0) || user.email?.charAt(0)}
                    </div>
                  )}
                </div>
              </div>
              <div>
                <h3 className="text-xl font-bold text-white">{user.displayName || 'User'}</h3>
                <p className="text-slate-400 text-sm">{user.email}</p>
                <span className={`inline-flex items-center gap-1 mt-2 px-2 py-1 rounded-full text-xs font-semibold ${
                  user.emailVerified 
                    ? 'bg-emerald-500/20 text-emerald-300' 
                    : 'bg-amber-500/20 text-amber-300'
                }`}>
                  {user.emailVerified ? '✓ Verified' : '⚠ Unverified'}
                </span>
                {user.providerData[0]?.providerId === 'google.com' && (
                  <p className="text-slate-500 text-xs mt-2">Profile picture from Google account</p>
                )}
              </div>
            </div>

            {/* Profile Form */}
            <div className="space-y-4">
              {profileError && (
                <div className="rounded-xl bg-red-500/10 border border-red-500/20 p-3 flex items-center gap-2">
                  <AlertCircle className="h-4 w-4 text-red-400 shrink-0" />
                  <p className="text-red-300 text-sm">{profileError}</p>
                </div>
              )}
              {profileSuccess && (
                <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/20 p-3 flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
                  <p className="text-emerald-300 text-sm">Profile updated successfully!</p>
                </div>
              )}
              
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">Full Name</label>
                <input
                  type="text"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className="w-full bg-slate-950/50 border border-white/10 rounded-xl p-4 text-white text-sm focus:outline-none focus:ring-2 focus:ring-violet-500/40 focus:border-violet-500/50 transition-all"
                />
              </div>
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">Email Address</label>
                <div className="relative">
                  <Mail className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-500" />
                  <input
                    type="email"
                    value={user.email || ''}
                    disabled
                    className="w-full bg-slate-950/50 border border-white/10 rounded-xl p-4 pl-12 text-slate-500 text-sm cursor-not-allowed"
                  />
                </div>
                {!user.emailVerified && (
                  <button
                    onClick={handleResendVerification}
                    className="text-xs text-violet-400 hover:text-violet-300 font-semibold"
                  >
                    Resend verification email
                  </button>
                )}
              </div>
              <button 
                onClick={handleSaveProfile}
                disabled={savingProfile || displayName === user.displayName}
                className="w-full bg-gradient-to-r from-violet-600 to-indigo-600 hover:shadow-[0_0_20px_rgba(139,92,246,0.3)] text-white font-bold py-4 px-6 rounded-xl transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {savingProfile ? (
                  <>
                    <Loader2 className="h-5 w-5 animate-spin" />
                    Saving...
                  </>
                ) : (
                  <>
                    <Save className="h-5 w-5" />
                    Save Changes
                  </>
                )}
              </button>
            </div>
          </div>
        )}

        {activeTab === 'security' && (
          <div className="space-y-6">
            {passwordSuccess && (
              <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/20 p-3 flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
                <p className="text-emerald-300 text-sm">Password changed successfully!</p>
              </div>
            )}
            {passwordError && (
              <div className="rounded-xl bg-red-500/10 border border-red-500/20 p-3 flex items-center gap-2">
                <AlertCircle className="h-4 w-4 text-red-400 shrink-0" />
                <p className="text-red-300 text-sm">{passwordError}</p>
              </div>
            )}
            
            <div>
              <h3 className="text-lg font-bold text-white mb-4">Security Settings</h3>
              <div className="space-y-4">
                {/* Only show password change for email/password users */}
                {user.providerData[0]?.providerId === 'password' && (
                  <>
                    {!showPasswordForm ? (
                      <button 
                        onClick={() => setShowPasswordForm(true)}
                        className="w-full flex items-center justify-between p-4 rounded-xl bg-white/5 border border-white/10 hover:bg-white/10 transition-all text-left"
                      >
                        <div className="flex items-center gap-3">
                          <Lock className="h-5 w-5 text-violet-400" />
                          <div>
                            <p className="text-white font-semibold">Change Password</p>
                            <p className="text-slate-400 text-sm">Update your account password</p>
                          </div>
                        </div>
                        <ArrowLeft className="h-5 w-5 text-slate-400 rotate-180" />
                      </button>
                    ) : (
                  <form onSubmit={handleChangePassword} className="space-y-4 p-4 rounded-xl bg-white/5 border border-white/10">
                    <div className="flex items-center justify-between mb-4">
                      <h4 className="text-white font-semibold">Change Password</h4>
                      <button
                        type="button"
                        onClick={() => {
                          setShowPasswordForm(false);
                          setCurrentPassword('');
                          setNewPassword('');
                          setConfirmPassword('');
                          setPasswordError(null);
                        }}
                        className="text-slate-400 hover:text-white text-sm"
                      >
                        Cancel
                      </button>
                    </div>
                    
                    <div className="space-y-2">
                      <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">Current Password</label>
                      <div className="relative">
                        <Lock className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-500" />
                        <input
                          type={showCurrentPassword ? 'text' : 'password'}
                          value={currentPassword}
                          onChange={(e) => setCurrentPassword(e.target.value)}
                          required
                          className="w-full bg-slate-950/50 border border-white/10 rounded-xl p-4 pl-12 pr-12 text-white text-sm focus:outline-none focus:ring-2 focus:ring-violet-500/40 focus:border-violet-500/50 transition-all"
                        />
                        <button
                          type="button"
                          onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                          className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-500 hover:text-white"
                        >
                          {showCurrentPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                        </button>
                      </div>
                    </div>
                    
                    <div className="space-y-2">
                      <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">New Password</label>
                      <div className="relative">
                        <Lock className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-500" />
                        <input
                          type={showNewPassword ? 'text' : 'password'}
                          value={newPassword}
                          onChange={(e) => setNewPassword(e.target.value)}
                          required
                          minLength={6}
                          className="w-full bg-slate-950/50 border border-white/10 rounded-xl p-4 pl-12 pr-12 text-white text-sm focus:outline-none focus:ring-2 focus:ring-violet-500/40 focus:border-violet-500/50 transition-all"
                        />
                        <button
                          type="button"
                          onClick={() => setShowNewPassword(!showNewPassword)}
                          className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-500 hover:text-white"
                        >
                          {showNewPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                        </button>
                      </div>
                    </div>
                    
                    <div className="space-y-2">
                      <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">Confirm New Password</label>
                      <div className="relative">
                        <Lock className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-500" />
                        <input
                          type="password"
                          value={confirmPassword}
                          onChange={(e) => setConfirmPassword(e.target.value)}
                          required
                          minLength={6}
                          className="w-full bg-slate-950/50 border border-white/10 rounded-xl p-4 pl-12 text-white text-sm focus:outline-none focus:ring-2 focus:ring-violet-500/40 focus:border-violet-500/50 transition-all"
                        />
                      </div>
                    </div>
                    
                    <button
                      type="submit"
                      disabled={changingPassword}
                      className="w-full bg-gradient-to-r from-violet-600 to-indigo-600 hover:shadow-[0_0_20px_rgba(139,92,246,0.3)] text-white font-bold py-3 px-6 rounded-xl transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {changingPassword ? (
                        <>
                          <Loader2 className="h-5 w-5 animate-spin" />
                          Changing Password...
                        </>
                      ) : (
                        <>
                          <Shield className="h-5 w-5" />
                          Change Password
                        </>
                      )}
                    </button>
                  </form>
                )}
                  </>
                )}
                
                {/* Show info for Google users */}
                {user.providerData[0]?.providerId === 'google.com' && (
                  <div className="p-4 rounded-xl bg-blue-500/10 border border-blue-500/20">
                    <div className="flex items-start gap-3">
                      <Info className="h-5 w-5 text-blue-400 shrink-0 mt-0.5" />
                      <div>
                        <p className="text-blue-300 text-sm font-semibold mb-1">Google Account</p>
                        <p className="text-blue-200/70 text-xs">
                          You signed in with Google. Password management is handled through your Google account settings.
                        </p>
                      </div>
                    </div>
                  </div>
                )}
                
                <div className="p-4 rounded-xl bg-blue-500/10 border border-blue-500/20">
                  <div className="flex items-start gap-3">
                    <Info className="h-5 w-5 text-blue-400 shrink-0 mt-0.5" />
                    <div>
                      <p className="text-blue-300 text-sm font-semibold mb-1">Two-Factor Authentication</p>
                      <p className="text-blue-200/70 text-xs">
                        Two-factor authentication is managed through your Google account if you signed in with Google. 
                        For email/password accounts, this feature is coming soon.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'appearance' && (
          <div className="space-y-6">
            <div>
              <h3 className="text-lg font-bold text-white mb-4">Appearance</h3>
              <div className="space-y-4">
                <div className="p-4 rounded-xl bg-white/5 border border-white/10">
                  <div className="flex items-center gap-3">
                    <Globe className="h-5 w-5 text-blue-400" />
                    <div>
                      <p className="text-white font-semibold">Language</p>
                      <p className="text-slate-400 text-sm">English (US)</p>
                    </div>
                  </div>
                  <p className="text-slate-500 text-xs mt-2">
                    Additional languages coming soon
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'help' && (
          <div className="space-y-6">
            <div>
              <h3 className="text-lg font-bold text-white mb-4">Help & Support</h3>
              <div className="space-y-4">
                <a
                  href="https://github.com/vetshield/docs"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full flex items-center justify-between p-4 rounded-xl bg-white/5 border border-white/10 hover:bg-white/10 transition-all text-left group"
                >
                  <div className="flex items-center gap-3">
                    <BookOpen className="h-5 w-5 text-violet-400" />
                    <div>
                      <p className="text-white font-semibold">Documentation</p>
                      <p className="text-slate-400 text-sm">Learn how to use VetShield</p>
                    </div>
                  </div>
                  <ExternalLink className="h-5 w-5 text-slate-400 group-hover:text-white" />
                </a>
                
                <a
                  href="mailto:support@vetshield.com"
                  className="w-full flex items-center justify-between p-4 rounded-xl bg-white/5 border border-white/10 hover:bg-white/10 transition-all text-left group"
                >
                  <div className="flex items-center gap-3">
                    <MessageCircle className="h-5 w-5 text-emerald-400" />
                    <div>
                      <p className="text-white font-semibold">Contact Support</p>
                      <p className="text-slate-400 text-sm">Get help from our team</p>
                    </div>
                  </div>
                  <ExternalLink className="h-5 w-5 text-slate-400 group-hover:text-white" />
                </a>
                
                <div className="p-4 rounded-xl bg-white/5 border border-white/10">
                  <div className="flex items-center gap-3 mb-2">
                    <Info className="h-5 w-5 text-blue-400" />
                    <div>
                      <p className="text-white font-semibold">About VetShield</p>
                      <p className="text-slate-400 text-sm">Version 1.0.0</p>
                    </div>
                  </div>
                  <p className="text-slate-500 text-xs mt-2">
                    VetShield AI uses a 3-model pipeline (PetBERT, XGBoost, DistilBERT) to provide 
                    accurate veterinary triage and diagnosis. Built with React, TypeScript, Python, and Firebase.
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Logout Button */}
      <button
        onClick={onLogout}
        className="w-full flex items-center justify-center gap-2 py-4 px-4 bg-red-500/10 hover:bg-red-500/20 text-red-400 hover:text-red-300 font-bold rounded-2xl border border-red-500/20 hover:border-red-500/30 transition-all"
      >
        <LogOut className="h-5 w-5" />
        Sign Out
      </button>
    </div>
  );
};

export default Settings;
