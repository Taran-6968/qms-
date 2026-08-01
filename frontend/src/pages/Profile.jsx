import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { User, Phone, Mail, Lock, Shield, Save, CheckCircle2, Loader2, Info, Camera } from 'lucide-react';
import api from '../services/api';
import toast from 'react-hot-toast';

const Profile = () => {
  const { user, verify } = useAuth();
  
  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    avatar: '',
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  });

  const [loading, setLoading] = useState(false);
  const [isEditing, setIsEditing] = useState(false);

  useEffect(() => {
    if (user) {
      setFormData(prev => ({
        ...prev,
        name: user.name || '',
        phone: user.phone || '',
        avatar: user.avatar || '',
      }));
    }
  }, [user]);

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      if (file.size > 2 * 1024 * 1024) {
        return toast.error("Image size must be less than 2MB.");
      }
      const reader = new FileReader();
      reader.onloadend = () => {
        setFormData({ ...formData, avatar: reader.result });
      };
      reader.readAsDataURL(file);
    }
  };

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (formData.newPassword && formData.newPassword !== formData.confirmPassword) {
      return toast.error("New passwords do not match.");
    }
    if ((formData.newPassword && !formData.currentPassword) || (!formData.newPassword && formData.currentPassword)) {
      return toast.error("Both current and new password are required to change password.");
    }

    setLoading(true);
    try {
      await api.put('/auth/profile', {
        name: formData.name,
        phone: formData.phone,
        avatar: formData.avatar,
        currentPassword: formData.currentPassword,
        newPassword: formData.newPassword
      });
      
      toast.success("Profile updated successfully!");
      setIsEditing(false);
      setFormData(prev => ({ ...prev, currentPassword: '', newPassword: '', confirmPassword: '' }));
      await verify(); // Refresh user data globally
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to update profile.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="nm-fade-in max-w-5xl mx-auto flex flex-col">
      <header className="mb-8 flex justify-between items-end">
        <div>
          <h1 className="text-3xl font-black tracking-tight text-[var(--nm-text)] flex items-center gap-3">
            <User className="h-8 w-8 text-[var(--nm-accent)]" /> My Profile
          </h1>
          <p className="mt-1 text-sm font-semibold tracking-wide text-[var(--nm-text-muted)]">
            Manage your personal details and account security.
          </p>
        </div>
        {!isEditing && (
          <button 
            onClick={() => setIsEditing(true)}
            className="nm-btn-primary px-6 py-2.5 rounded-full text-xs font-black uppercase tracking-widest flex items-center gap-2"
          >
            Edit Profile
          </button>
        )}
      </header>

      <form onSubmit={handleSave} className={`grid md:grid-cols-2 gap-6 ${isEditing ? 'items-start' : ''}`}>
        
        {/* Personal Details Card */}
        <div className="nm-card rounded-[2rem] p-6 md:p-8 space-y-4 flex flex-col">
          <div className="flex items-center gap-3 border-b-2 border-[rgba(163,177,198,0.2)] pb-3 mb-1">
            <div className="w-8 h-8 nm-inset rounded-full flex items-center justify-center text-[var(--nm-accent)]">
              <Info className="h-4 w-4" />
            </div>
            <h2 className="text-sm font-black uppercase tracking-widest text-[var(--nm-text)]">
              Personal Information
            </h2>
          </div>

          <div className="flex flex-col items-center justify-center py-1">
            <div className="relative group">
              <div className="w-20 h-20 rounded-full nm-inset p-1">
                {formData.avatar ? (
                  <img src={formData.avatar} alt="Profile" className="w-full h-full rounded-full object-cover" />
                ) : (
                  <div className="w-full h-full rounded-full bg-[rgba(163,177,198,0.1)] flex items-center justify-center text-[var(--nm-text-muted)]">
                    <User className="w-8 h-8 opacity-50" />
                  </div>
                )}
              </div>
              {isEditing && (
                <label className="absolute bottom-0 right-0 w-7 h-7 nm-btn-primary rounded-full flex items-center justify-center cursor-pointer hover:scale-110 transition-transform shadow-sm">
                  <Camera className="w-3.5 h-3.5" />
                  <input type="file" accept="image/*" className="hidden" onChange={handleFileChange} />
                </label>
              )}
            </div>
            {isEditing && <p className="text-[9px] uppercase font-black tracking-widest text-[var(--nm-text-muted)] mt-2">Upload Picture</p>}
          </div>

          <div className="space-y-4 flex-1">
            <div>
              <label className="block text-xs font-black uppercase tracking-widest text-[var(--nm-text-muted)] mb-1.5 pl-1 flex items-center gap-1.5">
                <User className="h-3 w-3" /> Full Name
              </label>
              <input 
                type="text" 
                name="name"
                value={formData.name}
                onChange={handleChange}
                disabled={!isEditing}
                className="w-full nm-inset px-4 py-3 rounded-xl text-sm font-black text-black focus:outline-none focus:ring-2 focus:ring-[var(--nm-accent)]"
              />
            </div>
            
            <div>
              <label className="block text-xs font-black uppercase tracking-widest text-[var(--nm-text-muted)] mb-1.5 pl-1 flex items-center gap-1.5">
                <Mail className="h-3 w-3" /> Email Address
              </label>
              <input 
                type="email" 
                value={user?.email || ''}
                disabled
                className="w-full nm-inset px-4 py-3 rounded-xl text-sm font-black text-black cursor-not-allowed opacity-80"
                title="Email cannot be changed"
              />
            </div>

            <div>
              <label className="block text-xs font-black uppercase tracking-widest text-[var(--nm-text-muted)] mb-1.5 pl-1 flex items-center gap-1.5">
                <Phone className="h-3 w-3" /> Phone Number
              </label>
              <input 
                type="tel" 
                name="phone"
                value={formData.phone}
                onChange={handleChange}
                disabled={!isEditing}
                placeholder="Add your phone number"
                className="w-full nm-inset px-4 py-3 rounded-xl text-sm font-black text-black focus:outline-none focus:ring-2 focus:ring-[var(--nm-accent)]"
              />
            </div>
          </div>
        </div>

        {/* Right Column Wrapper */}
        <div className={`flex flex-col gap-6 ${!isEditing ? 'h-full' : ''}`}>
          
          {/* Security Card */}
          <div className={`nm-card rounded-[2rem] p-6 md:p-8 space-y-4 flex flex-col ${!isEditing ? 'flex-1' : ''}`}>
          <div className="flex items-center gap-3 border-b-2 border-[rgba(163,177,198,0.2)] pb-3 mb-1">
            <div className="w-8 h-8 nm-inset rounded-full flex items-center justify-center text-[var(--nm-accent-dark)]">
              <Shield className="h-4 w-4" />
            </div>
            <h2 className="text-sm font-black uppercase tracking-widest text-[var(--nm-text)]">
              Account Security
            </h2>
          </div>

          <div className="space-y-4 flex-1">
            {!isEditing ? (
              <div className="flex flex-col items-center justify-center h-full text-center p-5 nm-inset rounded-2xl bg-[rgba(255,255,255,0.2)]">
                <Lock className="h-10 w-10 text-[var(--nm-text-muted)] mb-3 opacity-50" />
                <p className="text-[10px] font-bold text-[var(--nm-text-muted)] mb-1 uppercase tracking-widest">Password Protected</p>
                <p className="text-xs font-semibold text-[var(--nm-text)] max-w-[200px]">
                  Click "Edit Profile" above to change your account password.
                </p>
              </div>
            ) : (
              <>
                <div>
                  <label className="block text-xs font-black uppercase tracking-widest text-[var(--nm-text-muted)] mb-1.5 pl-1 flex items-center gap-1.5">
                    <Lock className="h-3 w-3" /> Current Password
                  </label>
                  <input 
                    type="password" 
                    name="currentPassword"
                    value={formData.currentPassword}
                    onChange={handleChange}
                    placeholder="Enter current password"
                    autoComplete="new-password"
                    className="w-full nm-inset px-4 py-3 rounded-xl text-sm font-bold text-[var(--nm-text)] focus:outline-none focus:ring-2 focus:ring-[var(--nm-accent)]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-black uppercase tracking-widest text-[var(--nm-text-muted)] mb-1.5 pl-1 flex items-center gap-1.5">
                    <Lock className="h-3 w-3" /> New Password
                  </label>
                  <input 
                    type="password" 
                    name="newPassword"
                    value={formData.newPassword}
                    onChange={handleChange}
                    placeholder="Create new password"
                    autoComplete="new-password"
                    className="w-full nm-inset px-4 py-3 rounded-xl text-sm font-bold text-[var(--nm-text)] focus:outline-none focus:ring-2 focus:ring-[var(--nm-accent)]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-black uppercase tracking-widest text-[var(--nm-text-muted)] mb-1.5 pl-1 flex items-center gap-1.5">
                    <CheckCircle2 className="h-3 w-3" /> Confirm New Password
                  </label>
                  <input 
                    type="password" 
                    name="confirmPassword"
                    value={formData.confirmPassword}
                    onChange={handleChange}
                    placeholder="Repeat new password"
                    autoComplete="new-password"
                    className="w-full nm-inset px-4 py-3 rounded-xl text-sm font-bold text-[var(--nm-text)] focus:outline-none focus:ring-2 focus:ring-[var(--nm-accent)]"
                  />
                </div>
              </>
            )}
          </div>
        </div>

        {/* Action Buttons */}
        {isEditing && (
          <div className="flex justify-center gap-4 mt-2">
            <button 
              type="button"
              onClick={() => {
                setIsEditing(false);
                setFormData({
                  name: user.name || '',
                  phone: user.phone || '',
                  avatar: user.avatar || '',
                  currentPassword: '',
                  newPassword: '',
                  confirmPassword: ''
                });
              }}
              className="px-8 py-4 rounded-full font-black uppercase tracking-widest text-xs nm-inset text-[var(--nm-text-muted)] hover:text-[var(--nm-text)] transition-colors"
            >
              Cancel
            </button>
            <button 
              type="submit"
              disabled={loading}
              className="nm-btn-primary px-8 py-4 rounded-full font-black uppercase tracking-widest text-xs flex items-center gap-2 hover:scale-[1.02] active:scale-[0.98] transition-all disabled:opacity-50"
            >
              {loading ? (
                <><Loader2 className="h-4 w-4 animate-spin" /> Saving...</>
              ) : (
                <><Save className="h-4 w-4" /> Save Changes</>
              )}
            </button>
          </div>
        )}
        
        </div>
      </form>
    </section>
  );
};

export default Profile;
