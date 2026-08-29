import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import DashboardSidebar from '../../components/Tailor/DashboardSidebar'
import API_URL from '../../config/api'

const TailorOrders = () => {
    const navigate = useNavigate();
    const [tailorData, setTailorData] = useState(null);
    const [orders, setOrders] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [selectedStatus, setSelectedStatus] = useState('All');
    const [selectedDateRange, setSelectedDateRange] = useState('all');
    const [openMenuId, setOpenMenuId] = useState(null);
    const [showReadOnlySummary, setShowReadOnlySummary] = useState(false);
    const [readOnlySummaryLoading, setReadOnlySummaryLoading] = useState(false);
    const [readOnlySummaryError, setReadOnlySummaryError] = useState('');
    const [readOnlySummaryOrder, setReadOnlySummaryOrder] = useState(null);

    useEffect(() => {
        const userInfo = localStorage.getItem('userInfo');
        if (!userInfo) {
            navigate('/login');
            return;
        }
        try {
            const user = JSON.parse(userInfo);
            if (user.role !== 'tailor' && user.userType !== 'tailor') {
                navigate('/');
                return;
            }
            setTailorData(user);
        } catch (error) {
            navigate('/login');
        }
    }, [navigate]);

    // Fetch orders from backend
    useEffect(() => {
        const fetchOrders = async () => {
            if (!tailorData?._id) return;

            try {
                setLoading(true);
                setError(null);
                // Fetch a larger dataset so status filters (like Cancelled) are accurate.
                const response = await fetch(`${API_URL}/api/orders/${tailorData._id}?limit=1000`);

                if (!response.ok) {
                    throw new Error('Failed to fetch orders');
                }

                const data = await response.json();
                setOrders(data.orders || []);
            } catch (err) {
                console.error('Error fetching orders:', err);
                setError(err.message);
            } finally {
                setLoading(false);
            }
        };

        fetchOrders();
    }, [tailorData]);

    const handleLogout = () => {
        localStorage.removeItem('userInfo');
        navigate('/login');
    };

    const handleUpdateTailorData = (updatedData) => {
        setTailorData(updatedData);
    };

    const isPayLaterOrder = (order) => {
        const remaining = Number(order?.remainingAmount || 0);
        const status = order?.paymentStatus;

        // Pay Later should show only orders that still have unpaid due amount.
        if (remaining <= 0 || status === 'paid') return false;

        return Boolean(order?.payLaterEnabled) ||
            status === 'scheduled' ||
            status === 'partial' ||
            Boolean(order?.payLaterDate);
    };

    const FILTER_OPTIONS = [
        'All',
        'Pay Later',
        'Manual Bill',
        'Payment Completed',
        'Order Created',
        'Cutting Completed',
        'Order Completed',
        'Cancelled',
        'Delivered'
    ];

    const DATE_RANGE_OPTIONS = [
        { label: 'All Time', value: 'all' },
        { label: 'Last 15 Days', value: '15d' },
        { label: 'Last 1 Month', value: '1m' },
        { label: 'Last 2 Months', value: '2m' },
        { label: 'Last 3 Months', value: '3m' },
        { label: 'Last 6 Months', value: '6m' },
        { label: 'Last 1 Year', value: '1y' }
    ];

    const hasAnyRemainingDue = (order) => {
        const remainingAmount = Number(order?.remainingAmount || 0);
        const payLaterAmount = Number(order?.payLaterAmount || 0);
        const total = Number(order?.price || 0);
        const advance = Number(order?.advancePayment || 0);
        const discount = Number(order?.discountAmount ?? order?.discount ?? 0);
        const currentPaid = Number(order?.currentPaymentAmount || 0);
        const computedRemaining = Math.max(0, total - advance - discount - currentPaid);
        const paymentStatus = order?.paymentStatus;

        return (
            remainingAmount > 0 ||
            payLaterAmount > 0 ||
            computedRemaining > 0 ||
            paymentStatus === 'partial' ||
            paymentStatus === 'scheduled' ||
            paymentStatus === 'unpaid'
        ) && paymentStatus !== 'paid';
    };

    const matchesFilter = (order, filter) => {
        if (filter === 'All') return true;
        if (filter === 'Pay Later') return isPayLaterOrder(order);
        if (filter === 'Manual Bill') return Boolean(order?.isManualBill);
        if (filter === 'Cancelled') return order.status === 'Cancelled' || order.status === 'Canceled';
        return order.status === filter;
    };

    const matchesDateRange = (order, selectedRange) => {
        if (selectedRange === 'all') return true;

        const orderDate = new Date(order.createdAt);
        if (Number.isNaN(orderDate.getTime())) return false;

        const now = new Date();
        let fromDate = new Date(now);

        if (selectedRange === '15d') {
            fromDate.setDate(now.getDate() - 15);
        } else if (selectedRange === '1m') {
            fromDate.setMonth(now.getMonth() - 1);
        } else if (selectedRange === '2m') {
            fromDate.setMonth(now.getMonth() - 2);
        } else if (selectedRange === '3m') {
            fromDate.setMonth(now.getMonth() - 3);
        } else if (selectedRange === '6m') {
            fromDate.setMonth(now.getMonth() - 6);
        } else if (selectedRange === '1y') {
            fromDate.setFullYear(now.getFullYear() - 1);
        }

        return orderDate >= fromDate && orderDate <= now;
    };

    // Calculate stats from orders
    const stats = {
        total: orders.length,
        orderCreated: orders.filter(o => o.status === 'Order Created').length,
        cuttingCompleted: orders.filter(o => o.status === 'Cutting Completed').length,
        paymentCompleted: orders.filter(o => o.status === 'Payment Completed').length,
        payLater: orders.filter(isPayLaterOrder).length
    };

    // Filter orders by status / payment mode
    const filteredOrders = orders.filter(
        (order) => matchesFilter(order, selectedStatus) && matchesDateRange(order, selectedDateRange)
    );

    const getOrderStatusLabel = (order) => {
        if (order?.isManualBill) return 'Manual Bill';
        if (isPayLaterOrder(order)) return 'Pay Later';
        return order.status;
    };

    const getOrderStatusBadgeClass = (order) => {
        if (order?.isManualBill) {
            return 'bg-violet-100 text-violet-700 border border-violet-200';
        }
        if (isPayLaterOrder(order)) {
            return 'bg-orange-100 text-orange-700 border border-orange-200';
        }

        switch (order.status) {
            case 'Order Created':
                return 'bg-amber-100 text-amber-700';
            case 'Cutting Completed':
                return 'bg-blue-100 text-blue-700';
            case 'Order Completed':
                return 'bg-emerald-100 text-emerald-700';
            case 'Payment Completed':
                return 'bg-indigo-100 text-indigo-700';
            case 'Delivered':
                return 'bg-slate-100 text-slate-700 border border-slate-200';
            case 'Cancelled':
                return 'bg-red-100 text-red-700';
            default:
                return 'bg-slate-100 text-slate-700';
        }
    };

    // Format date
    const formatDate = (dateString) => {
        if (!dateString) return '-';
        const date = new Date(dateString);
        if (Number.isNaN(date.getTime())) return '-';
        return date.toLocaleDateString('en-IN', {
            year: 'numeric',
            month: 'short',
            day: 'numeric'
        });
    };

    // Format price
    const formatPrice = (price) => {
        return `₹${price.toLocaleString('en-IN')}`;
    };

    // Get shortened order ID
    const getShortenedId = (id) => {
        return `ORD-${id.slice(-6).toUpperCase()}`;
    };

    const getInvoiceImageLink = (orderId) => `${API_URL}/api/orders/${orderId}/invoice-jpg`;

    const isImageInvoiceStatus = () => true;

    const buildTextInvoiceMessage = (order) => {
        return `Hello ${order.customerName},\n\n` +
            `Your invoice for Order #${order._id.slice(-6).toUpperCase()} is ready.\n\n` +
            `Total Amount: ₹${order.price}\n` +
            `Advance Paid: ₹${order.advancePayment || 0}\n` +
            `Balance Due: ₹${(order.price || 0) - (order.advancePayment || 0)}\n\n` +
            `Thank you,\nKStitch`;
    };

    const formatPhoneNumber = (phone) => {
        if (!phone) return '';
        // Remove any spaces, dashes, or special characters
        let cleaned = phone.replace(/[\s\-\(\)]/g, '');

        // Add +91 country code if not present
        if (!cleaned.startsWith('+')) {
            if (cleaned.startsWith('91')) {
                cleaned = '+' + cleaned;
            } else {
                cleaned = '+91' + cleaned;
            }
        }
        return cleaned;
    };

    const handleSendInvoice = async (order) => {
        if (!order?.customerPhone) return;
        const phone = formatPhoneNumber(order.customerPhone);

        try {
            await navigator.clipboard.writeText(phone);
            const toast = document.createElement('div');
            toast.textContent = `📋 Phone copied: ${phone}`;
            toast.className = 'fixed bottom-20 left-1/2 -translate-x-1/2 bg-slate-800 text-white px-4 py-2 rounded-lg shadow-lg text-sm font-medium z-[9999] animate-fade-in';
            document.body.appendChild(toast);
            setTimeout(() => {
                toast.classList.add('opacity-0', 'transition-opacity');
                setTimeout(() => document.body.removeChild(toast), 300);
            }, 2000);
        } catch (err) {
            console.log('Clipboard copy failed:', err);
        }

        try {
            const invoiceImageUrl = getInvoiceImageLink(order._id);
            const response = await fetch(invoiceImageUrl);
            const blob = await response.blob();

            const fileName = `Invoice_${order._id.slice(-6).toUpperCase()}_${(order.customerName || 'Customer').replace(/\s+/g, '_')}.jpg`;
            const file = new File([blob], fileName, { type: 'image/jpeg' });

            if (navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) {
                try {
                    await navigator.share({ files: [file] });
                    return;
                } catch (shareError) {
                    if (shareError?.name !== 'AbortError') {
                        throw shareError;
                    }
                }
            }

            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = fileName;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);

            await new Promise(resolve => setTimeout(resolve, 500));
            window.open(`https://wa.me/${phone}`, '_blank');
        } catch (error) {
            console.error('Error sharing invoice image:', error);
            const message = buildTextInvoiceMessage(order);
            const whatsappUrl = `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
            window.open(whatsappUrl, '_blank');
        }
    };

    const handleViewInvoice = (order) => {
        if (isImageInvoiceStatus(order.status)) {
            window.open(getInvoiceImageLink(order._id), '_blank');
            return;
        }

        if (!order?.customerPhone) return;
        const phone = formatPhoneNumber(order.customerPhone);
        const message = buildTextInvoiceMessage(order);
        const whatsappUrl = `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
        window.open(whatsappUrl, '_blank');
    };

    const formatCurrency = (value) => {
        const amount = Number(value || 0);
        return `Rs. ${amount.toLocaleString('en-IN')}`;
    };

    const isCancelledOrder = (order) => order?.status === 'Cancelled' || order?.status === 'Canceled';

    const shouldOpenReadOnlySummary = (order) => {
        if (!order) return false;
        return Boolean(order.isManualBill) || order.status === 'Delivered' || isCancelledOrder(order);
    };

    const closeReadOnlySummary = () => {
        setShowReadOnlySummary(false);
        setReadOnlySummaryLoading(false);
        setReadOnlySummaryError('');
        setReadOnlySummaryOrder(null);
    };

    const openReadOnlySummary = async (order) => {
        try {
            setShowReadOnlySummary(true);
            setReadOnlySummaryLoading(true);
            setReadOnlySummaryError('');
            setReadOnlySummaryOrder(null);

            const response = await fetch(`${API_URL}/api/orders/details/${order._id}`);
            if (!response.ok) {
                throw new Error('Failed to load order summary');
            }

            const data = await response.json();
            setReadOnlySummaryOrder(data.order || order);
        } catch (err) {
            setReadOnlySummaryError(err.message || 'Unable to load order summary');
        } finally {
            setReadOnlySummaryLoading(false);
        }
    };

    const handleOpenOrder = (order) => {
        if (shouldOpenReadOnlySummary(order)) {
            openReadOnlySummary(order);
            return;
        }
        navigate(`/orders/${order._id}`);
    };

    const getPaymentSnapshot = (order) => {
        const total = Number(order?.price || 0);
        const discount = Number(order?.discountAmount ?? order?.discount ?? 0);
        const netTotal = Math.max(0, total - discount);
        const explicitPaid = Number(order?.advancePayment || 0) + Number(order?.currentPaymentAmount || 0);
        const remainingFromData = order?.remainingAmount;
        const fallbackRemaining = Math.max(0, netTotal - explicitPaid);
        const remaining = Number(remainingFromData ?? fallbackRemaining);
        const paid = remainingFromData !== undefined && remainingFromData !== null
            ? Math.max(0, netTotal - remaining)
            : Math.max(0, explicitPaid);

        return { total, paid, discount, remaining };
    };

    const getMeasurementEntries = (measurements) => {
        if (!measurements || typeof measurements !== 'object') return [];
        return Object.entries(measurements);
    };

    if (!tailorData) {
        return (
            <div className="w-full min-h-screen flex items-center justify-center bg-[#f5f5f0]">
                <div className="text-slate-600 text-lg">Loading...</div>
            </div>
        );
    }

    return (
        <div className="w-full min-h-screen flex bg-[#f5f5f0] text-slate-900 overflow-x-hidden">
            {/* Sidebar with Profile Modal */}
            <DashboardSidebar
                tailorData={tailorData}
                onLogout={handleLogout}
                onUpdateTailorData={handleUpdateTailorData}
            />

            {/* Main Content */}
            <main className="flex-1 lg:ml-72 p-3 pb-22 md:p-6 lg:p-8 dashboard-main-mobile min-w-0">
                <header className="mb-4 md:mb-8 flex items-start justify-between gap-2 md:gap-3">
                    <div className="min-w-0">
                        <h1 className="text-[30px] md:text-3xl font-serif font-bold text-slate-800 leading-none mb-1">Orders</h1>
                        <p className="text-xs md:text-base text-slate-500 leading-tight [@media(max-height:760px)]:text-[11px]">Manage all your customer orders</p>
                    </div>
                    <div className="shrink-0 w-[122px] md:w-auto">
                        <label className="block text-[10px] md:text-xs font-semibold text-slate-500 mb-1 leading-tight">
                            Sort by Time
                        </label>
                        <div className="relative">
                            <select
                                value={selectedDateRange}
                                onChange={(e) => setSelectedDateRange(e.target.value)}
                                aria-label="Sort orders by time range"
                                className="h-11 md:h-14 w-full md:min-w-[168px] rounded-lg border border-slate-300 bg-white pl-2 pr-7 md:pl-3 md:pr-9 text-[8px] md:text-[8px] text-slate-800 leading-tight appearance-none outline-none focus:ring-2 focus:ring-[#6b4423]/20 focus:border-[#6b4423]"
                            >
                                {DATE_RANGE_OPTIONS.map((range) => (
                                    <option
                                        key={range.value}
                                        value={range.value}
                                        className="bg-white text-slate-800"
                                    >
                                        {range.label}
                                    </option>
                                ))}
                            </select>
                            <svg
                                className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-600"
                                fill="none"
                                stroke="currentColor"
                                viewBox="0 0 24 24"
                            >
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M19 9l-7 7-7-7" />
                            </svg>
                        </div>
                    </div>
                </header>

                {/* Stats Cards - Synced for Mobile & Desktop */}
                <div className="grid grid-cols-3 md:grid-cols-5 lg:grid-cols-5 gap-2 md:gap-4 mb-4 md:mb-8">
                    <div className="bg-white border border-slate-200 p-2.5 md:p-6 rounded-xl md:rounded-2xl shadow-sm">
                        <p className="text-slate-500 text-[9px] md:text-sm font-medium mb-0.5 uppercase tracking-wide leading-tight">Total</p>
                        <p className="text-lg md:text-3xl font-bold text-slate-900 leading-none">{stats.total}</p>
                    </div>
                    <div className="bg-white border border-slate-200 p-2.5 md:p-6 rounded-xl md:rounded-2xl shadow-sm">
                        <p className="text-slate-500 text-[9px] md:text-sm font-medium mb-0.5 uppercase tracking-wide leading-tight">Order Created</p>
                        <p className="text-lg md:text-3xl font-bold text-amber-600 leading-none">{stats.orderCreated}</p>
                    </div>
                    <div className="bg-white border border-slate-200 p-2.5 md:p-6 rounded-xl md:rounded-2xl shadow-sm">
                        <p className="text-slate-500 text-[9px] md:text-sm font-medium mb-0.5 uppercase tracking-wide leading-tight">Cutting Done</p>
                        <p className="text-lg md:text-3xl font-bold text-blue-600 leading-none">{stats.cuttingCompleted}</p>
                    </div>
                    <div className="bg-white border border-slate-200 p-2.5 md:p-6 rounded-xl md:rounded-2xl shadow-sm">
                        <p className="text-slate-500 text-[9px] md:text-sm font-medium mb-0.5 uppercase tracking-wide leading-tight">Payment Done</p>
                        <p className="text-lg md:text-3xl font-bold text-indigo-600 leading-none">{stats.paymentCompleted}</p>
                    </div>
                    <div className="bg-white border border-slate-200 p-2.5 md:p-6 rounded-xl md:rounded-2xl shadow-sm">
                        <p className="text-slate-500 text-[9px] md:text-sm font-medium mb-0.5 uppercase tracking-wide leading-tight">Pay Later</p>
                        <p className="text-lg md:text-3xl font-bold text-orange-600 leading-none">{stats.payLater}</p>
                    </div>
                </div>

                {/* Status Filters - Redesigned for Mobile (Horizontal Pills) */}
                <div className="mb-4 overflow-x-auto no-scrollbar pb-1">
                    <div className="flex gap-2 min-w-max md:flex-wrap md:min-w-0">
                        {FILTER_OPTIONS.map((status) => (
                            <button
                                key={status}
                                onClick={() => setSelectedStatus(status)}
                                className={`px-3 py-1.5 rounded-full text-[11px] md:text-sm font-medium transition-all whitespace-nowrap ${selectedStatus === status
                                    ? 'bg-[#6b4423] text-white shadow-md'
                                    : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
                                    }`}
                            >
                                {status}
                            </button>
                        ))}
                    </div>
                </div>

                <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
                    {loading ? (
                        <>
                            <div className="hidden md:grid md:p-6 grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-4">
                                {Array.from({ length: 5 }).map((_, i) => (
                                    <div
                                        key={i}
                                        className="bg-white/60 border border-gray-200 shadow-sm rounded-2xl p-5 overflow-hidden"
                                        style={{ animationDelay: `${i * 80}ms` }}
                                    >
                                        <div className="flex justify-between items-start mb-4">
                                            <div className="space-y-1.5">
                                                <div className="h-5 w-20 bg-slate-200 rounded-md skeleton-shimmer" />
                                                <div className="h-3.5 w-14 bg-slate-100 rounded-md skeleton-shimmer" />
                                            </div>
                                            <div className="h-6 w-24 bg-slate-200 rounded-full skeleton-shimmer" />
                                        </div>
                                        <div className="grid grid-cols-2 gap-4 mb-4">
                                            <div className="space-y-1.5">
                                                <div className="h-3 w-14 bg-slate-100 rounded skeleton-shimmer" />
                                                <div className="h-4 w-20 bg-slate-200 rounded skeleton-shimmer" />
                                            </div>
                                            <div className="space-y-1.5">
                                                <div className="h-3 w-16 bg-slate-100 rounded skeleton-shimmer" />
                                                <div className="h-4 w-20 bg-slate-200 rounded skeleton-shimmer" />
                                            </div>
                                        </div>
                                        <div className="pb-4 border-b border-gray-200 space-y-1.5 mb-4">
                                            <div className="h-3 w-12 bg-slate-100 rounded skeleton-shimmer" />
                                            <div className="h-4 w-28 bg-slate-200 rounded skeleton-shimmer" />
                                        </div>
                                        <div className="flex justify-end">
                                            <div className="w-10 h-10 rounded-full bg-slate-100 skeleton-shimmer" />
                                        </div>
                                    </div>
                                ))}
                            </div>

                            <div className="md:hidden flex flex-col divide-y divide-gray-100 bg-white">
                                {Array.from({ length: 6 }).map((_, i) => (
                                    <div
                                        key={i}
                                        className="flex items-center justify-between p-3 min-h-[60px]"
                                        style={{ animationDelay: `${i * 60}ms` }}
                                    >
                                        <div className="flex flex-col gap-1.5 flex-1 min-w-0 pr-3">
                                            <div className="h-4 w-32 bg-slate-200 rounded skeleton-shimmer" />
                                            <div className="h-3 w-16 bg-slate-100 rounded skeleton-shimmer" />
                                        </div>
                                        <div className="flex flex-col items-center gap-1.5 px-2 shrink-0">
                                            <div className="h-4 w-20 bg-slate-200 rounded-full skeleton-shimmer" />
                                            <div className="h-3 w-14 bg-slate-100 rounded skeleton-shimmer" />
                                        </div>
                                        <div className="flex items-center gap-1.5 pl-2 shrink-0">
                                            <div className="w-8 h-8 rounded-full bg-green-100 skeleton-shimmer" />
                                            <div className="w-8 h-8 rounded-full bg-slate-100 skeleton-shimmer" />
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </>
                    ) : error ? (
                        <div className="p-8 text-center">
                            <div className="text-red-600 text-lg mb-2 flex items-center justify-center gap-2">
                                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                                </svg>
                                Error
                            </div>
                            <p className="text-slate-600">{error}</p>
                        </div>
                    ) : filteredOrders.length === 0 ? (
                        <div className="p-8 text-center text-slate-500">
                            <div className="flex justify-center mb-4">
                                <svg className="w-16 h-16 text-slate-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
                                </svg>
                            </div>
                            <p className="text-lg font-medium">
                                {selectedStatus === 'All' ? 'No orders found' : `No ${selectedStatus.toLowerCase()} orders found`}
                            </p>
                            <p className="text-sm mt-2">Try a different status or time filter.</p>
                        </div>
                    ) : (
                        <>
                            <div className="md:hidden flex flex-col divide-y divide-gray-100 bg-white">
                                {filteredOrders.map((order) => {
                                    // Inline due date logic for simplicity
                                    let dateText = '-';
                                    let dateClass = 'text-slate-500';

                                    if (order.dueDate) {
                                        const today = new Date(); today.setHours(0, 0, 0, 0);
                                        const due = new Date(order.dueDate); due.setHours(0, 0, 0, 0);
                                        const diffTime = due.getTime() - today.getTime();
                                        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

                                        const dateStr = new Date(order.dueDate).toLocaleDateString('en-US', { day: 'numeric', month: 'short' });

                                        if (diffDays < 0) {
                                            dateText = `${dateStr} (${Math.abs(diffDays)}d overdue)`;
                                            dateClass = 'text-red-600 font-bold';
                                        } else if (diffDays === 0) {
                                            dateText = `${dateStr} (Today!)`;
                                            dateClass = 'text-orange-600 font-bold';
                                        } else if (diffDays <= 3) {
                                            dateText = `${dateStr} (${diffDays}d left)`;
                                            dateClass = 'text-amber-600 font-medium';
                                        } else {
                                            dateText = dateStr;
                                            dateClass = 'text-slate-600';
                                        }
                                    }

                                    return (
                                        <div
                                            key={order._id}
                                            onClick={() => handleOpenOrder(order)}
                                            className="flex items-center justify-between p-2.5 active:bg-slate-50 transition-colors cursor-pointer min-h-[66px]"
                                        >
                                            {/* Left: Customer & ID */}
                                            <div className="flex flex-col min-w-0 flex-1 pr-2">
                                                <p className="text-xl font-bold text-slate-800 leading-tight break-words">
                                                    {order.customerName}
                                                </p>
                                                <div className="flex items-center gap-1.5 mt-0.5">
                                                    <span className="text-[11px] font-medium text-slate-500">
                                                        #{order._id.slice(-6).toUpperCase()}
                                                    </span>
                                                    <span className="text-[10px] text-slate-400">•</span>
                                                    <span className="text-[12px] font-bold text-slate-700">
                                                        {formatPrice(order.price)}
                                                    </span>
                                                </div>
                                            </div>

                                            {/* Center: Status & Due Date */}
                                            <div className="flex flex-col items-center min-w-[88px] px-1">
                                                <span className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold mb-1 whitespace-nowrap leading-tight ${getOrderStatusBadgeClass(order)}`}>
                                                    {getOrderStatusLabel(order)}
                                                </span>
                                                <span className={`text-[11px] ${dateClass} text-center leading-tight`}>
                                                    {dateText.replace(/ \(.*\)/, '')}
                                                    {dateText.includes('overdue') && <span className="block text-[10px] font-extrabold text-red-600">Overdue</span>}
                                                    {dateText.includes('Today') && <span className="block text-[10px] font-extrabold text-orange-600">Today</span>}
                                                    {dateText.includes('left') && <span className="block text-[10px] font-bold text-amber-600">{dateText.match(/\d+d left/)?.[0]}</span>}
                                                </span>
                                            </div>

                                            {/* Right: Actions Menu */}
                                            <div
                                                className="pl-2 shrink-0"
                                                onClick={(e) => e.stopPropagation()}
                                            >
                                                <div className="relative">
                                                    <button
                                                        onClick={() => setOpenMenuId(openMenuId === order._id ? null : order._id)}
                                                        className="w-9 h-9 bg-slate-100 text-slate-600 rounded-full flex items-center justify-center hover:bg-slate-200 active:scale-95 transition-all outline-none"
                                                        aria-label="Order actions"
                                                    >
                                                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v.01M12 12v.01M12 18v.01" />
                                                        </svg>
                                                    </button>
                                                    {openMenuId === order._id && (
                                                        <div className="absolute right-0 top-12 z-20 w-44 rounded-xl border border-slate-200 bg-white shadow-lg p-1">
                                                            <button
                                                                onClick={() => {
                                                                    handleSendInvoice(order);
                                                                    setOpenMenuId(null);
                                                                }}
                                                                disabled={!order.customerPhone}
                                                                className="w-full text-left px-3 py-2 text-sm rounded-lg hover:bg-slate-50 disabled:text-slate-300"
                                                            >
                                                                Send Invoice
                                                            </button>
                                                            <button
                                                                onClick={() => {
                                                                    handleViewInvoice(order);
                                                                    setOpenMenuId(null);
                                                                }}
                                                                className="w-full text-left px-3 py-2 text-sm rounded-lg hover:bg-slate-50"
                                                            >
                                                                View Invoice
                                                            </button>
                                                            <button
                                                                onClick={() => {
                                                                    handleOpenOrder(order);
                                                                    setOpenMenuId(null);
                                                                }}
                                                                className="w-full text-left px-3 py-2 text-sm rounded-lg hover:bg-slate-50"
                                                            >
                                                                {shouldOpenReadOnlySummary(order) ? 'View Summary' : 'More Options'}
                                                            </button>
                                                        </div>
                                                    )}
                                                </div>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>

                            {/* Desktop View: Table */}
                            <div className="hidden md:block overflow-x-auto">
                                <table className="w-full">
                                    <thead className="bg-white/40">
                                        <tr>
                                            <th className="px-6 py-4 text-left text-sm font-semibold text-slate-700">Order ID</th>
                                            <th className="px-6 py-4 text-left text-sm font-semibold text-slate-700">Customer</th>
                                            <th className="px-6 py-4 text-left text-sm font-semibold text-slate-700">Phone</th>
                                            <th className="px-6 py-4 text-left text-sm font-semibold text-slate-700">Item</th>
                                            <th className="px-6 py-4 text-left text-sm font-semibold text-slate-700">Status</th>
                                            <th className="px-6 py-4 text-left text-sm font-semibold text-slate-700">Due Date</th>
                                            <th className="px-6 py-4 text-left text-sm font-semibold text-slate-700">Amount</th>
                                            <th className="px-6 py-4 text-left text-sm font-semibold text-slate-700">Actions</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {filteredOrders.map((order) => (
                                            <tr key={order._id} className="border-t border-white/30 hover:bg-white/20 transition-colors">
                                                <td className="px-6 py-4 text-sm font-medium text-slate-900">
                                                    {getShortenedId(order._id)}
                                                </td>
                                                <td className="px-6 py-4 text-sm text-slate-700">{order.customerName}</td>
                                                <td className="px-6 py-4 text-sm text-slate-600">{order.customerPhone}</td>
                                                <td className="px-6 py-4 text-sm text-slate-700">{order.orderType}</td>
                                                <td className="px-6 py-4">
                                                    <span className={`px-3 py-1 rounded-full text-xs font-medium ${getOrderStatusBadgeClass(order)}`}>
                                                        {getOrderStatusLabel(order)}
                                                    </span>
                                                </td>
                                                <td className="px-6 py-4 text-sm text-slate-600">
                                                    {order.dueDate ? formatDate(order.dueDate) : '-'}
                                                </td>
                                                <td className="px-6 py-4 text-sm font-semibold text-slate-900">
                                                    {formatPrice(order.price)}
                                                </td>
                                                <td className="px-6 py-4">
                                                    <div className="relative inline-flex">
                                                        <button
                                                            onClick={() => setOpenMenuId(openMenuId === order._id ? null : order._id)}
                                                            className="w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center"
                                                            aria-label="Order actions"
                                                        >
                                                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v.01M12 12v.01M12 18v.01" />
                                                            </svg>
                                                        </button>
                                                        {openMenuId === order._id && (
                                                            <div className="absolute right-0 top-11 z-20 w-44 rounded-xl border border-slate-200 bg-white shadow-lg p-1">
                                                                <button
                                                                    onClick={() => {
                                                                        handleSendInvoice(order);
                                                                        setOpenMenuId(null);
                                                                    }}
                                                                    disabled={!order.customerPhone}
                                                                    className="w-full text-left px-3 py-2 text-sm rounded-lg hover:bg-slate-50 disabled:text-slate-300"
                                                                >
                                                                    Send Invoice
                                                                </button>
                                                                <button
                                                                    onClick={() => {
                                                                        handleViewInvoice(order);
                                                                        setOpenMenuId(null);
                                                                    }}
                                                                    className="w-full text-left px-3 py-2 text-sm rounded-lg hover:bg-slate-50"
                                                                >
                                                                    View Invoice
                                                                </button>
                                                                <button
                                                                    onClick={() => {
                                                                        handleOpenOrder(order);
                                                                        setOpenMenuId(null);
                                                                    }}
                                                                    className="w-full text-left px-3 py-2 text-sm rounded-lg hover:bg-slate-50"
                                                                >
                                                                    {shouldOpenReadOnlySummary(order) ? 'View Summary' : 'More Options'}
                                                                </button>
                                                            </div>
                                                        )}
                                                    </div>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </>
                    )}
                </div>

                <style>{`
                    .skeleton-shimmer {
                        position: relative;
                        overflow: hidden;
                    }

                    .skeleton-shimmer::after {
                        content: '';
                        position: absolute;
                        inset: 0;
                        transform: translateX(-100%);
                        background-image: linear-gradient(
                            90deg,
                            rgba(255, 255, 255, 0) 0,
                            rgba(255, 255, 255, 0.5) 50%,
                            rgba(255, 255, 255, 0) 100%
                        );
                        animation: shimmer 1.6s infinite;
                    }
                `}</style>

                {showReadOnlySummary && (
                    <div className="fixed inset-0 z-[70] bg-slate-950/45 backdrop-blur-sm p-4 md:p-8">
                        <div className="mx-auto mt-2 md:mt-8 w-full max-w-3xl rounded-3xl border border-slate-200 bg-[#fdf8f2] shadow-2xl overflow-hidden">
                            <div className="px-5 py-4 md:px-7 md:py-5 border-b border-slate-200 bg-white/90 flex items-start justify-between gap-4">
                                <div>
                                    <p className="text-xs font-semibold tracking-[0.22em] text-[#8a684a] uppercase">Read-Only Order View</p>
                                    <h3 className="text-xl md:text-2xl font-bold text-slate-900 mt-1">
                                        {readOnlySummaryOrder?.status === 'Delivered'
                                            ? 'Delivered Order Details'
                                            : isCancelledOrder(readOnlySummaryOrder)
                                                ? 'Cancelled Order Details'
                                                : 'Manual Bill Details'}
                                    </h3>
                                    {readOnlySummaryOrder?._id && (
                                        <p className="text-sm text-slate-500 mt-1">#{readOnlySummaryOrder._id.slice(-6).toUpperCase()}</p>
                                    )}
                                </div>
                                <button
                                    onClick={closeReadOnlySummary}
                                    className="h-10 w-10 rounded-full border border-slate-300 text-slate-500 hover:bg-slate-100 transition-colors"
                                    aria-label="Close read-only order summary"
                                >
                                    <svg className="h-5 w-5 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                    </svg>
                                </button>
                            </div>

                            <div className="p-5 md:p-7 max-h-[70vh] overflow-y-auto">
                                {readOnlySummaryLoading ? (
                                    <div className="space-y-4 py-2">
                                        {/* Summary section skeleton */}
                                        <div className="rounded-2xl border border-[#ead8c4] bg-white p-4 md:p-5">
                                            <div className="h-3 w-28 rounded skeleton-shimmer mb-4" />
                                            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                                                {Array.from({ length: 6 }).map((_, i) => (
                                                    <div key={i} className="space-y-1.5">
                                                        <div className="h-3 w-16 rounded skeleton-shimmer" />
                                                        <div className="h-4 w-24 rounded skeleton-shimmer" />
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                        {/* Customer section skeleton */}
                                        <div className="rounded-2xl border border-[#ead8c4] bg-white p-4 md:p-5">
                                            <div className="h-3 w-28 rounded skeleton-shimmer mb-4" />
                                            <div className="grid grid-cols-2 gap-4">
                                                {Array.from({ length: 4 }).map((_, i) => (
                                                    <div key={i} className="space-y-1.5">
                                                        <div className="h-3 w-12 rounded skeleton-shimmer" />
                                                        <div className="h-4 w-28 rounded skeleton-shimmer" />
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                        {/* Payment section skeleton */}
                                        <div className="rounded-2xl border border-[#ead8c4] bg-white p-4 md:p-5">
                                            <div className="h-3 w-28 rounded skeleton-shimmer mb-4" />
                                            <div className="grid grid-cols-2 gap-3">
                                                {Array.from({ length: 4 }).map((_, i) => (
                                                    <div key={i} className="flex justify-between">
                                                        <div className="h-4 w-20 rounded skeleton-shimmer" />
                                                        <div className="h-4 w-16 rounded skeleton-shimmer" />
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    </div>
                                ) : readOnlySummaryError ? (
                                    <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-red-700 text-sm">
                                        {readOnlySummaryError}
                                    </div>
                                ) : readOnlySummaryOrder ? (
                                    <div className="space-y-4">
                                        {(() => {
                                            const orderView = readOnlySummaryOrder;
                                            const payment = getPaymentSnapshot(orderView);
                                            const showPaymentSection = !isCancelledOrder(orderView);
                                            const legacyMeasurements = getMeasurementEntries(orderView.measurements);
                                            const hasOrderItems = Array.isArray(orderView.orderItems) && orderView.orderItems.length > 0;
                                            return (
                                                <>
                                        <section className="rounded-2xl border border-[#ead8c4] bg-white p-4 md:p-5">
                                            <h4 className="text-sm font-bold uppercase tracking-[0.16em] text-[#8a684a] mb-3">Order Summary</h4>
                                            <div className="grid grid-cols-2 md:grid-cols-3 gap-3 text-sm">
                                                <div>
                                                    <p className="text-slate-500">Order Date</p>
                                                    <p className="font-semibold text-slate-800">{formatDate(orderView.createdAt)}</p>
                                                </div>
                                                <div>
                                                    <p className="text-slate-500">Order Type</p>
                                                    <p className="font-semibold text-slate-800">{orderView.orderType || (orderView.isManualBill ? 'Manual Bill' : 'Order')}</p>
                                                </div>
                                                <div>
                                                    <p className="text-slate-500">Status</p>
                                                    <p className="font-semibold text-slate-800">{orderView.status || 'Order Created'}</p>
                                                </div>
                                                <div>
                                                    <p className="text-slate-500">Due Date</p>
                                                    <p className="font-semibold text-slate-800">{formatDate(orderView.dueDate)}</p>
                                                </div>
                                                <div>
                                                    <p className="text-slate-500">Completed/Delivered</p>
                                                    <p className="font-semibold text-slate-800">{formatDate(orderView.deliveredAt || orderView.completedAt)}</p>
                                                </div>
                                                <div>
                                                    <p className="text-slate-500">Order Code</p>
                                                    <p className="font-semibold text-slate-800">{getShortenedId(orderView._id)}</p>
                                                </div>
                                            </div>
                                            {orderView.notes && (
                                                <div className="mt-3 pt-3 border-t border-slate-100">
                                                    <p className="text-slate-500 text-sm mb-1">Notes</p>
                                                    <p className="text-sm text-slate-800">{orderView.notes}</p>
                                                </div>
                                            )}
                                        </section>

                                        <section className="rounded-2xl border border-[#ead8c4] bg-white p-4 md:p-5">
                                            <h4 className="text-sm font-bold uppercase tracking-[0.16em] text-[#8a684a] mb-3">Customer Detail</h4>
                                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
                                                <div>
                                                    <p className="text-slate-500">Name</p>
                                                    <p className="font-semibold text-slate-800">{orderView.customerName || '-'}</p>
                                                </div>
                                                <div>
                                                    <p className="text-slate-500">Phone</p>
                                                    <p className="font-semibold text-slate-800">{orderView.customerPhone || '-'}</p>
                                                </div>
                                                <div>
                                                    <p className="text-slate-500">Email</p>
                                                    <p className="font-semibold text-slate-800">{orderView.customerEmail || '-'}</p>
                                                </div>
                                            </div>
                                        </section>

                                        <section className="rounded-2xl border border-[#ead8c4] bg-white p-4 md:p-5">
                                            <h4 className="text-sm font-bold uppercase tracking-[0.16em] text-[#8a684a] mb-3">Measurement Detail (At Order Creation)</h4>
                                            {hasOrderItems ? (
                                                <div className="space-y-3">
                                                    {orderView.orderItems.map((item, idx) => {
                                                        const itemMeasurements = getMeasurementEntries(item.measurements);
                                                        const itemExtra = getMeasurementEntries(item.extraMeasurements);
                                                        return (
                                                            <div key={item._id || `${item.garmentType || 'item'}-${idx}`} className="rounded-xl border border-slate-200 p-3">
                                                                <div className="flex items-center justify-between gap-2 mb-2">
                                                                    <p className="text-sm font-semibold text-slate-800">{item.garmentType || `Item ${idx + 1}`}</p>
                                                                    <p className="text-xs text-slate-500">Qty: {item.quantity || 1}</p>
                                                                </div>
                                                                {itemMeasurements.length === 0 && itemExtra.length === 0 ? (
                                                                    <p className="text-xs text-slate-500">No measurements recorded</p>
                                                                ) : (
                                                                    <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                                                                        {itemMeasurements.map(([key, value]) => (
                                                                            <div key={`${idx}-m-${key}`} className="rounded-lg bg-slate-50 px-2 py-1.5">
                                                                                <p className="text-[11px] text-slate-500">{key}</p>
                                                                                <p className="text-sm font-semibold text-slate-800">{String(value)}</p>
                                                                            </div>
                                                                        ))}
                                                                        {itemExtra.map(([key, value]) => (
                                                                            <div key={`${idx}-x-${key}`} className="rounded-lg bg-amber-50 px-2 py-1.5">
                                                                                <p className="text-[11px] text-amber-700">{key}</p>
                                                                                <p className="text-sm font-semibold text-slate-800">{String(value)}</p>
                                                                            </div>
                                                                        ))}
                                                                    </div>
                                                                )}
                                                            </div>
                                                        );
                                                    })}
                                                </div>
                                            ) : legacyMeasurements.length > 0 ? (
                                                <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                                                    {legacyMeasurements.map(([key, value]) => (
                                                        <div key={key} className="rounded-lg bg-slate-50 px-2 py-1.5">
                                                            <p className="text-[11px] text-slate-500">{key}</p>
                                                            <p className="text-sm font-semibold text-slate-800">{String(value)}</p>
                                                        </div>
                                                    ))}
                                                </div>
                                            ) : (
                                                <p className="text-sm text-slate-500">No measurements recorded at order creation.</p>
                                            )}
                                        </section>

                                        {showPaymentSection && (
                                            <section className="rounded-2xl border border-[#ead8c4] bg-white p-4 md:p-5">
                                                <h4 className="text-sm font-bold uppercase tracking-[0.16em] text-[#8a684a] mb-3">Payment Detail</h4>
                                                <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
                                                    <div>
                                                        <p className="text-slate-500">Total</p>
                                                        <p className="font-semibold text-slate-900">{formatCurrency(payment.total)}</p>
                                                    </div>
                                                    <div>
                                                        <p className="text-slate-500">Paid</p>
                                                        <p className="font-semibold text-emerald-700">{formatCurrency(payment.paid)}</p>
                                                    </div>
                                                    <div>
                                                        <p className="text-slate-500">Discount</p>
                                                        <p className="font-semibold text-blue-700">{formatCurrency(payment.discount)}</p>
                                                    </div>
                                                    <div>
                                                        <p className="text-slate-500">Balance</p>
                                                        <p className="font-semibold text-red-700">{formatCurrency(payment.remaining)}</p>
                                                    </div>
                                                </div>
                                                <div className="mt-3 pt-3 border-t border-slate-100 flex flex-wrap gap-x-5 gap-y-2 text-sm">
                                                    <p className="text-slate-600">
                                                        Payment Status: <span className="font-semibold text-slate-800">{orderView.paymentStatus || 'unpaid'}</span>
                                                    </p>
                                                    <p className="text-slate-600">
                                                        Payment Mode: <span className="font-semibold text-slate-800">{orderView.paymentMode || '-'}</span>
                                                    </p>
                                                    {orderView.payLaterDate && (
                                                        <p className="text-slate-600">
                                                            Due: <span className="font-semibold text-slate-800">{formatDate(orderView.payLaterDate)}</span>
                                                        </p>
                                                    )}
                                                </div>
                                            </section>
                                        )}
                                                </>
                                            );
                                        })()}
                                    </div>
                                ) : null}
                            </div>
                        </div>
                    </div>
                )}

                {/* Mobile Bottom Spacer */}
                <div className="h-24 md:hidden"></div>
            </main>
        </div>
    )
}

export default TailorOrders

