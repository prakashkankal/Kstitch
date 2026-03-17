import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import API_URL from '../../config/api';
import Navbar from '../../components/Shared/Navbar';

const OrderTracking = () => {
    const { orderId } = useParams();
    const navigate = useNavigate();
    const [order, setOrder] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    const steps = [
        { status: 'ORDER_CREATED', label: 'Order Created', icon: '📝', legacy: ['Order Created', 'Pending', 'Draft'] },
        { status: 'CUTTING_COMPLETED', label: 'Cutting Completed', icon: '✂️', legacy: ['Cutting Completed'] },
        { status: 'STITCHING_COMPLETED', label: 'Stitching Completed', icon: '🪡', legacy: ['In Progress'] },
        { status: 'READY_FOR_DELIVERY', label: 'Ready for Delivery', icon: '📦', legacy: ['Order Completed', 'Completed', 'Payment Completed'] },
        { status: 'DELIVERED', label: 'Delivered', icon: '🏠', legacy: ['Delivered'] }
    ];

    useEffect(() => {
        const fetchOrderDetails = async () => {
            try {
                setLoading(true);
                const { data } = await axios.get(`${API_URL}/api/orders/details/${orderId}`);
                setOrder(data.order);
                setError(null);
            } catch (err) {
                console.error('Error fetching order details:', err);
                setError(err.response?.data?.message || 'Failed to load order details');
            } finally {
                setLoading(false);
            }
        };

        if (orderId) {
            fetchOrderDetails();
        }
    }, [orderId]);

    const getCurrentStepIndex = () => {
        if (!order) return -1;
        const currentStatus = order.status;
        
        // Find if it matches a direct status or a legacy status
        const index = steps.findIndex(step => 
            step.status === currentStatus || step.legacy.includes(currentStatus)
        );
        
        return index !== -1 ? index : 0; // Default to first step if unknown
    };

    const currentStepIndex = getCurrentStepIndex();

    if (loading) {
        return (
            <div className="min-h-screen bg-gray-50 flex items-center justify-center">
                <div className="animate-pulse flex flex-col items-center">
                    <div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mb-4"></div>
                    <p className="text-gray-600 font-medium">Tracking your order...</p>
                </div>
            </div>
        );
    }

    if (error || !order) {
        return (
            <div className="min-h-screen bg-gray-50">
                <Navbar />
                <div className="max-w-4xl mx-auto px-4 py-12 text-center">
                    <div className="bg-white p-8 rounded-2xl shadow-sm border border-gray-100">
                        <div className="w-20 h-20 bg-red-50 rounded-full flex items-center justify-center mx-auto mb-6">
                            <svg className="w-10 h-10 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                            </svg>
                        </div>
                        <h2 className="text-2xl font-bold text-gray-900 mb-2">Order Not Found</h2>
                        <p className="text-gray-600 mb-8">{error || "We couldn't find the order you're looking for."}</p>
                        <Link to="/my-orders" className="inline-flex items-center justify-center px-6 py-3 bg-blue-600 text-white font-semibold rounded-xl hover:bg-blue-700 transition-colors">
                            Back to My Orders
                        </Link>
                    </div>
                </div>
            </div>
        );
    }

    const { tailorId, garmentType, price, advancePayment, discountAmount, discount, createdAt, dueDate, orderItems } = order;
    const finalAmount = price - (advancePayment || 0) - (discountAmount || discount || 0);
    const displayGarment = orderItems && orderItems.length > 0 
        ? orderItems.map(item => item.garmentType).join(', ') 
        : order.orderType || garmentType || 'Custom Tailoring';

    return (
        <div className="min-h-screen bg-[#f8fafc]">
            <Navbar />
            
            <div className="max-w-5xl mx-auto px-4 pt-8 pb-24">
                {/* Header Section */}
                <div className="mb-8 flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div>
                        <h1 className="text-3xl font-bold text-slate-900 mb-2" style={{ fontFamily: '"Playfair Display", serif' }}>
                            Track Your Order
                        </h1>
                        <p className="text-slate-500 font-medium">
                            Order ID: <span className="text-slate-900 font-bold">#{order._id.slice(-8).toUpperCase()}</span>
                        </p>
                    </div>
                    <Link to="/my-orders" className="text-blue-600 font-semibold hover:underline flex items-center gap-2">
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
                        </svg>
                        Back to Orders
                    </Link>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                    {/* Left Column: Timeline & Progress */}
                    <div className="lg:col-span-2 space-y-6">
                        {/* Timeline Card */}
                        <div className="bg-white rounded-3xl shadow-sm border border-slate-100 p-6 md:p-10">
                            <h3 className="text-xl font-bold text-slate-900 mb-10 flex items-center gap-3">
                                <span className="w-8 h-8 bg-blue-50 text-blue-600 rounded-lg flex items-center justify-center">
                                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                                    </svg>
                                </span>
                                Order Progress
                            </h3>

                            {/* Stepper Logic - Vertical for Mobile, Horizontal for Desktop */}
                            <div className="relative">
                                {/* Desktop Horizontal Stepper */}
                                <div className="hidden md:flex justify-between relative">
                                    {/* Background Line */}
                                    <div className="absolute top-6 left-0 right-0 h-1 bg-slate-100 z-0"></div>
                                    {/* Active Progress Line */}
                                    <div 
                                        className="absolute top-6 left-0 h-1 bg-green-500 transition-all duration-1000 ease-out z-0"
                                        style={{ width: `${(currentStepIndex / (steps.length - 1)) * 100}%` }}
                                    ></div>

                                    {steps.map((step, index) => {
                                        const isCompleted = index < currentStepIndex;
                                        const isCurrent = index === currentStepIndex;
                                        const isFuture = index > currentStepIndex;

                                        return (
                                            <div key={index} className="flex flex-col items-center relative z-10 w-32">
                                                <div className={`w-12 h-12 rounded-full flex items-center justify-center border-4 transition-all duration-500 ${
                                                    isCompleted ? 'bg-green-500 border-green-100 text-white' :
                                                    isCurrent ? 'bg-white border-blue-600 text-blue-600 scale-110 shadow-lg shadow-blue-100' :
                                                    'bg-white border-slate-100 text-slate-300'
                                                }`}>
                                                    {isCompleted ? (
                                                        <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 20 20">
                                                            <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                                                        </svg>
                                                    ) : (
                                                        <span className="text-xl">{step.icon}</span>
                                                    )}
                                                </div>
                                                <p className={`mt-4 text-center text-sm font-bold ${
                                                    isCompleted ? 'text-green-600' :
                                                    isCurrent ? 'text-blue-600' :
                                                    'text-slate-400'
                                                }`}>
                                                    {step.label}
                                                </p>
                                                {isCurrent && (
                                                    <span className="mt-1 px-2 py-0.5 bg-blue-50 text-blue-600 text-[10px] uppercase font-black rounded-full animate-bounce">
                                                        Current
                                                    </span>
                                                )}
                                            </div>
                                        );
                                    })}
                                </div>

                                {/* Mobile Vertical Stepper */}
                                <div className="md:hidden flex flex-col gap-8 relative pl-6">
                                    {/* Vertical Line */}
                                    <div className="absolute top-2 bottom-2 left-2.5 w-1 bg-slate-100 z-0"></div>
                                    <div 
                                        className="absolute top-2 left-2.5 w-1 bg-green-500 transition-all duration-1000 ease-out z-0"
                                        style={{ height: `${(currentStepIndex / (steps.length - 1)) * 100}%` }}
                                    ></div>

                                    {steps.map((step, index) => {
                                        const isCompleted = index < currentStepIndex;
                                        const isCurrent = index === currentStepIndex;
                                        const isFuture = index > currentStepIndex;

                                        return (
                                            <div key={index} className="flex items-start gap-6 relative z-10">
                                                <div className={`w-10 h-10 shrink-0 rounded-full flex items-center justify-center border-4 transition-all duration-500 ${
                                                    isCompleted ? 'bg-green-500 border-green-100 text-white' :
                                                    isCurrent ? 'bg-white border-blue-600 text-blue-600 scale-110 shadow-lg shadow-blue-100' :
                                                    'bg-white border-slate-100 text-slate-300'
                                                }`}>
                                                    {isCompleted ? (
                                                        <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                                                            <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                                                        </svg>
                                                    ) : (
                                                        <span className="text-lg">{step.icon}</span>
                                                    )}
                                                </div>
                                                <div>
                                                    <p className={`text-base font-bold ${
                                                        isCompleted ? 'text-green-600' :
                                                        isCurrent ? 'text-blue-600' :
                                                        'text-slate-400'
                                                    }`}>
                                                        {step.label}
                                                    </p>
                                                    {isCurrent && (
                                                        <p className="text-xs text-blue-500 font-medium mt-1">In progress...</p>
                                                    )}
                                                    {isCompleted && (
                                                        <p className="text-xs text-green-500 font-medium mt-1">Completed</p>
                                                    )}
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>

                            {/* Status Message */}
                            <div className="mt-12 p-5 bg-blue-50/50 rounded-2xl border border-blue-100">
                                <p className="text-slate-700 text-sm md:text-base leading-relaxed">
                                    <span className="font-bold text-blue-700">Latest Update:</span> Your order is currently at the 
                                    <span className="font-black"> {steps[currentStepIndex].label} </span> stage. 
                                    {currentStepIndex < 4 ? " We are working hard to get it ready for you!" : " Your order has been delivered. Enjoy your new outfit!"}
                                </p>
                                <p className="text-slate-400 text-xs mt-2 italic">
                                    Last sync: {new Date().toLocaleTimeString()}
                                </p>
                            </div>
                        </div>

                        {/* Order Items Summary */}
                        <div className="bg-white rounded-3xl shadow-sm border border-slate-100 p-6 md:p-8">
                            <h3 className="text-xl font-bold text-slate-900 mb-6 flex items-center gap-3">
                                <span className="w-8 h-8 bg-purple-50 text-purple-600 rounded-lg flex items-center justify-center text-lg">👕</span>
                                Order Details
                            </h3>
                            
                            <div className="space-y-4">
                                <div className="flex justify-between items-center py-3 border-b border-slate-50">
                                    <span className="text-slate-500">Garment Type</span>
                                    <span className="text-slate-900 font-bold">{displayGarment}</span>
                                </div>
                                <div className="flex justify-between items-center py-3 border-b border-slate-50">
                                    <span className="text-slate-500">Order Date</span>
                                    <span className="text-slate-900 font-medium">
                                        {new Date(createdAt).toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' })}
                                    </span>
                                </div>
                                <div className="flex justify-between items-center py-3 border-b border-slate-50 font-bold">
                                    <span className="text-slate-500">Expected Delivery</span>
                                    <span className="text-blue-600">
                                        {dueDate ? new Date(dueDate).toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' }) : 'To be confirmed'}
                                    </span>
                                </div>
                                {order.notes && (
                                    <div className="py-3">
                                        <span className="text-slate-500 block mb-2">Notes</span>
                                        <div className="p-4 bg-slate-50 rounded-xl text-slate-600 text-sm border border-slate-200 italic">
                                            "{order.notes}"
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* Right Column: Tailor Info & Payment */}
                    <div className="space-y-6">
                        {/* Tailor Info Card */}
                        <div className="bg-white rounded-3xl shadow-sm border border-slate-100 p-8">
                            <h3 className="text-lg font-bold text-slate-900 mb-6 flex items-center gap-3">
                                <span className="w-8 h-8 bg-orange-50 text-orange-600 rounded-lg flex items-center justify-center text-lg">🏠</span>
                                Your Tailor
                            </h3>
                            
                            {tailorId ? (
                                <div className="space-y-4">
                                    <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100 mb-4">
                                        <h4 className="font-black text-slate-900 text-xl mb-1">{tailorId.shopName}</h4>
                                        <p className="text-slate-500 text-sm flex items-start gap-2">
                                            <svg className="w-4 h-4 mt-0.5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                                            </svg>
                                            {tailorId.address?.street}, {tailorId.address?.city}
                                        </p>
                                    </div>
                                    
                                    <a 
                                        href={`tel:${tailorId.phone}`}
                                        className="w-full py-3 bg-white border-2 border-slate-200 text-slate-700 font-bold rounded-xl flex items-center justify-center gap-2 hover:bg-slate-50 transition-all"
                                    >
                                        <svg className="w-5 h-5 text-slate-400" fill="currentColor" viewBox="0 0 20 20">
                                            <path d="M2 3a1 1 0 011-1h2.153a1 1 0 01.986.836l.74 4.435a1 1 0 01-.54 1.06l-1.548.773a11.037 11.037 0 005.405 5.405l.773-1.548a1 1 0 011.059-.54l4.435.74a1 1 0 01.836.986V17a1 1 0 01-1 1h-2C7.82 18 2 12.18 2 5V3z" />
                                        </svg>
                                        Call Tailor
                                    </a>
                                </div>
                            ) : (
                                <p className="text-slate-500">Tailor information not available</p>
                            )}
                        </div>

                        {/* Payment Summary Card */}
                        <div className="bg-slate-900 rounded-3xl shadow-xl p-8 text-white relative overflow-hidden">
                            {/* Decorative Background Circles */}
                            <div className="absolute -top-10 -right-10 w-32 h-32 bg-blue-500/20 rounded-full blur-3xl"></div>
                            <div className="absolute -bottom-10 -left-10 w-32 h-32 bg-purple-500/20 rounded-full blur-3xl"></div>

                            <h3 className="text-lg font-bold text-white/90 mb-6 flex items-center gap-3 relative z-10">
                                <span className="w-8 h-8 bg-white/10 text-white rounded-lg flex items-center justify-center text-lg">💰</span>
                                Payment Status
                            </h3>
                            
                            <div className="space-y-4 relative z-10">
                                <div className="flex justify-between items-center text-slate-400 text-sm">
                                    <span>Total Amount</span>
                                    <span className="text-white font-medium">₹{price.toFixed(2)}</span>
                                </div>
                                <div className="flex justify-between items-center text-slate-400 text-sm">
                                    <span>Advance Paid</span>
                                    <span className="text-emerald-400 font-medium">- ₹{(advancePayment || 0).toFixed(2)}</span>
                                </div>
                                {(discountAmount > 0 || discount > 0) && (
                                    <div className="flex justify-between items-center text-slate-400 text-sm">
                                        <span>Discount</span>
                                        <span className="text-emerald-400 font-medium">- ₹{(discountAmount || discount || 0).toFixed(2)}</span>
                                    </div>
                                )}
                                <div className="pt-4 border-t border-white/10 mt-2">
                                    <div className="flex justify-between items-baseline">
                                        <span className="text-white font-bold text-lg">Remaining</span>
                                        <span className={`text-2xl font-black ${finalAmount === 0 ? 'text-emerald-400' : 'text-orange-400'}`}>
                                            ₹{finalAmount.toFixed(2)}
                                        </span>
                                    </div>
                                </div>
                                
                                {finalAmount > 0 ? (
                                    <div className="mt-6 flex flex-col gap-3">
                                        <div className="p-3 bg-white/5 rounded-xl border border-white/10">
                                            <p className="text-[10px] uppercase font-black text-slate-500 mb-1 tracking-widest">Payment Mode</p>
                                            <p className="text-sm font-bold text-slate-300">{order.paymentMode || 'Cash at Delivery'}</p>
                                        </div>
                                    </div>
                                ) : (
                                    <div className="mt-6 p-4 bg-emerald-500/10 rounded-2xl border border-emerald-500/20 text-center">
                                        <span className="text-emerald-400 font-black text-sm uppercase tracking-widest">✓ Fully Paid</span>
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* Invoice Link */}
                        <div className="p-4 bg-blue-50 rounded-2xl border border-blue-100 flex items-center justify-between group cursor-pointer" onClick={() => window.open(`${API_URL}/api/orders/${order._id}/invoice`, '_blank')}>
                            <div className="flex items-center gap-3">
                                <div className="w-10 h-10 bg-white rounded-xl shadow-sm flex items-center justify-center text-blue-600">
                                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                                    </svg>
                                </div>
                                <div>
                                    <p className="text-slate-900 font-bold text-sm">Download Invoice</p>
                                    <p className="text-blue-600 text-xs font-medium">PDF Document</p>
                                </div>
                            </div>
                            <svg className="w-5 h-5 text-blue-400 transform group-hover:translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" />
                            </svg>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default OrderTracking;
