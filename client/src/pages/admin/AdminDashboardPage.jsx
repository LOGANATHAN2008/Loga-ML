import { collection, limit, orderBy, query } from 'firebase/firestore';
import {
  Calendar,
  CalendarPlus,
  Check,
  Copy,
  ExternalLink,
  FileText,
  FolderKanban,
  Globe,
  IndianRupee,
  Lock,
  Mail,
  MessageCircle,
  Package,
  Phone,
  RefreshCw,
  Search,
  Share2,
  Shield,
  Trash2,
  TrendingUp,
  Video,
  Wallet,
  X,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { useSearchParams } from 'react-router-dom';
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
import AdminShell, { canAccessAdminSection } from '../../components/admin/AdminShell';
import AdminAdGeneratorPanel from '../../components/admin/panels/AdminAdGeneratorPanel';
import AdminAnnouncementPanel from '../../components/admin/panels/AdminAnnouncementPanel';
import AdminAuditLogPanel from '../../components/admin/panels/AdminAuditLogPanel';
import AdminCommunicationPanel from '../../components/admin/panels/AdminCommunicationPanel';
import AdminFestivalPanel from '../../components/admin/panels/AdminFestivalPanel';
import AdminInquiriesPanel from '../../components/admin/panels/AdminInquiriesPanel';
import AdminIntegrationsPanel from '../../components/admin/panels/AdminIntegrationsPanel';
import AdminInvoicesPanel from '../../components/admin/panels/AdminInvoicesPanel';
import AdminMaintenancePanel from '../../components/admin/panels/AdminMaintenancePanel';
import AdminNavigationSettingsPanel from '../../components/admin/panels/AdminNavigationSettingsPanel';
import AdminNotificationsPanel from '../../components/admin/panels/AdminNotificationsPanel';
import AdminOffersPanel from '../../components/admin/panels/AdminOffersPanel';
import AdminPackagesPanel from '../../components/admin/panels/AdminPackagesPanel';
import AdminPaymentsPanel from '../../components/admin/panels/AdminPaymentsPanel';
import AdminSiteSettingsPanel from '../../components/admin/panels/AdminSiteSettingsPanel';
import AdminThemeSettingsPanel from '../../components/admin/panels/AdminThemeSettingsPanel';
import StatusBadge from '../../components/admin/ui/StatusBadge';
import { db } from '../../config/firebase';
import { useAuth } from '../../context/AuthContext';
import { useCollection, useDoc } from '../../hooks/useFirestore';
import {
  approveProjectRequirements,
  assignProjectDeveloper,
  deleteAdminItem,
  fetchAdminAnalytics,
  fetchAdminCollection,
  fetchAdminInquiries,
  fetchAdminUsers,
  generateBookingMeetApi,
  rebuildAdminSitemap,
  refundAdminOrder,
  saveAdminAvailability,
  toggleUserActive,
  updateAdminBookingStatus,
  updateAdminReview,
  updateUserRole,
  upsertAdminItem,
} from '../../services/api';
import {
  buildBookingShareText,
  buildWhatsAppSendUrl,
  formatINR,
  formatIST,
} from '../../utils/format';

const TABS = [
  { id: 'analytics', label: 'Dashboard' },
  { id: 'projects', label: 'Projects' },
  { id: 'users', label: 'Users & Team' },
  { id: 'bookings', label: 'Bookings & Slots' },
  { id: 'inquiries', label: 'Contact Inquiries' },
  { id: 'communication', label: 'Client Inbox & Voice' },
  { id: 'payments', label: 'Payments & Razorpay' },
  { id: 'orders', label: 'Orders & Reports' },
  { id: 'invoices', label: 'Invoices' },
  { id: 'packages', label: 'Package Manager' },
  { id: 'offers', label: 'Pricing & Offers' },
  { id: 'settings_announcement', label: 'Announcement Bar' },
  { id: 'festivals', label: 'Festival Theme Manager' },
  { id: 'ad_generator', label: 'Ad Generator' },
  { id: 'reviews', label: 'Reviews & Coupons' },
  { id: 'audit_logs', label: 'Audit Log' },
  { id: 'settings_site', label: 'Site & Brand' },
  { id: 'settings_theme', label: 'Theme & Colors' },
  { id: 'settings_navigation', label: 'Navbar & Footer' },
  { id: 'notifications', label: 'Notifications & Alerts' },
  { id: 'settings_maintenance', label: 'Maintenance & Features' },
  { id: 'settings_integrations', label: 'Integrations' },
];

const PIE_COLORS = ['#1D4ED8', '#2563EB', '#3B82F6', '#60A5FA', '#0EA5E9'];

export default function AdminDashboardPage() {
  const { firebaseUser, role, adminRole, getToken } = useAuth();
  const effectiveAdminRole = adminRole || 'owner';
  const isOwner = effectiveAdminRole === 'owner';
  const canManage = effectiveAdminRole === 'owner' || effectiveAdminRole === 'manager';
  const [searchParams, setSearchParams] = useSearchParams();
  const tabParam = searchParams.get('tab');
  const activeTab = TABS.some((t) => t.id === tabParam) ? tabParam : 'analytics';
  const hasTabAccess = canAccessAdminSection(effectiveAdminRole, activeTab);

  const selectTab = (tabId) => {
    setSearchParams(tabId === 'analytics' ? {} : { tab: tabId }, { replace: true });
    if (tabId === 'bookings') {
      setUnreadBookingsCount(0);
    } else if (tabId === 'inquiries') {
      setUnreadInquiriesCount(0);
    }
  };

  const canListenRealtime = Boolean(firebaseUser?.uid && role === 'admin');

  const {
    items: liveBookings,
    loading: liveBookingsLoading,
    error: bookingsError,
  } = useCollection(
    () =>
      canListenRealtime
        ? query(collection(db, 'bookings'), orderBy('createdAt', 'desc'), limit(100))
        : null,
    [canListenRealtime]
  );

  const { items: liveOrders, error: ordersError } = useCollection(
    () =>
      canListenRealtime
        ? query(collection(db, 'orders'), orderBy('createdAt', 'desc'), limit(50))
        : null,
    [canListenRealtime]
  );

  const { items: liveProjects, error: projectsError } = useCollection(
    () => (canListenRealtime ? query(collection(db, 'projects'), limit(50)) : null),
    [canListenRealtime]
  );

  const { items: liveReviews, error: reviewsError } = useCollection(
    () =>
      canListenRealtime
        ? query(collection(db, 'reviews'), orderBy('createdAt', 'desc'), limit(50))
        : null,
    [canListenRealtime]
  );

  const {
    items: liveInquiries,
    loading: liveInquiriesLoading,
    error: inquiriesError,
  } = useCollection(
    () =>
      canListenRealtime
        ? query(collection(db, 'contactMessages'), orderBy('createdAt', 'desc'), limit(100))
        : null,
    [canListenRealtime]
  );

  const seenBookingsRef = useRef(new Set());
  const firstBookingSnapRef = useRef(true);
  const [newBookingIds, setNewBookingIds] = useState(() => new Set());
  const [unreadBookingsCount, setUnreadBookingsCount] = useState(0);
  const [bookingSearch, setBookingSearch] = useState('');
  const [bookingStatusFilter, setBookingStatusFilter] = useState('all');

  const seenInquiriesRef = useRef(new Set());
  const firstInquirySnapRef = useRef(true);
  const [newInquiryIds, setNewInquiryIds] = useState(() => new Set());
  const [unreadInquiriesCount, setUnreadInquiriesCount] = useState(0);
  const [prefillInvoiceClient, setPrefillInvoiceClient] = useState(null);

  const [analytics, setAnalytics] = useState(null);
  const [users, setUsers] = useState([]);
  const [projects, setProjects] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [inquiries, setInquiries] = useState([]);
  const [orders, setOrders] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [coupons, setCoupons] = useState([]);
  const [searchUser, setSearchUser] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (activeTab === 'bookings' && unreadBookingsCount > 0) {
      setUnreadBookingsCount(0);
    }
    if (activeTab === 'inquiries' && unreadInquiriesCount > 0) {
      setUnreadInquiriesCount(0);
    }
  }, [activeTab, unreadBookingsCount, unreadInquiriesCount]);

  useEffect(() => {
    if (!canListenRealtime || bookingsError) return;
    if (liveBookingsLoading && liveBookings.length === 0) return;

    setBookings(liveBookings);

    if (firstBookingSnapRef.current) {
      seenBookingsRef.current = new Set(liveBookings.map((b) => b.id));
      firstBookingSnapRef.current = false;
      return;
    }

    const newlyArrived = [];
    for (const b of liveBookings) {
      if (!seenBookingsRef.current.has(b.id)) {
        seenBookingsRef.current.add(b.id);
        newlyArrived.push(b);
      }
    }

    if (newlyArrived.length > 0) {
      setNewBookingIds((prev) => {
        const next = new Set(prev);
        newlyArrived.forEach((b) => next.add(b.id));
        return next;
      });
      if (activeTab !== 'bookings') {
        setUnreadBookingsCount((count) => count + newlyArrived.length);
      }
      newlyArrived.forEach((b) => {
        toast.success(
          (t) => (
            <div className="flex items-center gap-3 text-xs">
              <div>
                <p className="font-bold text-slate-900">New Booking: {b.name}</p>
                <p className="text-slate-600">
                  {b.id} • {b.websiteType}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setSearchParams({ tab: 'bookings' }, { replace: true });
                  setUnreadBookingsCount(0);
                  toast.dismiss(t.id);
                }}
                className="shrink-0 rounded-md bg-blue-600 px-2.5 py-1 font-semibold text-white hover:bg-blue-700"
              >
                View
              </button>
            </div>
          ),
          { duration: 6000 }
        );
      });

      getToken()
        .then((token) => (token ? fetchAdminAnalytics(token) : null))
        .then((res) => {
          if (res?.data) setAnalytics(res.data);
        })
        .catch(() => {});
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [liveBookings, liveBookingsLoading, bookingsError, canListenRealtime]);

  useEffect(() => {
    if (!canListenRealtime || !bookingsError) return undefined;
    const timer = setInterval(() => {
      getToken()
        .then((token) =>
          token ? fetchAdminCollection('bookings', { limit: 50 }, token) : null
        )
        .then((res) => {
          if (res?.data) setBookings(res.data);
        })
        .catch(() => {});
    }, 10000);
    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [canListenRealtime, bookingsError]);

  useEffect(() => {
    if (canListenRealtime && !ordersError && liveOrders.length > 0) {
      setOrders(liveOrders);
    }
  }, [canListenRealtime, ordersError, liveOrders]);

  useEffect(() => {
    if (canListenRealtime && !projectsError && liveProjects.length > 0) {
      const sorted = [...liveProjects].sort(
        (a, b) =>
          new Date(b.startDate || b.createdAt || 0) -
          new Date(a.startDate || a.createdAt || 0)
      );
      setProjects(sorted);
    }
  }, [canListenRealtime, projectsError, liveProjects]);

  useEffect(() => {
    if (canListenRealtime && !reviewsError && liveReviews.length > 0) {
      setReviews(liveReviews);
    }
  }, [canListenRealtime, reviewsError, liveReviews]);

  useEffect(() => {
    if (!canListenRealtime || inquiriesError) return;
    if (liveInquiriesLoading && liveInquiries.length === 0) return;

    setInquiries(liveInquiries);

    if (firstInquirySnapRef.current) {
      seenInquiriesRef.current = new Set(liveInquiries.map((item) => item.id));
      firstInquirySnapRef.current = false;
      return;
    }

    const newlyArrived = [];
    for (const item of liveInquiries) {
      if (!seenInquiriesRef.current.has(item.id)) {
        seenInquiriesRef.current.add(item.id);
        newlyArrived.push(item);
      }
    }

    if (newlyArrived.length > 0) {
      setNewInquiryIds((prev) => {
        const next = new Set(prev);
        newlyArrived.forEach((item) => next.add(item.id));
        return next;
      });
      if (activeTab !== 'inquiries') {
        setUnreadInquiriesCount((count) => count + newlyArrived.length);
      }
      newlyArrived.forEach((item) => {
        toast.success(
          (t) => (
            <div className="flex items-center gap-3 text-xs">
              <div>
                <p className="font-bold text-slate-900">New Inquiry: {item.name}</p>
                <p className="text-slate-600">{item.phone || item.email}</p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setSearchParams({ tab: 'inquiries' }, { replace: true });
                  setUnreadInquiriesCount(0);
                  toast.dismiss(t.id);
                }}
                className="shrink-0 rounded-md bg-blue-600 px-2.5 py-1 font-semibold text-white hover:bg-blue-700"
              >
                View
              </button>
            </div>
          ),
          { duration: 6000 }
        );
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [liveInquiries, liveInquiriesLoading, inquiriesError, canListenRealtime]);

  useEffect(() => {
    if (!canListenRealtime || !inquiriesError) return undefined;
    const timer = setInterval(() => {
      getToken()
        .then((token) => (token ? fetchAdminInquiries({ limit: 50 }, token) : null))
        .then((res) => {
          if (res?.data) setInquiries(res.data);
        })
        .catch(() => {});
    }, 10000);
    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [canListenRealtime, inquiriesError]);

  const { data: availability } = useDoc('settings/availability');
  const [blockedInput, setBlockedInput] = useState('');

  const [newCoupon, setNewCoupon] = useState({
    code: '',
    type: 'percent',
    value: 10,
    maxUses: 100,
    isActive: true,
  });

  const loadTabData = async () => {
    setLoading(true);
    try {
      const token = await getToken();
      const [anaRes, usrRes, prjRes, bkgRes, ordRes, revRes, cpnRes, inqRes] = await Promise.all([
        fetchAdminAnalytics(token),
        fetchAdminUsers({ limit: 50 }, token),
        fetchAdminCollection('projects', { limit: 30 }, token),
        fetchAdminCollection('bookings', { limit: 30 }, token),
        fetchAdminCollection('orders', { limit: 30 }, token),
        fetchAdminCollection('reviews', { limit: 30 }, token),
        fetchAdminCollection('coupons', { limit: 30 }, token),
        fetchAdminInquiries({ limit: 50 }, token),
      ]);
      setAnalytics(anaRes.data);
      setUsers(usrRes.data || []);
      setProjects((prev) =>
        canListenRealtime && !projectsError && prev.length > 0 ? prev : prjRes.data || []
      );
      setBookings((prev) =>
        canListenRealtime && !bookingsError && prev.length > 0 ? prev : bkgRes.data || []
      );
      setOrders((prev) =>
        canListenRealtime && !ordersError && prev.length > 0 ? prev : ordRes.data || []
      );
      setReviews((prev) =>
        canListenRealtime && !reviewsError && prev.length > 0 ? prev : revRes.data || []
      );
      setCoupons(cpnRes.data || []);
      setInquiries((prev) =>
        canListenRealtime && !inquiriesError && prev.length > 0 ? prev : inqRes.data || []
      );
    } catch (err) {
      toast.error(err.message || 'Failed to load admin data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTabData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const developers = users.filter((u) => ['developer', 'admin'].includes(u.role));

  const handleRoleChange = async (uid, nextRole, nextAdminRole) => {
    try {
      const token = await getToken();
      const payload = { role: nextRole };
      if (nextRole === 'admin') {
        payload.adminRole = nextAdminRole || 'owner';
      }
      await updateUserRole(uid, payload, token);
      toast.success(
        nextRole === 'admin'
          ? `Role updated to admin (${payload.adminRole})`
          : `Role updated to ${nextRole}`
      );
      setUsers((prev) =>
        prev.map((u) =>
          u.id === uid
            ? {
                ...u,
                role: nextRole,
                adminRole: nextRole === 'admin' ? payload.adminRole : null,
              }
            : u
        )
      );
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleToggleActive = async (uid, current) => {
    try {
      const token = await getToken();
      await toggleUserActive(uid, !current, token);
      setUsers((prev) => prev.map((u) => (u.id === uid ? { ...u, isActive: !current } : u)));
      toast.success('Account status updated.');
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleAssignDev = async (projectId, developerId) => {
    if (!developerId) return;
    try {
      const token = await getToken();
      const res = await assignProjectDeveloper(projectId, developerId, token);
      setProjects((prev) => prev.map((p) => (p.id === projectId ? res.data : p)));
      toast.success('Developer assigned!');
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleApproveReq = async (projectId) => {
    try {
      const token = await getToken();
      const res = await approveProjectRequirements(projectId, 'Approved by Admin', token);
      setProjects((prev) => prev.map((p) => (p.id === projectId ? res.data : p)));
      toast.success('Requirements approved!');
    } catch (err) {
      toast.error(err.message);
    }
  };

  const [meetBusyId, setMeetBusyId] = useState('');
  const [shareBooking, setShareBooking] = useState(null);
  const [shareWaPhone, setShareWaPhone] = useState('');

  const handleBookingStatus = async (bookingId, status) => {
    try {
      const token = await getToken();
      const res = await updateAdminBookingStatus(bookingId, status, token);
      setBookings((prev) => prev.map((b) => (b.id === bookingId ? res.data : b)));
      toast.success(`Booking marked ${status}`);
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleGenerateMeet = async (booking) => {
    setMeetBusyId(booking.id);
    try {
      const token = await getToken();
      const res = await generateBookingMeetApi(booking.id, '', token);
      setBookings((prev) => prev.map((b) => (b.id === booking.id ? res.data : b)));
      toast.success('Google Meet & Calendar event created!');
    } catch (err) {
      const manual = window.prompt(
        `${err.message}\n\nPaste a Google Meet link manually (e.g. https://meet.google.com/xxx-xxxx-xxx) or Cancel:`,
        ''
      );
      if (manual && manual.trim()) {
        try {
          const token = await getToken();
          const res = await generateBookingMeetApi(booking.id, manual.trim(), token);
          setBookings((prev) => prev.map((b) => (b.id === booking.id ? res.data : b)));
          toast.success('Meet link attached & client notified!');
        } catch (innerErr) {
          toast.error(innerErr.message || 'Could not save Meet link.');
        }
      }
    } finally {
      setMeetBusyId('');
    }
  };

  const handleAddBlockedDate = async () => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(blockedInput)) {
      toast.error('Enter date as YYYY-MM-DD');
      return;
    }
    try {
      const token = await getToken();
      const current = availability || { weekly: {}, slotMinutes: 30, blockedDates: [] };
      const nextBlocked = Array.from(new Set([...(current.blockedDates || []), blockedInput]));
      await saveAdminAvailability(
        {
          weekly: current.weekly || {},
          slotMinutes: Number(current.slotMinutes || 30),
          blockedDates: nextBlocked,
        },
        token
      );
      setBlockedInput('');
      toast.success('Blocked date saved.');
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleReviewApproval = async (reviewId, isApproved) => {
    try {
      const token = await getToken();
      await updateAdminReview(reviewId, isApproved, token);
      setReviews((prev) => prev.map((r) => (r.id === reviewId ? { ...r, isApproved } : r)));
      toast.success(isApproved ? 'Review approved for Testimonials page!' : 'Review hidden.');
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleCreateCoupon = async (e) => {
    e.preventDefault();
    try {
      const token = await getToken();
      const res = await upsertAdminItem(
        'coupons',
        {
          ...newCoupon,
          value: Number(newCoupon.value),
          maxUses: Number(newCoupon.maxUses) || null,
        },
        token
      );
      setCoupons((prev) => [res.data, ...prev.filter((c) => c.id !== res.data.id)]);
      setNewCoupon({ code: '', type: 'percent', value: 10, maxUses: 100, isActive: true });
      toast.success('Coupon saved!');
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleDeleteCoupon = async (code) => {
    try {
      const token = await getToken();
      await deleteAdminItem('coupons', code, token);
      setCoupons((prev) => prev.filter((c) => c.id !== code));
      toast.success('Coupon deleted.');
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleExportReport = async (format) => {
    try {
      const token = await getToken();
      const base = (import.meta.env.VITE_API_URL || '/api').replace(/\/$/, '');
      const response = await fetch(`${base}/admin/reports/export?format=${format}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!response.ok) throw new Error('Report export failed.');
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `loga-ml-orders-report.${format}`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleRefund = async (orderCode) => {
    try {
      const token = await getToken();
      await refundAdminOrder(orderCode, token);
      setOrders((prev) =>
        prev.map((o) => (o.id === orderCode ? { ...o, status: 'refunded' } : o))
      );
      toast.success('Order refunded via Razorpay.');
    } catch (err) {
      toast.error(err.message);
    }
  };

  const [rebuildingSitemap, setRebuildingSitemap] = useState(false);

  const handleRebuildSitemap = async () => {
    setRebuildingSitemap(true);
    try {
      const token = await getToken();
      const res = await rebuildAdminSitemap(token);
      if (res.data?.triggered) {
        toast.success('Sitemap rebuild triggered on Vercel!');
      } else {
        toast(res.data?.reason || 'Configure VERCEL_DEPLOY_HOOK_URL to trigger live rebuilds.', {
          icon: 'ℹ️',
        });
      }
    } catch (err) {
      toast.error(err.message || 'Could not rebuild sitemap.');
    } finally {
      setRebuildingSitemap(false);
    }
  };

  const filteredUsers = users.filter((u) => {
    const q = searchUser.trim().toLowerCase();
    if (!q) return true;
    return (
      u.name?.toLowerCase().includes(q) ||
      u.email?.toLowerCase().includes(q) ||
      u.role?.toLowerCase().includes(q)
    );
  });

  const sortedBookings = [...bookings].sort(
    (a, b) =>
      new Date(b.createdAt || b.slotStart || 0) - new Date(a.createdAt || a.slotStart || 0)
  );

  const filteredBookings = sortedBookings.filter((b) => {
    if (bookingStatusFilter !== 'all' && b.status !== bookingStatusFilter) return false;
    const q = bookingSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      b.id?.toLowerCase().includes(q) ||
      b.name?.toLowerCase().includes(q) ||
      b.email?.toLowerCase().includes(q) ||
      b.phone?.toLowerCase().includes(q) ||
      b.company?.toLowerCase().includes(q) ||
      b.websiteType?.toLowerCase().includes(q)
    );
  });

  return (
    <AdminShell
      activeTab={activeTab}
      onSelectTab={selectTab}
      unreadBookingsCount={unreadBookingsCount}
      bookingsCount={bookings.length}
      unreadInquiriesCount={unreadInquiriesCount}
      inquiriesCount={inquiries.length}
      searchableRecords={{ bookings, inquiries, orders, projects, users }}
    >
      {!hasTabAccess ? (
        <div className="card-luxury p-8 text-center space-y-3">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-blue-200 bg-blue-50 text-blue-700">
            <Lock size={20} />
          </div>
          <h2 className="font-heading text-lg font-bold text-slate-900">Restricted Section</h2>
          <p className="text-sm text-slate-600 max-w-md mx-auto">
            Your current admin role (
            <strong className="uppercase">{effectiveAdminRole}</strong>) does not have access to
            this section. Contact an Owner admin for elevated permissions.
          </p>
          <button
            type="button"
            onClick={() => selectTab('analytics')}
            className="btn-gold min-h-[40px] px-4 text-xs"
          >
            Back to Dashboard
          </button>
        </div>
      ) : (
        <>
          {!activeTab.startsWith('settings_') && activeTab !== 'audit_logs' && (
            <div className="mb-4 sm:mb-5 flex flex-wrap items-center justify-between gap-2.5 rounded-2xl border border-blue-100 bg-white px-3.5 py-2.5 shadow-sm">
              <div className="flex items-center gap-2 text-xs text-slate-600">
                <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                <span>Tier:</span>
                <span className="rounded-full bg-blue-50 px-2 py-0.5 text-[11px] font-bold uppercase text-blue-700 border border-blue-200">
                  {effectiveAdminRole}
                </span>
              </div>
              <div className="flex items-center gap-2">
                {canManage && (
                  <button
                    type="button"
                    onClick={handleRebuildSitemap}
                    disabled={rebuildingSitemap}
                    className="btn-gold-outline min-h-[36px] px-2.5 sm:px-3 py-1.5 text-[11px] sm:text-xs gap-1.5 disabled:opacity-50"
                  >
                    <Globe size={14} />
                    <span>{rebuildingSitemap ? 'Rebuilding...' : 'Sitemap'}</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={loadTabData}
                  className="btn-gold-outline min-h-[36px] px-2.5 sm:px-3 py-1.5 text-[11px] sm:text-xs gap-1.5"
                >
                  <RefreshCw size={14} />
                  <span>Refresh</span>
                </button>
              </div>
            </div>
          )}

      {/* 1. ANALYTICS TAB */}
      {activeTab === 'analytics' && (
        <div className="space-y-6 sm:space-y-8">
          {loading || !analytics ? (
            <div className="h-56 rounded-card border border-blue-200 bg-white animate-pulse" />
          ) : (
            <>
              {/* Mobile-First Hero Revenue + KPI Grid */}
              <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-5">
                <div className="col-span-2 lg:col-span-1 rounded-2xl bg-gradient-to-br from-blue-700 via-blue-600 to-indigo-700 p-4 sm:p-5 text-white shadow-lg shadow-blue-600/20">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-blue-100">
                      Total Revenue
                    </span>
                    <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-white/15">
                      <IndianRupee size={15} />
                    </span>
                  </div>
                  <p className="mt-2 font-heading text-2xl sm:text-2xl font-bold text-white">
                    {formatINR(analytics.kpis.totalRevenuePaise)}
                  </p>
                  <p className="mt-1 text-[11px] text-blue-100">
                    This month: <strong className="text-white">{formatINR(analytics.kpis.monthRevenuePaise)}</strong>
                  </p>
                </div>

                {[
                  {
                    label: 'Revenue (Month)',
                    value: formatINR(analytics.kpis.monthRevenuePaise),
                    icon: Wallet,
                    tone: 'bg-emerald-50 text-emerald-600',
                  },
                  {
                    label: 'Paid Orders',
                    value: analytics.kpis.paidOrders,
                    icon: Package,
                    tone: 'bg-blue-50 text-blue-600',
                  },
                  {
                    label: 'Consultations',
                    value: Math.max(analytics.kpis.totalBookings || 0, bookings.length),
                    icon: Calendar,
                    tone: 'bg-indigo-50 text-indigo-600',
                  },
                  {
                    label: 'Conversion Rate',
                    value: `${analytics.kpis.conversionRate}%`,
                    icon: TrendingUp,
                    tone: 'bg-amber-50 text-amber-600',
                  },
                ].map((kpi) => {
                  const Icon = kpi.icon;
                  return (
                    <div key={kpi.label} className="card-luxury p-4 sm:p-5 flex flex-col justify-between">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-[11px] sm:text-xs font-medium text-slate-500">{kpi.label}</p>
                        <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${kpi.tone}`}>
                          <Icon size={14} />
                        </span>
                      </div>
                      <p className="mt-2 font-heading text-xl sm:text-2xl font-bold text-slate-900">
                        {kpi.value}
                      </p>
                    </div>
                  );
                })}
              </div>

              {/* Mobile Quick Launch Grid */}
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 md:hidden">
                {[
                  { tab: 'bookings', label: 'Manage Bookings', sub: `${bookings.length} slots`, icon: Calendar },
                  { tab: 'invoices', label: 'Create Invoice', sub: 'PDF & WhatsApp', icon: FileText },
                  { tab: 'payments', label: 'Razorpay Logs', sub: 'Track & refund', icon: Wallet },
                  { tab: 'projects', label: 'Active Projects', sub: `${projects.length} builds`, icon: FolderKanban },
                ].map((act) => {
                  const Icon = act.icon;
                  return (
                    <button
                      key={act.tab}
                      type="button"
                      onClick={() => selectTab(act.tab)}
                      className="flex items-center gap-2.5 rounded-2xl border border-blue-200/80 bg-white p-3 text-left shadow-sm active:scale-[0.98]"
                    >
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                        <Icon size={16} />
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-xs font-bold text-slate-900">{act.label}</p>
                        <p className="truncate text-[10px] text-slate-500">{act.sub}</p>
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="grid gap-4 sm:gap-6 lg:grid-cols-3">
                <div className="card-luxury p-4 sm:p-5">
                  <h2 className="font-heading text-sm font-bold text-slate-900 mb-3 sm:mb-4">
                    Monthly Revenue (INR)
                  </h2>
                  <div className="h-52 sm:h-60">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart
                        data={analytics.monthlySeries.map((m) => ({
                          ...m,
                          revenueInr: Math.round(m.revenuePaise / 100),
                        }))}
                      >
                        <CartesianGrid stroke="rgba(37,99,235,0.12)" />
                        <XAxis dataKey="month" stroke="#475569" fontSize={11} />
                        <YAxis stroke="#475569" fontSize={11} />
                        <Tooltip />
                        <Line
                          type="monotone"
                          dataKey="revenueInr"
                          stroke="#2563EB"
                          strokeWidth={2.5}
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="card-luxury p-5">
                  <h2 className="font-heading text-sm font-bold text-slate-900 mb-4">
                    Orders by Package
                  </h2>
                  <div className="h-60">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={analytics.packageSeries}>
                        <CartesianGrid stroke="rgba(37,99,235,0.12)" />
                        <XAxis dataKey="package" stroke="#475569" fontSize={11} />
                        <YAxis stroke="#475569" fontSize={11} allowDecimals={false} />
                        <Tooltip />
                        <Bar dataKey="orders" fill="#2563EB" radius={[6, 6, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="card-luxury p-5">
                  <h2 className="font-heading text-sm font-bold text-slate-900 mb-4">
                    Project Stages
                  </h2>
                  <div className="h-60">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={analytics.stageDistribution}
                          dataKey="count"
                          nameKey="stage"
                          innerRadius={45}
                          outerRadius={75}
                        >
                          {analytics.stageDistribution.map((entry, idx) => (
                            <Cell
                              key={entry.stage}
                              fill={PIE_COLORS[idx % PIE_COLORS.length]}
                            />
                          ))}
                        </Pie>
                        <Tooltip />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
      )}

      {/* 2. PROJECTS TAB */}
      {activeTab === 'projects' && (
        <div className="space-y-3.5 sm:space-y-4">
          {projects.map((p) => (
            <div
              key={p.id}
              className="card-luxury p-4 sm:p-5 flex flex-col md:flex-row md:items-center md:justify-between gap-4"
            >
              <div className="min-w-0 flex-1 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="rounded-full bg-blue-50 border border-blue-200 px-2.5 py-0.5 text-[11px] font-bold uppercase text-blue-700">
                    {p.stage?.replace(/_/g, ' ')}
                  </span>
                  <span className="text-xs font-bold text-blue-700">{Number(p.progress || 0)}%</span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-blue-100">
                  <div
                    className="h-full rounded-full bg-blue-600 transition-all"
                    style={{ width: `${Math.min(100, Math.max(0, Number(p.progress || 0)))}%` }}
                  />
                </div>
                <h3 className="font-heading text-base font-bold text-slate-900">{p.title}</h3>
                <p className="text-xs text-slate-600">
                  Customer: <strong className="text-slate-800">{p.customerName}</strong> • Order: {p.orderCode}
                </p>
              </div>

              <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2.5">
                {canManage ? (
                  <>
                    {p.stage === 'booking_confirmed' && (
                      <button
                        type="button"
                        onClick={() => handleApproveReq(p.id)}
                        className="btn-gold min-h-[42px] sm:min-h-[38px] px-3.5 text-xs gap-1.5"
                      >
                        <Check size={14} />
                        <span>Approve Requirements</span>
                      </button>
                    )}

                    <select
                      aria-label={`Assign developer for ${p.title}`}
                      value={p.developerId || ''}
                      onChange={(e) => handleAssignDev(p.id, e.target.value)}
                      className="min-h-[42px] sm:min-h-[38px] rounded-btn border border-blue-200 bg-slate-50 px-3 text-xs text-slate-900"
                    >
                      <option value="">Assign Developer...</option>
                      {developers.map((d) => (
                        <option key={d.id} value={d.id}>
                          {d.name} ({d.role})
                        </option>
                      ))}
                    </select>
                  </>
                ) : (
                  <span className="text-xs text-slate-500">
                    Developer:{' '}
                    {developers.find((d) => d.id === p.developerId)?.name || 'Unassigned'}
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* 3. USERS & ROLES TAB */}
      {activeTab === 'users' && (
        <div className="space-y-4">
          <input
            type="search"
            value={searchUser}
            onChange={(e) => setSearchUser(e.target.value)}
            placeholder="Search customers, developers, or emails..."
            className="min-h-[44px] w-full max-w-md rounded-btn border border-blue-200 bg-white px-4 text-sm text-slate-900"
          />

          {/* Mobile Cards (390px friendly) */}
          <div className="space-y-3 md:hidden">
            {filteredUsers.map((u) => (
              <div key={u.id} className="card-luxury p-4 space-y-3">
                <div className="flex items-start justify-between gap-2.5">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blue-50 border border-blue-200 font-heading text-sm font-bold text-blue-700">
                      {(u.name || u.email || 'U').slice(0, 1).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <p className="truncate font-heading text-sm font-bold text-slate-900">
                        {u.name || 'Unnamed User'}
                      </p>
                      <p className="truncate text-[11px] text-slate-500">{u.email}</p>
                    </div>
                  </div>
                  <StatusBadge status={u.isActive !== false ? 'active' : 'disabled'} />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-blue-50 pt-3">
                  {isOwner ? (
                    <div className="flex flex-1 flex-wrap items-center gap-2">
                      <select
                        aria-label={`Mobile role for ${u.email}`}
                        value={u.role}
                        onChange={(e) =>
                          handleRoleChange(u.id, e.target.value, u.adminRole || 'owner')
                        }
                        className="min-h-[38px] rounded-xl border border-blue-200 bg-slate-50 px-2.5 text-xs font-medium text-slate-900"
                      >
                        <option value="customer">customer</option>
                        <option value="developer">developer</option>
                        <option value="admin">admin</option>
                      </select>
                      {u.role === 'admin' && (
                        <select
                          aria-label={`Mobile admin tier for ${u.email}`}
                          value={u.adminRole || 'owner'}
                          onChange={(e) => handleRoleChange(u.id, 'admin', e.target.value)}
                          className="min-h-[38px] rounded-xl border border-blue-200 bg-blue-50 px-2.5 text-xs font-semibold text-blue-800"
                        >
                          <option value="owner">owner</option>
                          <option value="manager">manager</option>
                          <option value="support">support</option>
                        </select>
                      )}
                    </div>
                  ) : (
                    <div className="flex items-center gap-1.5">
                      <StatusBadge status={u.role} />
                      {u.role === 'admin' && <StatusBadge status={u.adminRole || 'owner'} />}
                    </div>
                  )}

                  {canManage && (
                    <button
                      type="button"
                      onClick={() => handleToggleActive(u.id, u.isActive !== false)}
                      className={`min-h-[38px] rounded-xl border px-3 text-xs font-semibold ${
                        u.isActive !== false
                          ? 'border-amber-200 bg-amber-50 text-amber-800'
                          : 'border-emerald-200 bg-emerald-50 text-emerald-700'
                      }`}
                    >
                      {u.isActive !== false ? 'Deactivate' : 'Activate'}
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>

          {/* Desktop Table */}
          <div className="hidden md:block overflow-x-auto rounded-card border border-blue-200 bg-white shadow-card">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead>
                <tr className="border-b border-blue-100 bg-blue-50 text-xs uppercase text-blue-700">
                  <th className="px-4 py-3">Name</th>
                  <th className="px-4 py-3">Email</th>
                  <th className="px-4 py-3">Role</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-blue-100">
                {filteredUsers.map((u) => (
                  <tr key={u.id}>
                    <td className="px-4 py-3 font-medium text-slate-900">{u.name}</td>
                    <td className="px-4 py-3 text-xs text-slate-600">{u.email}</td>
                    <td className="px-4 py-3">
                      {isOwner ? (
                        <div className="flex flex-wrap items-center gap-1.5">
                          <select
                            aria-label={`Role for ${u.email}`}
                            value={u.role}
                            onChange={(e) =>
                              handleRoleChange(u.id, e.target.value, u.adminRole || 'owner')
                            }
                            className="rounded-lg border border-blue-200 bg-slate-50 px-2.5 py-1 text-xs text-slate-900"
                          >
                            <option value="customer">customer</option>
                            <option value="developer">developer</option>
                            <option value="admin">admin</option>
                          </select>
                          {u.role === 'admin' && (
                            <select
                              aria-label={`Admin tier for ${u.email}`}
                              value={u.adminRole || 'owner'}
                              onChange={(e) =>
                                handleRoleChange(u.id, 'admin', e.target.value)
                              }
                              className="rounded-lg border border-blue-200 bg-blue-50 px-2 py-1 text-xs font-medium text-blue-800"
                            >
                              <option value="owner">owner</option>
                              <option value="manager">manager</option>
                              <option value="support">support</option>
                            </select>
                          )}
                        </div>
                      ) : (
                        <div className="flex flex-wrap items-center gap-1.5">
                          <StatusBadge status={u.role} />
                          {u.role === 'admin' && (
                            <StatusBadge status={u.adminRole || 'owner'} />
                          )}
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3 text-xs">
                      <StatusBadge status={u.isActive !== false ? 'active' : 'disabled'} />
                    </td>
                    <td className="px-4 py-3 text-right">
                      {canManage ? (
                        <button
                          type="button"
                          onClick={() => handleToggleActive(u.id, u.isActive !== false)}
                          className="text-xs font-medium text-blue-600 hover:underline"
                        >
                          {u.isActive !== false ? 'Deactivate' : 'Activate'}
                        </button>
                      ) : (
                        <span className="text-xs text-slate-400">Read only</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 4. BOOKINGS & AVAILABILITY TAB */}
      {activeTab === 'bookings' && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-card border border-blue-200 bg-white px-5 py-3.5 shadow-card">
            <div className="flex flex-wrap items-center gap-2.5 text-xs">
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 font-semibold ${
                  bookingsError
                    ? 'bg-amber-50 text-amber-800'
                    : 'bg-emerald-50 text-emerald-700'
                }`}
              >
                <span
                  className={`h-2 w-2 rounded-full ${
                    bookingsError ? 'bg-amber-500' : 'bg-emerald-500 animate-pulse'
                  }`}
                />
                <span>{bookingsError ? 'Auto-syncing (10s)' : 'Live Real-Time Sync Active'}</span>
              </span>
              <span className="text-slate-600">
                Showing <strong className="text-slate-900">{filteredBookings.length}</strong> of{' '}
                {bookings.length} consultation bookings
              </span>
            </div>

            {newBookingIds.size > 0 && (
              <button
                type="button"
                onClick={() => setNewBookingIds(new Set())}
                className="text-xs font-semibold text-blue-600 hover:underline"
              >
                Clear NEW badges ({newBookingIds.size})
              </button>
            )}
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative flex-1 max-w-md">
              <Search
                size={16}
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                type="search"
                value={bookingSearch}
                onChange={(e) => setBookingSearch(e.target.value)}
                placeholder="Search by ID, client name, email, phone, company..."
                className="min-h-[42px] w-full rounded-btn border border-blue-200 bg-white pl-10 pr-4 text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
              />
            </div>
            <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-1 sm:pb-0">
              {['all', 'confirmed', 'completed', 'cancelled', 'no_show'].map((status) => (
                <button
                  key={status}
                  type="button"
                  onClick={() => setBookingStatusFilter(status)}
                  className={`min-h-[38px] shrink-0 rounded-full px-3.5 text-xs font-semibold capitalize transition-colors ${
                    bookingStatusFilter === status
                      ? 'bg-blue-600 text-white shadow-sm'
                      : 'border border-blue-200 bg-white text-slate-600 hover:text-blue-600'
                  }`}
                >
                  {status.replace('_', ' ')}
                </button>
              ))}
            </div>
          </div>

          {canManage && (
            <div className="card-luxury p-5">
              <h2 className="font-heading text-base font-bold text-slate-900 mb-3">
                Blocked Dates (IST)
              </h2>
              <div className="flex flex-wrap items-center gap-3">
                <input
                  type="date"
                  value={blockedInput}
                  onChange={(e) => setBlockedInput(e.target.value)}
                  className="min-h-[42px] rounded-btn border border-blue-200 bg-slate-50 px-3 text-xs text-slate-900"
                />
                <button
                  type="button"
                  onClick={handleAddBlockedDate}
                  className="btn-gold min-h-[42px] px-4 text-xs"
                >
                  Block Date
                </button>
                <div className="flex flex-wrap gap-2">
                  {(availability?.blockedDates || []).map((d) => (
                    <span
                      key={d}
                      className="rounded-full border border-blue-200 bg-blue-50 px-3 py-1 text-xs text-blue-800"
                    >
                      {d}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          )}

          {filteredBookings.length === 0 ? (
            <div className="rounded-card border border-blue-200 bg-white p-8 text-center text-sm text-slate-500 shadow-card">
              No consultation bookings match this filter yet.
            </div>
          ) : (
            <div className="space-y-4">
              {filteredBookings.map((b) => {
                const fullShareText = buildBookingShareText(b);
                const waHref = buildWhatsAppSendUrl(b.phone, fullShareText);
                const isNewLive = newBookingIds.has(b.id);
                const statusClass =
                  b.status === 'confirmed'
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                    : b.status === 'cancelled'
                      ? 'bg-red-50 text-red-700 border-red-200'
                      : b.status === 'no_show'
                        ? 'bg-amber-50 text-amber-800 border-amber-200'
                        : 'bg-blue-50 text-blue-700 border-blue-200';

                return (
                  <div
                    key={b.id}
                    className={`card-luxury p-5 space-y-3 ${
                      isNewLive ? 'ring-2 ring-emerald-500/70 border-emerald-400' : ''
                    }`}
                  >
                    <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4">
                      <div className="space-y-1.5 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-heading text-xs font-bold text-blue-700">
                            {b.id}
                          </span>
                          <span
                            className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold capitalize ${statusClass}`}
                          >
                            {b.status?.replace('_', ' ')}
                          </span>
                          {isNewLive && (
                            <span className="rounded-full bg-emerald-600 px-2 py-0.5 text-[10px] font-bold uppercase text-white">
                              New
                            </span>
                          )}
                          {b.budgetRange && (
                            <span className="rounded-full border border-blue-200 bg-blue-50 px-2.5 py-0.5 text-[11px] font-medium text-blue-800">
                              {b.budgetRange}
                            </span>
                          )}
                        </div>

                        <p className="font-heading text-base font-bold text-slate-900">
                          {b.name} — {b.websiteType}
                          {b.company ? (
                            <span className="font-normal text-slate-600"> ({b.company})</span>
                          ) : null}
                        </p>

                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600">
                          <span className="inline-flex items-center gap-1 font-medium text-slate-800">
                            <Calendar size={13} className="text-blue-600" />
                            <span>{formatIST(b.slotStart)}</span>
                          </span>
                          <a
                            href={`mailto:${b.email}`}
                            className="inline-flex items-center gap-1 hover:text-blue-600"
                          >
                            <Mail size={13} className="text-blue-600" />
                            <span>{b.email}</span>
                          </a>
                          <a
                            href={`tel:${b.phone}`}
                            className="inline-flex items-center gap-1 hover:text-blue-600"
                          >
                            <Phone size={13} className="text-blue-600" />
                            <span>{b.phone}</span>
                          </a>
                          {b.websiteOrInstagram && (
                            <span className="truncate text-slate-500">
                              Site/IG: {b.websiteOrInstagram}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center shrink-0">
                        {b.meetLink ? (
                          <>
                            <a
                              href={b.meetLink}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="col-span-2 sm:col-span-1 btn-gold min-h-[42px] sm:min-h-[38px] px-3 text-xs gap-1.5"
                            >
                              <Video size={14} />
                              <span>Join Meet</span>
                            </a>
                            <button
                              type="button"
                              onClick={async () => {
                                await navigator.clipboard.writeText(b.meetLink);
                                toast.success('Meet link copied!');
                              }}
                              title={b.meetLink}
                              className="btn-gold-outline min-h-[40px] sm:min-h-[38px] px-2.5 text-xs gap-1"
                            >
                              <Copy size={13} />
                              <span>Copy Meet</span>
                            </button>
                          </>
                        ) : (
                          b.status === 'confirmed' && (
                            <button
                              type="button"
                              disabled={meetBusyId === b.id}
                              onClick={() => handleGenerateMeet(b)}
                              className="col-span-2 sm:col-span-1 btn-gold min-h-[42px] sm:min-h-[38px] px-3 text-xs gap-1.5 disabled:opacity-50"
                            >
                              <Video size={14} />
                              <span>{meetBusyId === b.id ? 'Creating...' : 'Create / Add Meet'}</span>
                            </button>
                          )
                        )}
                        {b.calendarHtmlLink && (
                          <a
                            href={b.calendarHtmlLink}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="btn-gold-outline min-h-[40px] sm:min-h-[38px] px-2.5 text-xs gap-1"
                            title="Open event in Google Calendar"
                          >
                            <CalendarPlus size={14} />
                            <span>Calendar</span>
                          </a>
                        )}
                        <a
                          href={waHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex min-h-[40px] sm:min-h-[38px] items-center justify-center rounded-btn border border-emerald-200 bg-emerald-50 px-3 text-xs font-semibold text-emerald-700 hover:bg-emerald-100 gap-1"
                          title={`Send full booking & Meet link to ${b.phone}`}
                        >
                          <MessageCircle size={14} />
                          <span>WhatsApp</span>
                        </a>
                        <button
                          type="button"
                          onClick={() => {
                            setShareBooking(b);
                            setShareWaPhone(b.phone || '');
                          }}
                          className="btn-gold-outline min-h-[40px] sm:min-h-[38px] px-3 text-xs gap-1"
                          title="Share booking details to any WhatsApp number or copy"
                        >
                          <Share2 size={14} />
                          <span>Share</span>
                        </button>
                        <select
                          aria-label={`Status for ${b.id}`}
                          value={b.status}
                          onChange={(e) => handleBookingStatus(b.id, e.target.value)}
                          className="col-span-2 sm:col-span-1 min-h-[40px] sm:min-h-[38px] rounded-btn border border-blue-200 bg-slate-50 px-3 text-xs font-medium text-slate-900"
                        >
                          <option value="confirmed">confirmed</option>
                          <option value="completed">completed</option>
                          <option value="no_show">no_show</option>
                          <option value="cancelled">cancelled</option>
                        </select>
                      </div>
                    </div>

                    {(b.description || (Array.isArray(b.features) && b.features.length > 0)) && (
                      <div className="rounded-xl border border-blue-100 bg-blue-50/40 p-3.5 text-xs space-y-2">
                        {b.description && (
                          <p className="leading-relaxed text-slate-700">{b.description}</p>
                        )}
                        <div className="flex flex-wrap items-center gap-1.5">
                          {(b.features || []).map((feat) => (
                            <span
                              key={feat}
                              className="rounded-md border border-blue-200 bg-white px-2 py-0.5 text-[11px] font-medium text-blue-800"
                            >
                              {feat}
                            </span>
                          ))}
                          {b.referenceUrl && (
                            <a
                              href={
                                /^https?:\/\//i.test(b.referenceUrl)
                                  ? b.referenceUrl
                                  : `https://${b.referenceUrl}`
                              }
                              target="_blank"
                              rel="noopener noreferrer"
                              className="ml-auto inline-flex items-center gap-1 font-medium text-blue-600 hover:underline"
                            >
                              <span>Reference</span>
                              <ExternalLink size={11} />
                            </a>
                          )}
                        </div>
                      </div>
                    )}

                    {b.status === 'cancelled' && b.cancelReason && (
                      <p className="text-xs text-red-600">
                        Cancellation reason: {b.cancelReason}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* 5. ORDERS & REPORTS TAB */}
      {activeTab === 'orders' && (
        <div className="space-y-4">
          {canManage && (
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => handleExportReport('csv')}
                className="btn-gold-outline min-h-[42px] px-4 text-xs"
              >
                Export CSV Report
              </button>
              <button
                type="button"
                onClick={() => handleExportReport('pdf')}
                className="btn-gold-outline min-h-[42px] px-4 text-xs"
              >
                Export PDF Report
              </button>
            </div>
          )}

          {/* Mobile Order Cards */}
          <div className="space-y-3 md:hidden">
            {orders.map((o) => (
              <div key={o.id} className="card-luxury p-4 space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-heading text-xs font-bold text-blue-700">{o.id}</p>
                    <p className="mt-0.5 font-heading text-sm font-bold text-slate-900">
                      {o.customerName}
                    </p>
                  </div>
                  <StatusBadge status={o.status} />
                </div>
                <div className="flex items-center justify-between text-xs border-t border-blue-50 pt-2.5">
                  <span className="text-slate-600">{o.packageName}</span>
                  <span className="font-heading text-base font-bold text-blue-700">
                    {formatINR(o.totalPaise)}
                  </span>
                </div>
                {isOwner && o.status === 'paid' && (
                  <button
                    type="button"
                    onClick={() => handleRefund(o.id)}
                    className="w-full min-h-[38px] rounded-xl border border-red-200 bg-red-50 text-xs font-semibold text-red-600"
                  >
                    Issue Refund
                  </button>
                )}
              </div>
            ))}
          </div>

          {/* Desktop Table */}
          <div className="hidden md:block overflow-x-auto rounded-card border border-blue-200 bg-white shadow-card">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead>
                <tr className="border-b border-blue-100 bg-blue-50 text-xs uppercase text-blue-700">
                  <th className="px-4 py-3">Order</th>
                  <th className="px-4 py-3">Customer</th>
                  <th className="px-4 py-3">Package</th>
                  <th className="px-4 py-3">Total</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-blue-100">
                {orders.map((o) => (
                  <tr key={o.id}>
                    <td className="px-4 py-3 font-semibold text-slate-900">{o.id}</td>
                    <td className="px-4 py-3 text-xs text-slate-600">{o.customerName}</td>
                    <td className="px-4 py-3 text-xs text-slate-900">{o.packageName}</td>
                    <td className="px-4 py-3 font-semibold text-blue-700">
                      {formatINR(o.totalPaise)}
                    </td>
                    <td className="px-4 py-3 text-xs uppercase">
                      <StatusBadge status={o.status} />
                    </td>
                    <td className="px-4 py-3 text-right">
                      {isOwner && o.status === 'paid' && (
                        <button
                          type="button"
                          onClick={() => handleRefund(o.id)}
                          className="text-xs font-medium text-red-600 hover:underline"
                        >
                          Refund
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 6. REVIEWS & COUPONS TAB */}
      {activeTab === 'reviews' && (
        <div className="grid gap-6 lg:grid-cols-2 items-start">
          <div className="space-y-3">
            <h2 className="font-heading text-base font-bold text-slate-900 flex items-center gap-2">
              <Shield size={16} className="text-blue-600" />
              <span>Moderate Client Reviews</span>
            </h2>
            {reviews.length === 0 ? (
              <p className="text-xs text-slate-500">No reviews submitted yet.</p>
            ) : (
              reviews.map((r) => (
                <div key={r.id} className="card-luxury p-4 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-900">
                      {r.userName} ({r.rating}★)
                    </span>
                    {canManage ? (
                      <button
                        type="button"
                        onClick={() => handleReviewApproval(r.id, !r.isApproved)}
                        className={`rounded-btn px-3 py-1 text-xs font-semibold ${r.isApproved
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'border border-blue-200 text-blue-700'
                          }`}
                      >
                        {r.isApproved ? 'Approved (Hide)' : 'Approve'}
                      </button>
                    ) : (
                      <StatusBadge status={r.isApproved ? 'approved' : 'pending'} />
                    )}
                  </div>
                  <p className="text-xs text-slate-600">{r.comment}</p>
                </div>
              ))
            )}
          </div>

          <div className="space-y-4">
            {canManage && (
              <form onSubmit={handleCreateCoupon} className="card-luxury p-5 space-y-3">
                <h2 className="font-heading text-base font-bold text-slate-900">
                  Create / Update Coupon
                </h2>
                <div className="grid grid-cols-2 gap-3">
                  <input
                    type="text"
                    required
                    placeholder="CODE (e.g. LAUNCH20)"
                    value={newCoupon.code}
                    onChange={(e) =>
                      setNewCoupon({ ...newCoupon, code: e.target.value.toUpperCase() })
                    }
                    className="min-h-[42px] rounded-btn border border-blue-200 bg-slate-50 px-3 text-xs text-slate-900 uppercase"
                  />
                  <select
                    value={newCoupon.type}
                    onChange={(e) => setNewCoupon({ ...newCoupon, type: e.target.value })}
                    className="min-h-[42px] rounded-btn border border-blue-200 bg-slate-50 px-3 text-xs text-slate-900"
                  >
                    <option value="percent">Percent (%)</option>
                    <option value="flat">Flat (paise)</option>
                  </select>
                  <input
                    type="number"
                    required
                    placeholder="Value (10 or 50000)"
                    value={newCoupon.value}
                    onChange={(e) => setNewCoupon({ ...newCoupon, value: e.target.value })}
                    className="min-h-[42px] rounded-btn border border-blue-200 bg-slate-50 px-3 text-xs text-slate-900"
                  />
                  <input
                    type="number"
                    placeholder="Max Uses"
                    value={newCoupon.maxUses}
                    onChange={(e) => setNewCoupon({ ...newCoupon, maxUses: e.target.value })}
                    className="min-h-[42px] rounded-btn border border-blue-200 bg-slate-50 px-3 text-xs text-slate-900"
                  />
                </div>
                <button type="submit" className="btn-gold min-h-[42px] px-4 text-xs">
                  Save Coupon
                </button>
              </form>
            )}

            <div className="space-y-2">
              {coupons.map((c) => (
                <div
                  key={c.id}
                  className="flex items-center justify-between rounded-card border border-blue-200 bg-white p-4 text-xs"
                >
                  <div>
                    <span className="font-heading font-bold text-blue-700">{c.id}</span>
                    <span className="ml-2 text-slate-600">
                      {c.type === 'percent' ? `${c.value}%` : formatINR(c.value)} • Used{' '}
                      {c.usedCount || 0}/{c.maxUses || '∞'}
                    </span>
                  </div>
                  {canManage && (
                    <button
                      type="button"
                      onClick={() => handleDeleteCoupon(c.id)}
                      aria-label={`Delete coupon ${c.id}`}
                      className="text-red-600 hover:opacity-80"
                    >
                      <Trash2 size={15} />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

          {/* 7. AUDIT LOG TAB */}
          {activeTab === 'audit_logs' && canManage && <AdminAuditLogPanel />}

          {/* 6B. INVOICES GENERATOR & PDF SHARE TAB */}
          {activeTab === 'invoices' && (
            <AdminInvoicesPanel
              bookings={bookings}
              orders={orders}
              users={users}
              prefillClient={prefillInvoiceClient}
              onClearPrefill={() => setPrefillInvoiceClient(null)}
              canManage={canManage}
            />
          )}

          {/* 4B. CONTACT INQUIRIES TAB (REAL-TIME) */}
          {activeTab === 'inquiries' && (
            <AdminInquiriesPanel
              inquiries={inquiries}
              newInquiryIds={newInquiryIds}
              onClearNew={() => setNewInquiryIds(new Set())}
              realtimeError={inquiriesError}
              onInquiriesChange={setInquiries}
              onCreateInvoice={(item) => {
                setPrefillInvoiceClient({
                  name: item.name || '',
                  phone: item.phone || '',
                  email: item.email || '',
                });
                selectTab('invoices');
              }}
              canManage={canManage}
            />
          )}

          {/* 8. SITE & BRAND SETTINGS TAB */}
          {activeTab === 'settings_site' && canManage && <AdminSiteSettingsPanel />}

          {/* 9. PACKAGE MANAGEMENT TAB */}
          {activeTab === 'packages' && <AdminPackagesPanel canManage={canManage} />}

          {/* 10. PRICING & OFFERS TAB */}
          {activeTab === 'offers' && canManage && (
            <AdminOffersPanel
              canManage={canManage}
              onOpenInvoices={() => selectTab('invoices')}
            />
          )}

          {/* 11. ANNOUNCEMENT BAR MANAGER TAB */}
          {activeTab === 'settings_announcement' && canManage && <AdminAnnouncementPanel />}

          {/* 11B. FESTIVAL THEME AUTOMATION MANAGER TAB */}
          {activeTab === 'festivals' && canManage && (
            <AdminFestivalPanel canManage={canManage} />
          )}

          {/* 11C. ZERO-API ADVERTISEMENT GENERATOR TAB */}
          {activeTab === 'ad_generator' && (
            <AdminAdGeneratorPanel coupons={coupons} canManage={canManage} />
          )}

          {/* 9. THEME & COLORS TAB */}
          {activeTab === 'settings_theme' && canManage && <AdminThemeSettingsPanel />}

          {/* 10. NAVBAR & FOOTER TAB */}
          {activeTab === 'settings_navigation' && canManage && <AdminNavigationSettingsPanel />}

          {/* 4C. CLIENT INBOX & VOICE CHAT HUB TAB */}
          {activeTab === 'communication' && (
            <AdminCommunicationPanel
              bookings={bookings}
              orders={orders}
              inquiries={inquiries}
              onOpenBookings={() => selectTab('bookings')}
              onOpenReviews={() => selectTab('reviews')}
              canManage={canManage}
            />
          )}

          {/* 5B. PAYMENTS & RAZORPAY TRACKING TAB */}
          {activeTab === 'payments' && (
            <AdminPaymentsPanel
              orders={orders}
              projects={projects}
              isOwner={isOwner}
              canManage={canManage}
              onRefresh={loadTabData}
            />
          )}

          {/* 12. SMART NOTIFICATIONS & ALERT SETTINGS TAB */}
          {activeTab === 'notifications' && (
            <AdminNotificationsPanel canManage={canManage} />
          )}

          {/* 13. UNDER MAINTENANCE & GLOBAL FEATURE SWITCHES TAB */}
          {activeTab === 'settings_maintenance' && canManage && <AdminMaintenancePanel />}

          {/* 11. INTEGRATIONS TAB */}
          {activeTab === 'settings_integrations' && isOwner && <AdminIntegrationsPanel />}
        </>
      )}

      {/* Share Booking Modal (Any WhatsApp number + Full details preview) */}
      {shareBooking && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Share Consultation Details"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 p-4 backdrop-blur-sm"
        >
          <div className="w-full max-w-md rounded-2xl border border-blue-200 bg-white p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-blue-100 pb-3">
              <div>
                <h2 className="font-heading text-base font-bold text-slate-900">
                  Share Consultation via WhatsApp
                </h2>
                <p className="text-[11px] text-slate-500">{shareBooking.id}</p>
              </div>
              <button
                type="button"
                onClick={() => setShareBooking(null)}
                aria-label="Close share dialog"
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X size={16} />
              </button>
            </div>

            <div className="space-y-1.5 text-xs">
              <label htmlFor="share-wa-phone" className="block font-semibold text-slate-800">
                WhatsApp Phone Number (auto-filled from booking, editable)
              </label>
              <input
                id="share-wa-phone"
                type="tel"
                value={shareWaPhone}
                onChange={(e) => setShareWaPhone(e.target.value)}
                placeholder="e.g. 7010123479 or leave blank to pick contact"
                className="min-h-[42px] w-full rounded-btn border border-blue-200 bg-slate-50 px-3 text-xs text-slate-900 focus:border-blue-600 focus:bg-white focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Message Preview
              </p>
              <pre className="whitespace-pre-wrap rounded-xl border border-blue-100 bg-blue-50/50 p-3 font-sans text-xs text-slate-800 leading-relaxed">
                {buildBookingShareText(shareBooking)}
              </pre>
            </div>

            <div className="flex flex-wrap gap-2 pt-1">
              <a
                href={buildWhatsAppSendUrl(shareWaPhone, buildBookingShareText(shareBooking))}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-btn bg-emerald-600 px-4 text-xs font-bold text-white hover:bg-emerald-700"
              >
                <MessageCircle size={15} />
                <span>Send on WhatsApp</span>
              </a>
              <button
                type="button"
                onClick={async () => {
                  await navigator.clipboard.writeText(buildBookingShareText(shareBooking));
                  toast.success('Full booking details copied!');
                }}
                className="btn-gold-outline min-h-[42px] px-3.5 text-xs gap-1.5"
              >
                <Copy size={14} />
                <span>Copy</span>
              </button>
              {typeof navigator !== 'undefined' && typeof navigator.share === 'function' && (
                <button
                  type="button"
                  onClick={() => {
                    navigator
                      .share({
                        title: `Loga ML Consultation (${shareBooking.id})`,
                        text: buildBookingShareText(shareBooking),
                      })
                      .catch(() => {});
                  }}
                  className="btn-gold-outline min-h-[42px] px-3 text-xs gap-1"
                >
                  <Share2 size={14} />
                  <span>More</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </AdminShell>
  );
}
