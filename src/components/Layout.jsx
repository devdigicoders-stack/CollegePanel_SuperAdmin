import { useState, useEffect } from 'react';
import { 
  Menu, User, ChevronDown, Home,
  Building2, FileText, 
  Plus, X, LogOut, AlertTriangle, Sparkles, Mail
} from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import axiosInstance, { getAssetUrl } from '../utils/axiosInstance';

const ROUTE_TITLES = [
  { prefix: '/all-colleges', title: 'All Colleges' },
  { prefix: '/create-college', title: 'Create College' },
  { prefix: '/edit-college', title: 'Edit College' },
  { prefix: '/college-details', title: 'College Details' },
  { prefix: '/upgrade-requests', title: 'Upgrade Requests' },
  { prefix: '/enquiries', title: 'Website Enquiries & Leads' },
  { prefix: '/master-academics', title: 'Master Academics' },
  { prefix: '/all-admins', title: 'All Admins' },
  { prefix: '/reports', title: 'Reports & Analytics' },
  { prefix: '/profile', title: 'My Profile' }
];

const getPageTitle = (pathname) => {
  const match = ROUTE_TITLES.find((item) => pathname.startsWith(item.prefix));
  return match ? match.title : 'Dashboard';
};

const Layout = ({ children }) => {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const [newEnquiriesCount, setNewEnquiriesCount] = useState(0);
  const location = useLocation();
  const navigate = useNavigate();

  const superadminInfo = JSON.parse(localStorage.getItem('superadmin_info') || '{}');
  const avatarUrl = superadminInfo.profileImage ? getAssetUrl(superadminInfo.profileImage) : null;

  const isActive = (path) => location.pathname === path;
  const isCollegesSectionActive =
    isActive('/all-colleges') ||
    location.pathname.startsWith('/edit-college/') ||
    location.pathname.startsWith('/college-details/');

  // Track unread/new leads badge count
  useEffect(() => {
    const fetchLeadBadge = async () => {
      try {
        const res = await axiosInstance.get('/enquiries/stats');
        if (res.data?.success) {
          setNewEnquiriesCount(res.data.stats.new || 0);
        }
      } catch (e) {}
    };
    const handleStatsSync = (event) => {
      if (event?.detail && typeof event.detail.new === 'number') {
        setNewEnquiriesCount(event.detail.new);
      }
    };
    if (window.location.pathname !== '/enquiries') {
      fetchLeadBadge();
    }

    const handleUpdate = () => fetchLeadBadge();
    window.addEventListener('enquiries_updated', handleUpdate);
    window.addEventListener('new_enquiry_received', handleUpdate);
    window.addEventListener('enquiries_stats_synced', handleStatsSync);
    return () => {
      window.removeEventListener('enquiries_updated', handleUpdate);
      window.removeEventListener('new_enquiry_received', handleUpdate);
      window.removeEventListener('enquiries_stats_synced', handleStatsSync);
    };
  }, []);

  const handleLogoutClick = () => {
    setShowLogoutModal(true);
  };

  const handleLogoutConfirm = () => {
    localStorage.removeItem('superadmin_token');
    localStorage.removeItem('superadmin_info');
    setIsSidebarOpen(false);
    setShowLogoutModal(false);
    navigate('/login');
    toast.success('Logged out successfully!');
  };

  const handleLogoutCancel = () => {
    setShowLogoutModal(false);
  };

  return (
    <div className="flex h-screen bg-[#f3f5f8] overflow-hidden">
      
      {/* Mobile Sidebar Overlay */}
      {isSidebarOpen && (
        <div 
          className="fixed inset-0 bg-black/50 z-40 lg:hidden transition-opacity"
          onClick={() => setIsSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside className={`
        fixed inset-y-0 left-0 z-50 w-[260px] bg-[#05140D] border-r border-emerald-950/40 text-white flex flex-col 
        transition-transform duration-300 ease-in-out lg:static lg:translate-x-0 shrink-0
        ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'}
      `}>
        <div className="flex items-center justify-between h-[72px] border-b border-emerald-900/30 px-3.5">
          <div className="flex-1 bg-white rounded-xl py-1.5 px-3 shadow-md flex items-center justify-between border border-emerald-500/20">
            <img 
              src="/DigiCampus Logo.png" 
              alt="DigiCampusPro Logo" 
              className="h-8 w-auto max-w-[145px] object-contain" 
            />
            <span className="text-[9px] font-black uppercase tracking-wider bg-gradient-to-r from-[#FFA000] to-[#FF6000] text-white px-2 py-0.5 rounded shadow-xs ml-1 font-['Inter']">SUPER</span>
          </div>
          <button 
            className="lg:hidden text-gray-400 hover:text-white ml-2"
            onClick={() => setIsSidebarOpen(false)}
          >
            <X size={20} />
          </button>
        </div>

        <div 
          className="flex-1 overflow-y-auto py-5 custom-scrollbar hide-scrollbar no-scrollbar"
          style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
        >
          <div className="px-4 mb-4">
            <Link to="/dashboard" onClick={() => setIsSidebarOpen(false)}>
              <div className={`flex items-center gap-3 px-4 py-3 rounded-xl cursor-pointer transition-all ${isActive('/dashboard') ? 'bg-gradient-to-r from-[#008744] to-[#00A651] text-white font-bold shadow-md shadow-emerald-950/40' : 'text-slate-300 hover:text-white hover:bg-emerald-950/40'}`}>
                <Home size={20} className={isActive('/dashboard') ? 'text-white' : 'text-emerald-500/70'} />
                <span className={`text-sm font-semibold ${isActive('/dashboard') ? 'text-white' : 'text-gray-300'}`}>Dashboard</span>
              </div>
            </Link>
          </div>

          <div className="mt-6">
            <span className="px-8 text-[11px] font-bold text-emerald-400/70 tracking-wider uppercase">COLLEGES</span>
            <ul className="mt-3 space-y-1.5 px-4">
              <li>
                <Link to="/all-colleges" onClick={() => setIsSidebarOpen(false)}>
                  <div className={`flex items-center justify-between px-4 py-2.5 text-[13px] rounded-lg cursor-pointer transition-all ${isCollegesSectionActive ? 'bg-[#008744]/20 text-emerald-300 font-semibold border border-emerald-500/30' : 'text-gray-300 hover:text-white hover:bg-emerald-950/40'}`}>
                    <div className="flex items-center gap-3">
                      <Building2 size={18} className={isCollegesSectionActive ? 'text-emerald-400' : 'text-gray-400'} />
                      <span className="font-medium">All Colleges</span>
                    </div>
                  </div>
                </Link>
              </li>
              <li>
                <Link to="/create-college" onClick={() => setIsSidebarOpen(false)}>
                  <div className={`flex items-center gap-3 px-4 py-2.5 text-[13px] rounded-lg cursor-pointer transition-all ${isActive('/create-college') ? 'bg-[#008744]/20 text-emerald-300 font-semibold border border-emerald-500/30' : 'text-gray-300 hover:text-white hover:bg-emerald-950/40'}`}>
                    <Plus size={18} className={isActive('/create-college') ? 'text-emerald-400' : 'text-gray-400'} />
                    <span className="font-medium">Create College</span>
                  </div>
                </Link>
              </li>
            </ul>
          </div>

          <div className="mt-8">
            <span className="px-8 text-[11px] font-bold text-[#FFA000] tracking-wider uppercase flex items-center gap-1.5">
              <Sparkles size={11} className="text-[#FFA000]" />
              CAMPUS LICENSING
            </span>
            <ul className="mt-3 space-y-1.5 px-4">
              <li>
                <Link to="/upgrade-requests" onClick={() => setIsSidebarOpen(false)}>
                  <div className={`flex items-center justify-between px-4 py-2.5 text-[13px] rounded-lg cursor-pointer transition-all ${isActive('/upgrade-requests') ? 'bg-gradient-to-r from-orange-500/20 to-emerald-500/20 text-white border border-orange-400/40 font-semibold' : 'text-gray-300 hover:text-white hover:bg-emerald-950/40'}`}>
                    <div className="flex items-center gap-3">
                      <Sparkles size={18} className={isActive('/upgrade-requests') ? 'text-[#FFA000]' : 'text-[#FFA000]/80'} />
                      <span className="font-medium">Upgrade Requests</span>
                    </div>
                    <span className="bg-gradient-to-r from-[#FFA000] to-[#FF6000] text-white font-black text-[9px] px-2 py-0.5 rounded-full uppercase shadow-xs">
                      PRO
                    </span>
                  </div>
                </Link>
              </li>
            </ul>
          </div>

          <div className="mt-8">
            <span className="px-8 text-[11px] font-bold text-emerald-400/70 tracking-wider uppercase flex items-center justify-between">
              <span>GROWTH & LEADS</span>
              {newEnquiriesCount > 0 && (
                <span className="bg-emerald-500 text-white text-[9px] font-bold px-1.5 py-0.2 rounded-full mr-4">
                  {newEnquiriesCount} NEW
                </span>
              )}
            </span>
            <ul className="mt-3 space-y-1.5 px-4">
              <li>
                <Link to="/enquiries" onClick={() => setIsSidebarOpen(false)}>
                  <div className={`flex items-center justify-between px-4 py-2.5 text-[13px] rounded-lg cursor-pointer transition-all ${isActive('/enquiries') ? 'bg-gradient-to-r from-[#008744]/30 to-[#00A651]/20 text-emerald-300 font-semibold border border-emerald-500/40' : 'text-gray-300 hover:text-white hover:bg-emerald-950/40'}`}>
                    <div className="flex items-center gap-3">
                      <Mail size={18} className={isActive('/enquiries') ? 'text-emerald-400' : 'text-gray-400'} />
                      <span className="font-medium">Website Enquiries</span>
                    </div>
                    {newEnquiriesCount > 0 && (
                      <span className="bg-gradient-to-r from-[#FFA000] to-[#FF6000] text-white font-bold text-[10px] px-2 py-0.5 rounded-full shadow-xs animate-pulse">
                        {newEnquiriesCount}
                      </span>
                    )}
                  </div>
                </Link>
              </li>
            </ul>
          </div>

          <div className="mt-8">
            <span className="px-8 text-[11px] font-bold text-emerald-400/70 tracking-wider uppercase">ACADEMICS</span>
            <ul className="mt-3 space-y-1.5 px-4">
              <li>
                <Link to="/master-academics" onClick={() => setIsSidebarOpen(false)}>
                  <div className={`flex items-center justify-between px-4 py-2.5 text-[13px] rounded-lg cursor-pointer transition-all ${isActive('/master-academics') ? 'bg-[#008744]/20 text-emerald-300 font-semibold border border-emerald-500/30' : 'text-gray-300 hover:text-white hover:bg-emerald-950/40'}`}>
                    <div className="flex items-center gap-3">
                      <FileText size={18} className={isActive('/master-academics') ? 'text-emerald-400' : 'text-gray-400'} />
                      <span className="font-medium">Master Data</span>
                    </div>
                  </div>
                </Link>
              </li>
            </ul>
          </div>

          <div className="mt-8">
            <span className="px-8 text-[11px] font-bold text-emerald-400/70 tracking-wider uppercase">COLLEGE ADMINS</span>
            <ul className="mt-3 space-y-1.5 px-4">
              <li>
                <Link to="/all-admins" onClick={() => setIsSidebarOpen(false)}>
                  <div className={`flex items-center justify-between px-4 py-2.5 text-[13px] rounded-lg cursor-pointer transition-all ${isActive('/all-admins') ? 'bg-[#008744]/20 text-emerald-300 font-semibold border border-emerald-500/30' : 'text-gray-300 hover:text-white hover:bg-emerald-950/40'}`}>
                    <div className="flex items-center gap-3">
                      <User size={18} className={isActive('/all-admins') ? 'text-emerald-400' : 'text-gray-400'} />
                      <span className="font-medium">All Admins</span>
                    </div>
                  </div>
                </Link>
              </li>
            </ul>
          </div>

          <div className="mt-8">
            <span className="px-8 text-[11px] font-bold text-emerald-400/70 tracking-wider uppercase">REPORTS</span>
            <ul className="mt-3 space-y-1.5 px-4">
              <li>
                <Link to="/reports" onClick={() => setIsSidebarOpen(false)}>
                  <div className={`flex items-center justify-between px-4 py-2.5 text-[13px] rounded-lg cursor-pointer transition-all ${isActive('/reports') ? 'bg-[#008744]/20 text-emerald-300 font-semibold border border-emerald-500/30' : 'text-gray-300 hover:text-white hover:bg-emerald-950/40'}`}>
                    <div className="flex items-center gap-3">
                      <FileText size={18} className={isActive('/reports') ? 'text-emerald-400' : 'text-gray-400'} />
                      <span className="font-medium">View Reports</span>
                    </div>
                  </div>
                </Link>
              </li>
            </ul>
          </div>
        </div>

        {/* Logout Button - Fixed at bottom */}
        <div className="px-4 py-4 border-t border-emerald-900/40 shrink-0">
          <div onClick={handleLogoutClick} className="flex items-center gap-3 px-4 py-3 rounded-xl cursor-pointer text-red-400 hover:text-white hover:bg-red-500/20 transition-all group">
            <LogOut size={18} className="group-hover:translate-x-0.5 transition-transform" />
            <span className="text-[13px] font-semibold">Logout</span>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-w-0 h-full overflow-hidden relative">
        {/* Header */}
        <header className="h-[70px] bg-white border-b border-gray-200 flex items-center justify-between px-4 sm:px-6 z-10 shrink-0 shadow-sm">
          <div className="flex items-center gap-3 sm:gap-5">
            <button 
              className="lg:hidden p-2 rounded-lg text-gray-600 hover:text-gray-900 hover:bg-gray-100 transition-colors cursor-pointer"
              onClick={() => setIsSidebarOpen(true)}
              aria-label="Open sidebar"
            >
              <Menu size={22} />
            </button>
            <h1 className="text-lg sm:text-xl font-bold text-gray-800 tracking-tight hidden sm:block">
              {getPageTitle(location.pathname)}
            </h1>
          </div>
          
          <div className="flex items-center gap-4 sm:gap-5">
            <Link to="/profile" className="flex items-center gap-2 sm:gap-3 sm:pl-5 sm:border-l border-gray-200 cursor-pointer hover:bg-emerald-50/50 p-1.5 rounded-lg transition-colors">
              <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-emerald-100 flex items-center justify-center overflow-hidden border border-emerald-200 shrink-0">
                {avatarUrl ? (
                  <img src={avatarUrl} alt="Admin" className="w-full h-full object-cover" />
                ) : (
                  <img 
                    src={`https://ui-avatars.com/api/?name=${encodeURIComponent(superadminInfo.name || 'Admin')}&background=008744&color=fff`} 
                    alt="Admin Placeholder" 
                    className="w-full h-full object-cover" 
                  />
                )}
              </div>
              <div className="hidden sm:block">
                <p className="text-[13px] font-bold text-gray-800 leading-tight">{superadminInfo.name}</p>
                <p className="text-[11px] font-semibold text-[#008744]">Super Admin</p>
              </div>
            </Link>
          </div>
        </header>

        {/* Scrollable Page Content */}
        <div className="flex-1 overflow-auto p-4 sm:p-6 bg-[#f8faf9] w-full">
          {children}
        </div>
      </main>

      {/* Logout Confirmation Modal - Full Page */}
      {showLogoutModal && (
        <>
          {/* Backdrop */}
          <div 
            className="fixed inset-0 z-[9998] bg-black/50 backdrop-blur-sm"
            onClick={handleLogoutCancel}
          />
          
          {/* Modal */}
          <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in-95 duration-200">
              
              {/* Header */}
              <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 bg-red-50/50">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-red-100 flex items-center justify-center">
                    <AlertTriangle size={20} className="text-red-600" />
                  </div>
                  <h3 className="font-bold text-gray-800 text-[16px]">Confirm Logout</h3>
                </div>
                <button 
                  onClick={handleLogoutCancel}
                  className="text-gray-400 hover:text-gray-600 transition-colors p-1 hover:bg-gray-100 rounded-lg"
                >
                  <X size={20} />
                </button>
              </div>

              {/* Body */}
              <div className="px-6 py-6">
                <p className="text-[14px] text-gray-600 leading-relaxed">
                  Are you sure you want to logout? You will need to login again to access the superadmin panel.
                </p>
              </div>

              {/* Footer */}
              <div className="flex gap-3 px-6 py-4 bg-gray-50 border-t border-gray-100">
                <button 
                  onClick={handleLogoutCancel}
                  className="flex-1 px-4 py-2.5 text-[13px] font-semibold text-gray-700 bg-white hover:bg-gray-100 border border-gray-200 rounded-lg transition-colors"
                >
                  Cancel
                </button>
                <button 
                  onClick={handleLogoutConfirm}
                  className="flex-1 px-4 py-2.5 text-[13px] font-semibold text-white bg-red-500 hover:bg-red-600 rounded-lg transition-colors shadow-sm"
                >
                  Yes, Logout
                </button>
              </div>

            </div>
          </div>
        </>
      )}

      <style>{`
        @keyframes fade-in {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        @keyframes zoom-in-95 {
          from { transform: scale(0.95); }
          to { transform: scale(1); }
        }
        .animate-in {
          animation: fade-in 0.2s ease-out, zoom-in-95 0.2s ease-out;
        }
      `}</style>
    </div>
  );
};

export default Layout;
