import React, { useState } from 'react';
import { X, Lock, Shield, User, AlertCircle, KeyRound, Eye, EyeOff } from 'lucide-react';
import { api } from '../lib/api';

interface LoginModalProps {
  isOpen: boolean;
  onClose: () => void;
  onLoginSuccess: (user: any) => void;
  initialRole?: 'admin' | 'staff';
}

export const LoginModal: React.FC<LoginModalProps> = ({
  isOpen,
  onClose,
  onLoginSuccess,
  initialRole = 'admin'
}) => {
  const [role, setRole] = useState<'admin' | 'staff'>(initialRole);
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');
    setIsSubmitting(true);

    try {
      const result = await api.login(role, password);
      if (result.success && result.user) {
        onLoginSuccess(result.user);
        onClose();
      } else {
        setErrorMessage('Authentication failed. Please verify your passcode.');
      }
    } catch (err: any) {
      setErrorMessage(err.message || 'Invalid passcode or server error.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRoleChange = (newRole: 'admin' | 'staff') => {
    setRole(newRole);
    setErrorMessage('');
    setPassword('');
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-[#200C14] border border-[#C8A251]/50 rounded-[2px] max-w-md w-full p-7 sm:p-8 shadow-2xl animate-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#3B1522] pb-4 mb-6">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-[2px] bg-[#2C101C] border border-[#C8A251]/40 flex items-center justify-center">
              <Lock className="w-4 h-4 text-[#C8A251]" />
            </div>
            <h2 className="text-xl sm:text-2xl font-serif font-semibold text-[#EDE5DB]">
              Portal Authentication
            </h2>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-[#C7BCAD] hover:text-[#EDE5DB] hover:bg-[#2C101C] rounded-[2px] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Role Toggle */}
        <div className="grid grid-cols-2 gap-2 mb-6 bg-[#16080E] p-1 border border-[#3B1522] rounded-[2px]">
          <button
            type="button"
            onClick={() => handleRoleChange('admin')}
            className={`py-2.5 text-xs sm:text-sm font-serif font-semibold uppercase tracking-wider rounded-[2px] flex items-center justify-center gap-2 transition-all cursor-pointer ${
              role === 'admin'
                ? 'bg-[#C8A251] text-[#16070B] shadow-sm'
                : 'text-[#C7BCAD] hover:text-[#EDE5DB]'
            }`}
          >
            <Shield className="w-4 h-4" />
            <span>Super Admin</span>
          </button>
          <button
            type="button"
            onClick={() => handleRoleChange('staff')}
            className={`py-2.5 text-xs sm:text-sm font-serif font-semibold uppercase tracking-wider rounded-[2px] flex items-center justify-center gap-2 transition-all cursor-pointer ${
              role === 'staff'
                ? 'bg-[#C8A251] text-[#16070B] shadow-sm'
                : 'text-[#C7BCAD] hover:text-[#EDE5DB]'
            }`}
          >
            <User className="w-4 h-4" />
            <span>Check-in Staff</span>
          </button>
        </div>

        {errorMessage && (
          <div className="mb-5 p-3 bg-red-950/80 border border-red-800/60 rounded-[2px] text-red-200 text-sm flex items-center gap-2.5">
            <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="block text-xs uppercase tracking-wider text-[#C7BCAD] font-serif font-medium mb-2">
              Security Access Passcode
            </label>
            <div className="relative">
              <KeyRound className="w-4 h-4 text-[#C8A251] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type={showPassword ? 'text' : 'password'}
                required
                placeholder="Enter Access Passcode"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full bg-[#16080E] border border-[#3B1522] focus:border-[#C8A251] pl-11 pr-11 py-3 text-sm text-[#EDE5DB] rounded-[2px] focus:outline-none transition-colors"
                autoFocus
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide passcode' : 'Show passcode'}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#C7BCAD] hover:text-[#EDE5DB] transition-colors cursor-pointer"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            id="login-submit-btn"
            className="w-full py-3.5 bg-[#C8A251] hover:bg-[#D8B468] text-[#16070B] font-serif font-semibold text-sm uppercase tracking-widest rounded-[2px] transition-all cursor-pointer disabled:opacity-50 mt-4 shadow-md"
          >
            {isSubmitting ? 'Authenticating...' : `Sign in as ${role === 'admin' ? 'Super Admin' : 'Staff'}`}
          </button>
        </form>
      </div>
    </div>
  );
};
