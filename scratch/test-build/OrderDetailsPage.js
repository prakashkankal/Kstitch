import React, { useState, useEffect, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import axios from "axios";
import DashboardSidebar from "../../components/Tailor/DashboardSidebar";
import API_URL from "../../config/api";
const OrderDetailsPage = () => {
  const { orderId } = useParams();
  const navigate = useNavigate();
  const dateInputRef = useRef(null);
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [editingNotes, setEditingNotes] = useState(false);
  const [notes, setNotes] = useState("");
  const [editingCustomer, setEditingCustomer] = useState(false);
  const [tempCustomerData, setTempCustomerData] = useState({ customerName: "", customerPhone: "", customerEmail: "" });
  const [tailorData, setTailorData] = useState(null);
  const [activeSection, setActiveSection] = useState(null);
  const [paymentMode, setPaymentMode] = useState("Cash");
  const [discount, setDiscount] = useState(0);
  const [finalPaymentAmount, setFinalPaymentAmount] = useState(0);
  const [showDeliveryModal, setShowDeliveryModal] = useState(false);
  const [deliveryData, setDeliveryData] = useState(null);
  const [editingMeasurements, setEditingMeasurements] = useState(false);
  const [tempOrderItems, setTempOrderItems] = useState([]);
  const [tempLegacyMeasurements, setTempLegacyMeasurements] = useState({});
  const [expandedItemIndex, setExpandedItemIndex] = useState(null);
  const [editingItemIndex, setEditingItemIndex] = useState(null);
  const [showPaymentSection, setShowPaymentSection] = useState(false);
  const [paymentData, setPaymentData] = useState({
    discountAmount: 0,
    payNowAmount: 0,
    paymentMode: "",
    // 'Pay Now' | 'Pay Later' | 'Partial' | '' (Select Mode)
    payLaterAmount: 0,
    payLaterDate: "",
    cashPaymentMode: "Cash"
    // Actual payment method (Cash, UPI, Card, Online)
  });
  const [paymentSummary, setPaymentSummary] = useState({
    grossAmount: 0,
    advancePayment: 0,
    discount: 0,
    finalPayable: 0,
    currentPayment: 0,
    remaining: 0
  });
  const [paymentErrors, setPaymentErrors] = useState({});
  const [showAllSectionsInPayment, setShowAllSectionsInPayment] = useState(false);
  const [postDeliveryPayment, setPostDeliveryPayment] = useState({
    amount: "",
    method: "Cash",
    notes: ""
  });
  const [postDeliveryError, setPostDeliveryError] = useState("");
  const [showCompletionModal, setShowCompletionModal] = useState(false);
  const [selectedInvoicePresetIndex, setSelectedInvoicePresetIndex] = useState(0);
  const [customInvoiceMessage, setCustomInvoiceMessage] = useState("");
  const [isCustomInvoiceEditing, setIsCustomInvoiceEditing] = useState(false);
  const generateInvoicePresets = (orderData, tailorInfo) => {
    if (!orderData) return [];
    const shopName = tailorInfo?.shopName || tailorInfo?.name || "KStitch Tailors";
    const customerName = orderData.customerName || "Valued Customer";
    const orderCode = orderData._id?.toString().slice(-6).toUpperCase() || "";
    const totalAmount = Number(orderData.price || 0).toFixed(2);
    const advance = Number(orderData.advancePayment || 0).toFixed(2);
    const discountValue = Number(orderData.discountAmount ?? orderData.discount ?? 0).toFixed(2);
    const finalPayable = Math.max(0, Number(orderData.price || 0) - discountValue);
    const balance = Number(orderData.remainingAmount ?? Math.max(0, finalPayable - advance)).toFixed(2);
    const paidSoFar = Math.max(0, finalPayable - balance).toFixed(2);
    const status = orderData.status || "Order Created";
    const invoiceImgUrl = `${API_URL}/api/orders/${orderData._id}/invoice-jpg`;
    const itemsListStr = orderData.orderItems && orderData.orderItems.length > 0 ? orderData.orderItems.map((item) => `\u2022 ${item.garmentType || "Item"} (Qty: ${item.quantity || 1}) - \u20B9${Number(item.totalPrice || 0).toFixed(2)}`).join("\n") : `\u2022 ${orderData.orderType || "Custom Order"} - \u20B9${totalAmount}`;
    return [
      {
        id: "tax_invoice",
        title: "Official Tax Invoice",
        icon: "\u{1F4C4}",
        message: `*TAX INVOICE & ORDER SUMMARY*

Dear ${customerName},

Thank you for choosing ${shopName}. Here are your order invoice details:

\u{1F4CC} Order Code: #${orderCode}
\u{1F4CC} Order Status: ${status}

\u{1F4B0} *Payment Breakdown:*
\u2022 Total Amount: \u20B9${totalAmount}
\u2022 Advance Paid: \u20B9${advance}
\u2022 Discount Applied: \u20B9${discountValue}
\u2022 Remaining Balance: \u20B9${balance}

\u{1F5BC}\uFE0F View Image Invoice:
${invoiceImgUrl}

Thank you for your business!
Regards,
${shopName}`
      },
      {
        id: "ready_pickup",
        title: "Ready for Pickup",
        icon: "\u{1F6D2}",
        message: `*ORDER READY FOR PICKUP* \u{1F6D2}

Dear ${customerName},

Great news! Your order (#${orderCode}) is stitched and completely ready for pickup at ${shopName}.

\u{1F4CC} Order Summary:
\u2022 Total Amount: \u20B9${totalAmount}
\u2022 Remaining Due: \u20B9${balance}

Please collect it at your earliest convenience. We look forward to seeing you!

Regards,
${shopName}`
      },
      {
        id: "payment_reminder",
        title: "Payment & Status",
        icon: "\u{1F4B3}",
        message: `*INVOICE & PAYMENT REMINDER*

Hello ${customerName},

This is a quick invoice update regarding your order #${orderCode} at ${shopName}.

\u2022 Current Status: ${status}
\u2022 Total Price: \u20B9${totalAmount}
\u2022 Total Paid So Far: \u20B9${paidSoFar}
\u2022 Remaining Balance: \u20B9${balance}

Kindly complete the balance payment upon delivery. If you have any questions, feel free to reach out.

Thank you!
${shopName}`
      },
      {
        id: "quick_summary",
        title: "Quick Summary",
        icon: "\u26A1",
        message: `Hi ${customerName}, here is your invoice for Order #${orderCode} at ${shopName}.
Total: \u20B9${totalAmount} | Paid: \u20B9${paidSoFar} | Balance Due: \u20B9${balance}.
View Invoice Image: ${invoiceImgUrl}
Thank you!`
      },
      {
        id: "itemized_breakdown",
        title: "Detailed Breakdown",
        icon: "\u{1F4CB}",
        message: `*DETAILED INVOICE & ITEMS BREAKDOWN*

Shop: ${shopName}
Customer: ${customerName}
Order ID: #${orderCode}

\u{1F4E6} *Items Stitched:*
${itemsListStr}

\u{1F4B5} *Payment Breakdown:*
\u2022 Subtotal: \u20B9${totalAmount}
\u2022 Discount: -\u20B9${discountValue}
\u2022 Advance Paid: \u20B9${advance}
\u2022 Remaining Balance: \u20B9${balance}

View Full Invoice: ${invoiceImgUrl}

Thank you for choosing ${shopName}!`
      }
    ];
  };
  useEffect(() => {
    if (order && !isCustomInvoiceEditing) {
      const presets = generateInvoicePresets(order, tailorData);
      if (presets.length > 0) {
        const idx = selectedInvoicePresetIndex >= 0 ? selectedInvoicePresetIndex : 0;
        setCustomInvoiceMessage(presets[idx].message);
      }
    }
  }, [order, tailorData, selectedInvoicePresetIndex, isCustomInvoiceEditing]);
  const handleSendCustomWhatsAppInvoice = () => {
    if (!order?.customerPhone) {
      alert("Customer phone number is missing");
      return;
    }
    const phone = formatPhoneNumber(order.customerPhone);
    window.open(`https://wa.me/${phone}?text=${encodeURIComponent(customInvoiceMessage)}`, "_blank");
  };
  const handleShareInvoice = async () => {
    if (!deliveryData || !order) return;
    try {
      const invoiceUrl = deliveryData.invoiceImageLink || `${API_URL}/api/orders/${order._id}/invoice-jpg`;
      const response = await fetch(invoiceUrl);
      const blob = await response.blob();
      const fileName = `Invoice_${order._id.slice(-6).toUpperCase()}_${order.customerName.replace(/\s+/g, "_")}.jpg`;
      const file = new File([blob], fileName, { type: "image/jpeg" });
      let phoneNumber = order.customerPhone;
      phoneNumber = phoneNumber.replace(/[\s\-\(\)]/g, "");
      if (!phoneNumber.startsWith("+")) {
        if (phoneNumber.startsWith("91")) {
          phoneNumber = "+" + phoneNumber;
        } else {
          phoneNumber = "+91" + phoneNumber;
        }
      }
      try {
        await navigator.clipboard.writeText(phoneNumber);
        const toast = document.createElement("div");
        toast.textContent = `\u{1F4CB} Phone copied: ${phoneNumber}`;
        toast.className = "fixed bottom-20 left-1/2 -translate-x-1/2 bg-slate-800 text-white px-4 py-2 rounded-lg shadow-lg text-sm font-medium z-[9999] animate-fade-in";
        document.body.appendChild(toast);
        setTimeout(() => {
          toast.classList.add("opacity-0", "transition-opacity");
          setTimeout(() => document.body.removeChild(toast), 300);
        }, 2e3);
      } catch (err) {
        console.log("Clipboard copy failed:", err);
      }
      if (navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) {
        try {
          await navigator.share({
            files: [file]
          });
          setShowDeliveryModal(false);
          return;
        } catch (shareError) {
          if (shareError.name === "AbortError") {
            console.log("User cancelled share, opening WhatsApp directly...");
          } else {
            throw shareError;
          }
        }
      }
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      await new Promise((resolve) => setTimeout(resolve, 500));
      const whatsappUrl = `https://wa.me/${phoneNumber}`;
      window.open(whatsappUrl, "_blank");
    } catch (error2) {
      console.error("Error sharing invoice:", error2);
      alert("Failed to share invoice. Please try again.");
    }
  };
  const formatPhoneNumber = (phone) => {
    if (!phone) return "";
    let cleaned = String(phone).replace(/[\s\-\(\)]/g, "");
    if (!cleaned.startsWith("+")) {
      cleaned = cleaned.startsWith("91") ? `+${cleaned}` : `+91${cleaned}`;
    }
    return cleaned;
  };
  const sendOrderCompletedInvoiceText = (orderData) => {
    if (!orderData?.customerPhone) return;
    const phone = formatPhoneNumber(orderData.customerPhone);
    const orderCode = orderData._id?.toString().slice(-6).toUpperCase() || "";
    const totalAmount = Number(orderData.price || 0).toFixed(2);
    const advance = Number(orderData.advancePayment || 0).toFixed(2);
    const discountValue = Number(orderData.discountAmount ?? orderData.discount ?? 0).toFixed(2);
    const balance = Math.max(0, Number(orderData.price || 0) - Number(orderData.advancePayment || 0) - Number(orderData.discountAmount ?? orderData.discount ?? 0)).toFixed(2);
    const tailorName = tailorData?.name || "KStitch";
    const message = `*ORDER IS READY FOR DELIVERY*

Dear ${orderData.customerName || "Customer"},

We are pleased to inform you that your order has been successfully completed and is now ready for pickup or delivery.

Order Details:
Order ID: ${orderCode}
Status: Completed

Payment Summary:
Total Amount: \u20B9${totalAmount}
Advance Paid: \u20B9${advance}
Discount: \u20B9${discountValue}
Balance Amount: \u20B9${balance}

Kindly contact us at your earliest convenience to schedule the pickup or arrange delivery. We recommend collecting the order on or before the due date to avoid any inconvenience.

Thank you for choosing our tailoring services. We appreciate your trust and look forward to serving you again.

Regards,
${tailorName}

Powered by KStitch`;
    const whatsappUrl = `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
    window.open(whatsappUrl, "_blank");
  };
  useEffect(() => {
    const userInfo = localStorage.getItem("userInfo");
    if (!userInfo) {
      navigate("/login");
      return;
    }
    try {
      const user = JSON.parse(userInfo);
      if (user.role !== "tailor" && user.userType !== "tailor") {
        navigate("/");
        return;
      }
      setTailorData(user);
    } catch (error2) {
      console.error("Error parsing user data:", error2);
      navigate("/login");
    }
  }, [navigate]);
  useEffect(() => {
    const fetchOrderDetails = async () => {
      try {
        setLoading(true);
        const { data } = await axios.get(`${API_URL}/api/orders/details/${orderId}`);
        setOrder(data.order);
        setNotes(data.order.notes || "");
        setError(null);
      } catch (err) {
        console.error("Error fetching order details:", err);
        setError(err.response?.data?.message || "Failed to load order details");
      } finally {
        setLoading(false);
      }
    };
    if (orderId) {
      fetchOrderDetails();
    }
  }, [orderId]);
  useEffect(() => {
    if (order) {
      const initialDiscount = order.discount || 0;
      setDiscount(initialDiscount);
      setFinalPaymentAmount(Math.max(0, order.price - (order.advancePayment || 0) - initialDiscount));
    }
  }, [order]);
  useEffect(() => {
    if (!order) return;
    const shouldAutoShowPayment = order.status === "Order Completed" && !order.deliveredAt && order.paymentStatus !== "paid";
    setShowPaymentSection(shouldAutoShowPayment);
  }, [order?.status, order?.deliveredAt, order?.paymentStatus]);
  useEffect(() => {
    if (order) {
      const due = Math.max(0, order.price - (order.advancePayment || 0) - (parseFloat(discount) || 0));
      setFinalPaymentAmount(due);
    }
  }, [discount, order]);
  useEffect(() => {
    if (order && showPaymentSection) {
      calculatePaymentSummary();
    }
  }, [paymentData.discountAmount, paymentData.payNowAmount, paymentData.paymentMode, order, showPaymentSection]);
  const calculatePaymentSummary = () => {
    if (!order) return;
    const gross = order.price;
    const advance = order.advancePayment || 0;
    const discount2 = parseFloat(paymentData.discountAmount) || 0;
    const finalPayable = Math.max(0, gross - discount2 - advance);
    const payNow = parseFloat(paymentData.payNowAmount) || 0;
    const remaining = Math.max(0, finalPayable - payNow);
    setPaymentSummary({
      grossAmount: gross,
      advancePayment: advance,
      discount: discount2,
      finalPayable,
      currentPayment: payNow,
      remaining
    });
    if (paymentData.paymentMode === "Pay Later") {
      if (paymentData.payLaterAmount !== finalPayable) {
        setPaymentData((prev) => ({
          ...prev,
          payLaterAmount: finalPayable,
          payNowAmount: 0
        }));
      }
    } else if (paymentData.paymentMode === "Partial") {
      if (paymentData.payLaterAmount !== remaining) {
        setPaymentData((prev) => ({
          ...prev,
          payLaterAmount: remaining
        }));
      }
    }
  };
  const validatePayment = () => {
    const errors = {};
    if (!paymentData.paymentMode || paymentData.paymentMode === "") {
      errors.paymentMode = "Please select a payment mode";
    }
    if (paymentData.discountAmount < 0) {
      errors.discount = "Discount cannot be negative";
    }
    if (paymentData.discountAmount > order.price) {
      errors.discount = "Discount cannot exceed order amount";
    }
    if (paymentData.paymentMode === "Pay Now") {
      if (!paymentData.payNowAmount || paymentData.payNowAmount <= 0) {
        errors.payNowAmount = "Pay Now amount is required and must be greater than 0";
      }
      if (paymentData.payNowAmount > paymentSummary.finalPayable) {
        errors.payNowAmount = "Pay Now amount cannot exceed final payable amount";
      }
    } else if (paymentData.paymentMode === "Pay Later") {
      if (!paymentData.payLaterDate) {
        errors.payLaterDate = "Due date is required for Pay Later";
      } else {
        let dueDate;
        if (paymentData.payLaterDate.includes("/")) {
          const [d, m, y] = paymentData.payLaterDate.split("/");
          dueDate = /* @__PURE__ */ new Date(`${y}-${m}-${d}`);
        } else {
          dueDate = new Date(paymentData.payLaterDate);
        }
        const today = /* @__PURE__ */ new Date();
        today.setHours(0, 0, 0, 0);
        if (dueDate < today) {
          errors.payLaterDate = "Due date cannot be in the past";
        }
        if (isNaN(dueDate.getTime())) {
          errors.payLaterDate = "Invalid date format";
        }
      }
      if (!paymentData.payLaterAmount || paymentData.payLaterAmount <= 0) {
        errors.payLaterAmount = "Pay Later amount must be greater than 0";
      }
    } else if (paymentData.paymentMode === "Partial") {
      if (!paymentData.payNowAmount || paymentData.payNowAmount <= 0) {
        errors.payNowAmount = "Pay Now amount is required for partial payment";
      }
      if (paymentData.payNowAmount >= paymentSummary.finalPayable) {
        errors.payNowAmount = "For partial payment, Pay Now amount must be less than final payable";
      }
      if (paymentSummary.remaining > 0) {
        if (!paymentData.payLaterDate) {
          errors.payLaterDate = "Due date is required for remaining amount";
        } else {
          let dueDate;
          if (paymentData.payLaterDate.includes("/")) {
            const [d, m, y] = paymentData.payLaterDate.split("/");
            dueDate = /* @__PURE__ */ new Date(`${y}-${m}-${d}`);
          } else {
            dueDate = new Date(paymentData.payLaterDate);
          }
          const today = /* @__PURE__ */ new Date();
          today.setHours(0, 0, 0, 0);
          if (dueDate < today) {
            errors.payLaterDate = "Due date cannot be in the past";
          }
          if (isNaN(dueDate.getTime())) {
            errors.payLaterDate = "Invalid date format";
          }
        }
      }
    }
    setPaymentErrors(errors);
    return Object.keys(errors).length === 0;
  };
  const shouldShowSection = () => {
    if (order?.status === "Order Completed" && showPaymentSection || shouldShowPayLaterCollectionSection) {
      return showAllSectionsInPayment;
    }
    return true;
  };
  const getPreviousStatus = (currentStatus) => {
    switch (currentStatus) {
      case "Cutting Completed":
        return "Order Created";
      case "Order Completed":
        return "Cutting Completed";
      case "Payment Completed":
        return "Order Completed";
      case "Delivered":
        return "Payment Completed";
      default:
        return null;
    }
  };
  const hasPostDeliveryPendingAmount = Number(order?.remainingAmount || 0) > 0;
  const isPostDeliveryPaymentMode = Boolean(order?.payLaterEnabled) || ["partial", "scheduled", "unpaid"].includes(order?.paymentStatus);
  const shouldShowPayLaterCollectionSection = ["Payment Completed", "Delivered"].includes(order?.status) && hasPostDeliveryPendingAmount && isPostDeliveryPaymentMode && !(order?.status === "Delivered" && Number(order?.remainingAmount || 0) === 0 && order?.paymentStatus === "paid");
  useEffect(() => {
    if (!shouldShowPayLaterCollectionSection) return;
    const remaining = Number(order?.remainingAmount || 0);
    setPostDeliveryPayment((prev) => ({
      ...prev,
      amount: remaining > 0 ? String(remaining) : ""
    }));
  }, [shouldShowPayLaterCollectionSection, order?.remainingAmount]);
  const handleStatusUpdate = async (newStatus, shouldSendInvoice = false) => {
    if (!order) return;
    try {
      setUpdatingStatus(true);
      const payload = { status: newStatus };
      if (newStatus === "Order Completed") {
        const { data: data2 } = await axios.put(`${API_URL}/api/orders/${order._id}/status`, payload);
        const updatedOrder = data2.order || order;
        if (data2.order) {
          setOrder(data2.order);
        } else {
          const refreshRes = await axios.get(`${API_URL}/api/orders/details/${orderId}`);
          setOrder(refreshRes.data.order);
        }
        if (shouldSendInvoice) {
          sendOrderCompletedInvoiceText(updatedOrder);
        }
        setShowPaymentSection(true);
        setUpdatingStatus(false);
        return;
      }
      if (newStatus === "Delivered") {
        payload.paymentMode = paymentMode;
        payload.finalPaymentAmount = parseFloat(finalPaymentAmount);
        payload.discount = parseFloat(discount) || 0;
      }
      const { data } = await axios.put(`${API_URL}/api/orders/${order._id}/status`, payload);
      if (newStatus === "Delivered") {
        setDeliveryData({
          invoiceImageLink: data.invoiceImageLink || `${API_URL}/api/orders/${order._id}/invoice-jpg`
        });
        setShowDeliveryModal(true);
      }
      if (data.order) {
        setOrder(data.order);
      } else {
        const refreshRes = await axios.get(`${API_URL}/api/orders/details/${orderId}`);
        setOrder(refreshRes.data.order);
      }
    } catch (err) {
      console.error("Error updating status:", err);
      alert(err.response?.data?.message || "Failed to update order status");
    } finally {
      setUpdatingStatus(false);
    }
  };
  const handlePaymentComplete = async () => {
    if (!order) return;
    if (!validatePayment()) {
      console.log("Validation errors:", paymentErrors);
      return;
    }
    try {
      setUpdatingStatus(true);
      let paymentStatus = "unpaid";
      if (paymentData.paymentMode === "Pay Now") {
        paymentStatus = paymentSummary.remaining === 0 ? "paid" : "partial";
      } else if (paymentData.paymentMode === "Pay Later") {
        paymentStatus = "scheduled";
      } else if (paymentData.paymentMode === "Partial") {
        paymentStatus = "partial";
      }
      const payload = {
        status: "Payment Completed",
        paymentStatus,
        discountAmount: paymentData.discountAmount,
        currentPaymentAmount: parseFloat(paymentData.payNowAmount) || 0,
        remainingAmount: paymentSummary.remaining,
        paymentMode: paymentData.cashPaymentMode
        // Actual payment method (Cash, UPI, etc.)
      };
      if (paymentData.paymentMode === "Pay Later" || paymentData.paymentMode === "Partial") {
        payload.payLaterEnabled = true;
        payload.payLaterAmount = parseFloat(paymentData.payLaterAmount) || 0;
        let dateToSend = paymentData.payLaterDate;
        if (dateToSend && dateToSend.includes("/")) {
          const [d, m, y] = dateToSend.split("/");
          dateToSend = `${y}-${m}-${d}`;
        }
        payload.payLaterDate = dateToSend;
      } else {
        payload.payLaterEnabled = false;
        payload.payLaterAmount = 0;
        payload.payLaterDate = null;
      }
      const { data } = await axios.put(`${API_URL}/api/orders/${order._id}/status`, payload);
      if (data.order) {
        setOrder(data.order);
      } else {
        const refreshRes = await axios.get(`${API_URL}/api/orders/details/${orderId}`);
        setOrder(refreshRes.data.order);
      }
      setShowPaymentSection(false);
      setDeliveryData({
        invoiceImageLink: data.invoiceImageLink || `${API_URL}/api/orders/${order._id}/invoice-jpg`
      });
      setShowDeliveryModal(true);
    } catch (err) {
      console.error("Error completing payment:", err);
      alert(err.response?.data?.message || "Failed to complete payment");
    } finally {
      setUpdatingStatus(false);
    }
  };
  const handleRecordPostDeliveryPayment = async () => {
    if (!order) return;
    const amount = parseFloat(postDeliveryPayment.amount);
    const remaining = order.remainingAmount || 0;
    if (!amount || amount <= 0) {
      setPostDeliveryError("Please enter a valid amount greater than 0");
      return;
    }
    if (amount > remaining) {
      setPostDeliveryError(`Amount cannot exceed remaining balance of \u20B9${remaining}`);
      return;
    }
    try {
      setUpdatingStatus(true);
      setPostDeliveryError("");
      const newRemaining = Math.max(0, remaining - amount);
      const newPaymentStatus = newRemaining === 0 ? "paid" : "partial";
      const payload = {
        status: order.status === "Payment Completed" ? "Payment Completed" : "Delivered",
        paymentStatus: newPaymentStatus,
        currentPaymentAmount: amount,
        // Amount paying NOW
        remainingAmount: newRemaining,
        paymentMode: postDeliveryPayment.method
      };
      if (postDeliveryPayment.notes && postDeliveryPayment.notes.trim()) {
        const updatedNotes = order.notes ? `${order.notes}
[Payment Note]: ${postDeliveryPayment.notes}` : `[Payment Note]: ${postDeliveryPayment.notes}`;
        await axios.put(`${API_URL}/api/orders/${order._id}/notes`, { notes: updatedNotes });
      }
      const { data } = await axios.put(`${API_URL}/api/orders/${order._id}/status`, payload);
      let updatedOrder = data.order;
      if (updatedOrder) {
        setOrder(updatedOrder);
      } else {
        const refreshRes = await axios.get(`${API_URL}/api/orders/details/${orderId}`);
        setOrder(refreshRes.data.order);
      }
      setPostDeliveryPayment({ amount: "", method: "Cash", notes: "" });
      setActiveSection("measurements");
    } catch (err) {
      console.error("Error recording post-delivery payment:", err);
      setPostDeliveryError(err.response?.data?.message || "Failed to record payment");
    } finally {
      setUpdatingStatus(false);
    }
  };
  const handleSaveMeasurements = async (index = null) => {
    try {
      const payload = {};
      if (order.orderItems && order.orderItems.length > 0) {
        payload.orderItems = tempOrderItems;
      } else {
        payload.measurements = tempLegacyMeasurements;
      }
      const { data } = await axios.put(`${API_URL}/api/orders/${order._id}/measurements`, payload);
      if (data.order) {
        setOrder((prev) => ({
          ...prev,
          orderItems: data.order.orderItems,
          measurements: data.order.measurements
        }));
      }
      if (index !== null) {
        setEditingItemIndex(null);
      } else {
        setEditingMeasurements(false);
      }
    } catch (err) {
      console.error("Error updating measurements:", err);
      alert("Failed to update measurements");
    }
  };
  const handleCancelEditingMeasurements = () => {
    setEditingMeasurements(false);
    setEditingItemIndex(null);
    setTempOrderItems([]);
    setTempLegacyMeasurements({});
  };
  const handleStartEditingMeasurements = (itemIndex = null) => {
    if (order.orderItems && order.orderItems.length > 0) {
      setTempOrderItems(JSON.parse(JSON.stringify(order.orderItems)));
      setEditingItemIndex(itemIndex);
    } else {
      setTempLegacyMeasurements({ ...order.measurements || {} });
      setEditingMeasurements(true);
    }
  };
  const handleNotesUpdate = async () => {
    try {
      setUpdatingStatus(true);
      const { data } = await axios.put(`${API_URL}/api/orders/${order._id}/notes`, { notes });
      setOrder((prev) => ({ ...prev, notes: data.order?.notes ?? notes }));
      setEditingNotes(false);
    } catch (err) {
      console.error("Error updating notes:", err);
      alert(err.response?.data?.message || "Failed to save notes");
    } finally {
      setUpdatingStatus(false);
    }
  };
  const handleEditCustomer = (e) => {
    if (e) e.stopPropagation();
    setTempCustomerData({
      customerName: order.customerName || "",
      customerPhone: order.customerPhone || "",
      customerEmail: order.customerEmail || ""
    });
    setEditingCustomer(true);
    setActiveSection("customer");
  };
  const handleSaveCustomer = async (e) => {
    if (e) e.stopPropagation();
    try {
      setUpdatingStatus(true);
      const { data } = await axios.put(`${API_URL}/api/orders/${order._id}/customer`, {
        customerName: tempCustomerData.customerName,
        customerPhone: tempCustomerData.customerPhone,
        customerEmail: tempCustomerData.customerEmail,
        oldPhone: order.customerPhone
      });
      setOrder(data.order);
      setEditingCustomer(false);
    } catch (err) {
      console.error("Error updating customer:", err);
      alert(err.response?.data?.message || "Failed to update customer details");
    } finally {
      setUpdatingStatus(false);
    }
  };
  const handleLegacyMeasurementChange = (key, value) => {
    setTempLegacyMeasurements((prev) => ({
      ...prev,
      [key]: value
    }));
  };
  const handleOrderItemMeasurementChange = (itemIndex, type, key, value) => {
    setTempOrderItems((prev) => {
      const newItems = [...prev];
      if (!newItems[itemIndex][type]) newItems[itemIndex][type] = {};
      newItems[itemIndex][type] = {
        ...newItems[itemIndex][type],
        [key]: value
      };
      return newItems;
    });
  };
  const handleLogout = () => {
    localStorage.removeItem("userInfo");
    navigate("/login");
  };
  const handleUpdateTailorData = (updatedData) => {
    setTailorData(updatedData);
  };
  const formatDate = (dateString) => {
    if (!dateString) return "N/A";
    const date = new Date(dateString);
    return date.toLocaleDateString("en-US", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit"
    });
  };
  const getStatusBadge = (status) => {
    const badges = {
      "Order Created": "bg-yellow-100 text-yellow-700 border border-yellow-300",
      "Cutting Completed": "bg-blue-100 text-blue-700 border border-blue-300",
      "Order Completed": "bg-green-100 text-green-700 border border-green-300",
      "Payment Completed": "bg-emerald-100 text-emerald-700 border border-emerald-300",
      "Delivered": "bg-slate-100 text-slate-700 border border-slate-300",
      "Pending": "bg-amber-100 text-amber-700 border border-amber-300",
      "In Progress": "bg-blue-100 text-blue-700 border border-blue-300",
      "Completed": "bg-emerald-100 text-emerald-700 border border-emerald-300",
      "Draft": "bg-purple-100 text-purple-700 border border-purple-300"
    };
    return badges[status] || "bg-slate-100 text-slate-700 border border-slate-300";
  };
  const preventAccidentalNumberChange = (e) => {
    if (e.type === "wheel") {
      e.currentTarget.blur();
      return;
    }
    if (e.type === "keydown" && (e.key === "ArrowUp" || e.key === "ArrowDown")) {
      e.preventDefault();
    }
  };
  const measurementsArray = order?.measurements ? Object.entries(order.measurements) : [];
  if (!tailorData) {
    return /* @__PURE__ */ React.createElement("div", { className: "w-full min-h-screen flex items-center justify-center bg-[#f5f5f0]" }, /* @__PURE__ */ React.createElement("div", { className: "text-slate-600 text-lg" }, "Loading..."));
  }
  if (loading) {
    return /* @__PURE__ */ React.createElement("div", { className: "flex min-h-screen bg-[#f5f5f0] text-slate-900 overflow-x-hidden" }, /* @__PURE__ */ React.createElement(
      DashboardSidebar,
      {
        tailorData,
        onLogout: handleLogout,
        onUpdateTailorData: handleUpdateTailorData
      }
    ), /* @__PURE__ */ React.createElement("div", { className: "flex-1 lg:ml-72 p-3 pb-24 md:p-6 lg:p-8" }, /* @__PURE__ */ React.createElement("div", { className: "max-w-6xl mx-auto space-y-6" }, /* @__PURE__ */ React.createElement("div", { className: "bg-white border border-slate-200 rounded-3xl shadow-sm p-5 md:p-7 overflow-hidden" }, /* @__PURE__ */ React.createElement("div", { className: "flex flex-col md:flex-row md:items-start md:justify-between gap-4 mb-6" }, /* @__PURE__ */ React.createElement("div", { className: "space-y-3 flex-1" }, /* @__PURE__ */ React.createElement("div", { className: "h-8 w-48 bg-slate-200 rounded-lg skeleton-shimmer" }), /* @__PURE__ */ React.createElement("div", { className: "h-4 w-32 bg-slate-100 rounded skeleton-shimmer" })), /* @__PURE__ */ React.createElement("div", { className: "h-10 w-32 bg-slate-200 rounded-full skeleton-shimmer" })), /* @__PURE__ */ React.createElement("div", { className: "grid grid-cols-1 xl:grid-cols-[1.4fr_0.9fr] gap-6" }, /* @__PURE__ */ React.createElement("div", { className: "space-y-6" }, /* @__PURE__ */ React.createElement("div", { className: "rounded-2xl border border-slate-200 p-5" }, /* @__PURE__ */ React.createElement("div", { className: "h-5 w-36 bg-slate-200 rounded-md skeleton-shimmer mb-4" }), /* @__PURE__ */ React.createElement("div", { className: "grid grid-cols-2 md:grid-cols-4 gap-3" }, Array.from({ length: 4 }).map((_, i) => /* @__PURE__ */ React.createElement("div", { key: i, className: "space-y-2" }, /* @__PURE__ */ React.createElement("div", { className: "h-3 w-16 bg-slate-100 rounded skeleton-shimmer" }), /* @__PURE__ */ React.createElement("div", { className: "h-5 w-20 bg-slate-200 rounded skeleton-shimmer" }))))), /* @__PURE__ */ React.createElement("div", { className: "rounded-2xl border border-slate-200 p-5" }, /* @__PURE__ */ React.createElement("div", { className: "h-5 w-40 bg-slate-200 rounded-md skeleton-shimmer mb-4" }), /* @__PURE__ */ React.createElement("div", { className: "space-y-3" }, Array.from({ length: 3 }).map((_, i) => /* @__PURE__ */ React.createElement("div", { key: i, className: "grid grid-cols-2 gap-4" }, /* @__PURE__ */ React.createElement("div", { className: "space-y-2" }, /* @__PURE__ */ React.createElement("div", { className: "h-3 w-20 bg-slate-100 rounded skeleton-shimmer" }), /* @__PURE__ */ React.createElement("div", { className: "h-4 w-28 bg-slate-200 rounded skeleton-shimmer" })), /* @__PURE__ */ React.createElement("div", { className: "space-y-2" }, /* @__PURE__ */ React.createElement("div", { className: "h-3 w-16 bg-slate-100 rounded skeleton-shimmer" }), /* @__PURE__ */ React.createElement("div", { className: "h-4 w-24 bg-slate-200 rounded skeleton-shimmer" }))))))), /* @__PURE__ */ React.createElement("div", { className: "space-y-6" }, /* @__PURE__ */ React.createElement("div", { className: "rounded-2xl border border-slate-200 p-5" }, /* @__PURE__ */ React.createElement("div", { className: "h-5 w-32 bg-slate-200 rounded-md skeleton-shimmer mb-4" }), /* @__PURE__ */ React.createElement("div", { className: "space-y-3" }, Array.from({ length: 4 }).map((_, i) => /* @__PURE__ */ React.createElement("div", { key: i, className: "flex items-center justify-between" }, /* @__PURE__ */ React.createElement("div", { className: "h-3 w-20 bg-slate-100 rounded skeleton-shimmer" }), /* @__PURE__ */ React.createElement("div", { className: "h-4 w-16 bg-slate-200 rounded skeleton-shimmer" }))))), /* @__PURE__ */ React.createElement("div", { className: "rounded-2xl border border-slate-200 p-5" }, /* @__PURE__ */ React.createElement("div", { className: "h-10 w-full bg-slate-200 rounded-xl skeleton-shimmer mb-3" }), /* @__PURE__ */ React.createElement("div", { className: "h-10 w-full bg-slate-100 rounded-xl skeleton-shimmer" })))))), /* @__PURE__ */ React.createElement("style", null, `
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
                    `)));
  }
  if (error || !order) {
    return /* @__PURE__ */ React.createElement("div", { className: "flex h-screen" }, /* @__PURE__ */ React.createElement(
      DashboardSidebar,
      {
        tailorData,
        onLogout: handleLogout,
        onUpdateTailorData: handleUpdateTailorData
      }
    ), /* @__PURE__ */ React.createElement("div", { className: "flex-1 lg:ml-72 p-8 bg-linear-to-br from-indigo-50 via-purple-50 to-pink-50" }, /* @__PURE__ */ React.createElement("div", { className: "max-w-6xl mx-auto" }, /* @__PURE__ */ React.createElement("div", { className: "bg-white/60 backdrop-blur-xl border border-white/60 rounded-3xl shadow-lg p-8" }, /* @__PURE__ */ React.createElement("div", { className: "text-center" }, /* @__PURE__ */ React.createElement("svg", { className: "w-16 h-16 mb-4 text-amber-500 mx-auto", fill: "none", viewBox: "0 0 24 24", stroke: "currentColor" }, /* @__PURE__ */ React.createElement("path", { strokeLinecap: "round", strokeLinejoin: "round", strokeWidth: 2, d: "M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" })), /* @__PURE__ */ React.createElement("h2", { className: "text-2xl font-bold text-slate-800 mb-2" }, "Order Not Found"), /* @__PURE__ */ React.createElement("p", { className: "text-slate-600 mb-6" }, error || "The order you are looking for does not exist."), /* @__PURE__ */ React.createElement(
      "button",
      {
        onClick: () => navigate("/dashboard"),
        className: "px-6 py-3 bg-[#6b4423] hover:bg-[#573619] text-white font-semibold rounded-lg transition-colors"
      },
      "\u2190 Back to Dashboard"
    ))))));
  }
  return /* @__PURE__ */ React.createElement("div", { className: "flex h-screen overflow-hidden" }, /* @__PURE__ */ React.createElement(
    DashboardSidebar,
    {
      tailorData,
      onLogout: handleLogout,
      onUpdateTailorData: handleUpdateTailorData
    }
  ), /* @__PURE__ */ React.createElement("div", { className: "flex-1 lg:ml-72 overflow-y-auto bg-linear-to-br from-indigo-50 via-purple-50 to-pink-50" }, /* @__PURE__ */ React.createElement("div", { className: "max-w-6xl mx-auto p-4 pt-16 pb-24 md:p-8" }, /* @__PURE__ */ React.createElement("div", { className: "mb-4 md:mb-6" }, /* @__PURE__ */ React.createElement("div", { className: "flex items-center justify-between" }, /* @__PURE__ */ React.createElement(
    "button",
    {
      onClick: () => navigate("/dashboard"),
      className: "flex items-center gap-1 md:gap-2 px-3 py-1.5 md:px-4 md:py-2 bg-white/60 hover:bg-white/80 border border-white/60 rounded-lg transition-all text-slate-700 hover:text-slate-900 font-medium text-xs md:text-base"
    },
    /* @__PURE__ */ React.createElement("span", null, "\u2190"),
    /* @__PURE__ */ React.createElement("span", { className: "md:hidden" }, "Back"),
    /* @__PURE__ */ React.createElement("span", { className: "hidden md:inline" }, "Back to Dashboard")
  ), /* @__PURE__ */ React.createElement("div", { className: "text-right md:hidden" }, /* @__PURE__ */ React.createElement("h1", { className: "text-xl font-bold text-slate-800" }, "Order Details"), /* @__PURE__ */ React.createElement("p", { className: "text-xs text-slate-500 mt-0.5" }, "#", order._id.slice(-8).toUpperCase()))), /* @__PURE__ */ React.createElement("div", { className: "mt-3 flex items-center justify-end gap-3" }, /* @__PURE__ */ React.createElement("div", { className: "text-right hidden md:block mr-auto" }, /* @__PURE__ */ React.createElement("h1", { className: "text-3xl font-bold text-slate-800" }, "Order Details"), /* @__PURE__ */ React.createElement("p", { className: "text-sm text-slate-500 mt-1" }, "#", order._id.slice(-8).toUpperCase())), (order.status === "Order Completed" && showPaymentSection || shouldShowPayLaterCollectionSection) && /* @__PURE__ */ React.createElement(
    "button",
    {
      onClick: () => setShowAllSectionsInPayment(!showAllSectionsInPayment),
      className: `inline-flex items-center justify-center gap-2 min-w-[112px] h-10 px-4 rounded-xl transition-all text-sm font-semibold shadow-sm border ${showAllSectionsInPayment ? "bg-white text-slate-700 border-slate-200 hover:bg-slate-50" : "bg-blue-600 text-white border-blue-600 hover:bg-blue-700"}`,
      "aria-expanded": showAllSectionsInPayment,
      "aria-label": showAllSectionsInPayment ? "Hide order details" : "Show order details"
    },
    /* @__PURE__ */ React.createElement("svg", { className: "w-4 h-4", fill: "none", viewBox: "0 0 24 24", stroke: "currentColor" }, showAllSectionsInPayment ? /* @__PURE__ */ React.createElement("path", { strokeLinecap: "round", strokeLinejoin: "round", strokeWidth: 2, d: "M15 12H9m12 0a9 9 0 11-18 0 9 9 0 0118 0z" }) : /* @__PURE__ */ React.createElement("path", { strokeLinecap: "round", strokeLinejoin: "round", strokeWidth: 2, d: "M12 9v3m0 0v3m0-3h3m-3 0H9m12 0a9 9 0 11-18 0 9 9 0 0118 0z" })),
    /* @__PURE__ */ React.createElement("span", null, showAllSectionsInPayment ? "Hide" : "Show")
  ))), shouldShowSection() && /* @__PURE__ */ React.createElement("div", { className: "hidden md:block bg-white/60 backdrop-blur-xl border border-white/60 rounded-3xl shadow-lg p-6 mb-6" }, /* @__PURE__ */ React.createElement("h2", { className: "text-xl font-bold text-slate-800 mb-4 flex items-center gap-2" }, /* @__PURE__ */ React.createElement("svg", { className: "w-5 h-5 md:w-6 md:h-6 text-slate-500", fill: "none", viewBox: "0 0 24 24", stroke: "currentColor" }, /* @__PURE__ */ React.createElement("path", { strokeLinecap: "round", strokeLinejoin: "round", strokeWidth: 2, d: "M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01" })), "Order Summary"), /* @__PURE__ */ React.createElement("div", { className: "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4" }, /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("p", { className: "text-xs text-slate-500 uppercase tracking-wide mb-1" }, "Order ID"), /* @__PURE__ */ React.createElement("p", { className: "text-base font-semibold text-slate-800" }, "#", order._id.slice(-8).toUpperCase())), /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("p", { className: "text-xs text-slate-500 uppercase tracking-wide mb-1" }, "Status"), /* @__PURE__ */ React.createElement("span", { className: `inline-block px-3 py-1.5 rounded-full text-xs font-bold ${getStatusBadge(order.status)}` }, order.status)), /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("p", { className: "text-xs text-slate-500 uppercase tracking-wide mb-1" }, "Garment Type"), /* @__PURE__ */ React.createElement("p", { className: "text-base font-semibold text-slate-800" }, order.orderItems && order.orderItems.length > 0 ? order.orderItems.map((item) => item.garmentType).join(", ") : order.orderType)), /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("p", { className: "text-xs text-slate-500 uppercase tracking-wide mb-1" }, "Due Date"), /* @__PURE__ */ React.createElement("p", { className: "text-base font-semibold text-slate-800" }, formatDate(order.dueDate))), /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("p", { className: "text-xs text-slate-500 uppercase tracking-wide mb-1" }, "Order Created"), /* @__PURE__ */ React.createElement("p", { className: "text-base font-semibold text-slate-800" }, formatDate(order.createdAt))), /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("p", { className: "text-xs text-slate-500 uppercase tracking-wide mb-1" }, "Amount"), /* @__PURE__ */ React.createElement("p", { className: "text-base font-semibold text-green-600" }, "\u20B9", order.price.toLocaleString("en-IN"))), /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("p", { className: "text-xs text-slate-500 uppercase tracking-wide mb-1" }, "Advance Payment"), /* @__PURE__ */ React.createElement("p", { className: "text-base font-semibold text-slate-800" }, "\u20B9", order.advancePayment.toLocaleString("en-IN"))), order.discount > 0 && /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("p", { className: "text-xs text-slate-500 uppercase tracking-wide mb-1" }, "Discount"), /* @__PURE__ */ React.createElement("p", { className: "text-base font-semibold text-blue-600" }, "-\u20B9", order.discount.toLocaleString("en-IN"))), /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("p", { className: "text-xs text-slate-500 uppercase tracking-wide mb-1" }, "Balance Due"), /* @__PURE__ */ React.createElement("p", { className: "text-base font-semibold text-red-600" }, "\u20B9", Math.max(0, order.price - order.advancePayment - (order.discount || 0)).toLocaleString("en-IN"))))), shouldShowSection() && /* @__PURE__ */ React.createElement("div", { className: "md:hidden bg-white/60 backdrop-blur-xl border border-white/60 rounded-3xl shadow-lg mb-3 overflow-hidden transition-all duration-300" }, /* @__PURE__ */ React.createElement(
    "div",
    {
      onClick: () => setActiveSection(activeSection === "summary" ? null : "summary"),
      className: "p-4 flex items-center justify-between cursor-pointer"
    },
    /* @__PURE__ */ React.createElement("h2", { className: "text-lg font-bold text-slate-800 flex items-center gap-2" }, /* @__PURE__ */ React.createElement("svg", { className: "w-5 h-5 text-slate-500", fill: "none", viewBox: "0 0 24 24", stroke: "currentColor" }, /* @__PURE__ */ React.createElement("path", { strokeLinecap: "round", strokeLinejoin: "round", strokeWidth: 2, d: "M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01" })), "Order Summary"),
    /* @__PURE__ */ React.createElement(
      "svg",
      {
        className: `w-5 h-5 text-slate-500 transition-transform duration-300 ${activeSection === "summary" ? "rotate-180" : ""}`,
        fill: "none",
        stroke: "currentColor",
        viewBox: "0 0 24 24"
      },
      /* @__PURE__ */ React.createElement("path", { strokeLinecap: "round", strokeLinejoin: "round", strokeWidth: 2, d: "M19 9l-7 7-7-7" })
    )
  ), /* @__PURE__ */ React.createElement("div", { className: `px-4 pb-4 ${activeSection === "summary" ? "hidden" : "block"}` }, /* @__PURE__ */ React.createElement("div", { className: "flex items-center justify-between mb-2" }, /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("p", { className: "text-[10px] text-slate-500 uppercase tracking-wide" }, "Order ID"), /* @__PURE__ */ React.createElement("p", { className: "text-sm font-semibold text-slate-800" }, "#", order._id.slice(-8).toUpperCase())), /* @__PURE__ */ React.createElement("span", { className: `px-2 py-0.5 rounded-full text-[10px] font-bold ${getStatusBadge(order.status)}` }, order.status)), /* @__PURE__ */ React.createElement("div", { className: "bg-red-50 rounded-lg p-2 border border-red-100 flex items-center justify-between" }, /* @__PURE__ */ React.createElement("p", { className: "text-[10px] text-red-500 uppercase tracking-wide font-bold" }, "Balance Due"), /* @__PURE__ */ React.createElement("p", { className: "text-sm font-bold text-red-600" }, "\u20B9", Math.max(0, order.price - order.advancePayment - (order.discount || 0)).toLocaleString("en-IN")))), /* @__PURE__ */ React.createElement("div", { className: `px-4 pb-4 transition-all duration-300 ${activeSection === "summary" ? "block opacity-100" : "hidden opacity-0"}` }, /* @__PURE__ */ React.createElement("div", { className: "grid grid-cols-2 gap-3 border-t border-slate-100 pt-3" }, /* @__PURE__ */ React.createElement("div", { className: "col-span-2" }, /* @__PURE__ */ React.createElement("p", { className: "text-[10px] text-slate-500 uppercase tracking-wide mb-0.5" }, "Garment Type"), /* @__PURE__ */ React.createElement("p", { className: "text-sm font-semibold text-slate-800" }, order.orderItems && order.orderItems.length > 0 ? order.orderItems.map((item) => item.garmentType).join(", ") : order.orderType)), /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("p", { className: "text-[10px] text-slate-500 uppercase tracking-wide mb-0.5" }, "Due Date"), /* @__PURE__ */ React.createElement("p", { className: "text-sm font-semibold text-slate-800" }, formatDate(order.dueDate))), /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("p", { className: "text-[10px] text-slate-500 uppercase tracking-wide mb-0.5" }, "Created"), /* @__PURE__ */ React.createElement("p", { className: "text-sm font-semibold text-slate-800" }, formatDate(order.createdAt))), /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("p", { className: "text-[10px] text-slate-500 uppercase tracking-wide mb-0.5" }, "Amount"), /* @__PURE__ */ React.createElement("p", { className: "text-sm font-semibold text-green-600" }, "\u20B9", order.price.toLocaleString("en-IN"))), /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("p", { className: "text-[10px] text-slate-500 uppercase tracking-wide mb-0.5" }, "Advance"), /* @__PURE__ */ React.createElement("p", { className: "text-sm font-semibold text-slate-600" }, "\u20B9", order.advancePayment.toLocaleString("en-IN"))), order.discount > 0 && /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("p", { className: "text-[10px] text-slate-500 uppercase tracking-wide mb-0.5" }, "Discount"), /* @__PURE__ */ React.createElement("p", { className: "text-sm font-semibold text-blue-600" }, "-\u20B9", order.discount.toLocaleString("en-IN"))), /* @__PURE__ */ React.createElement("div", { className: "col-span-2 bg-red-50 rounded-lg p-2 border border-red-100 mt-1" }, /* @__PURE__ */ React.createElement("div", { className: "flex justify-between items-center" }, /* @__PURE__ */ React.createElement("p", { className: "text-[10px] text-red-500 uppercase tracking-wide font-bold" }, "Balance Due"), /* @__PURE__ */ React.createElement("p", { className: "text-base font-bold text-red-600" }, "\u20B9", Math.max(0, order.price - order.advancePayment - (order.discount || 0)).toLocaleString("en-IN"))))))), shouldShowSection() && /* @__PURE__ */ React.createElement("div", { className: "hidden md:block bg-white/60 backdrop-blur-xl border border-white/60 rounded-3xl shadow-lg p-6 mb-6 relative" }, /* @__PURE__ */ React.createElement("div", { className: "flex items-center justify-between mb-4" }, /* @__PURE__ */ React.createElement("h2", { className: "text-xl font-bold text-slate-800 flex items-center gap-2" }, /* @__PURE__ */ React.createElement("svg", { className: "w-5 h-5 md:w-6 md:h-6 text-slate-500", fill: "none", viewBox: "0 0 24 24", stroke: "currentColor" }, /* @__PURE__ */ React.createElement("path", { strokeLinecap: "round", strokeLinejoin: "round", strokeWidth: 2, d: "M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" })), "Customer Details"), !editingCustomer ? /* @__PURE__ */ React.createElement("button", { onClick: handleEditCustomer, className: "px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-medium rounded-lg transition-colors flex items-center gap-2" }, /* @__PURE__ */ React.createElement("svg", { className: "w-4 h-4", fill: "none", viewBox: "0 0 24 24", stroke: "currentColor" }, /* @__PURE__ */ React.createElement("path", { strokeLinecap: "round", strokeLinejoin: "round", strokeWidth: 2, d: "M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" })), "Edit") : /* @__PURE__ */ React.createElement("div", { className: "flex gap-2" }, /* @__PURE__ */ React.createElement("button", { onClick: () => setEditingCustomer(false), className: "px-3 py-1.5 bg-slate-200 hover:bg-slate-300 text-slate-700 text-sm font-medium rounded-lg transition-colors" }, "Cancel"), /* @__PURE__ */ React.createElement("button", { onClick: handleSaveCustomer, disabled: updatingStatus, className: "px-3 py-1.5 bg-green-600 hover:bg-green-700 text-white text-sm font-medium rounded-lg transition-colors disabled:opacity-50" }, "Save"))), editingCustomer ? /* @__PURE__ */ React.createElement("div", { className: "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4" }, /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("p", { className: "text-xs text-slate-500 uppercase tracking-wide mb-1" }, "Customer Name"), /* @__PURE__ */ React.createElement("input", { type: "text", value: tempCustomerData.customerName, onChange: (e) => setTempCustomerData({ ...tempCustomerData, customerName: e.target.value }), className: "w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500" })), /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("p", { className: "text-xs text-slate-500 uppercase tracking-wide mb-1" }, "Mobile Number"), /* @__PURE__ */ React.createElement("input", { type: "tel", value: tempCustomerData.customerPhone, onChange: (e) => setTempCustomerData({ ...tempCustomerData, customerPhone: e.target.value }), className: "w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500" })), /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("p", { className: "text-xs text-slate-500 uppercase tracking-wide mb-1" }, "Email"), /* @__PURE__ */ React.createElement("input", { type: "email", value: tempCustomerData.customerEmail, onChange: (e) => setTempCustomerData({ ...tempCustomerData, customerEmail: e.target.value }), className: "w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500" }))) : /* @__PURE__ */ React.createElement("div", { className: "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4" }, /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("p", { className: "text-xs text-slate-500 uppercase tracking-wide mb-1" }, "Customer Name"), /* @__PURE__ */ React.createElement("p", { className: "text-base font-semibold text-slate-800" }, order.customerName)), /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("p", { className: "text-xs text-slate-500 uppercase tracking-wide mb-1" }, "Mobile Number"), /* @__PURE__ */ React.createElement("div", { className: "flex items-center gap-2" }, /* @__PURE__ */ React.createElement("p", { className: "text-base font-semibold text-slate-800" }, order.customerPhone), /* @__PURE__ */ React.createElement(
    "a",
    {
      href: `tel:${order.customerPhone}`,
      className: "p-1.5 bg-green-100 text-green-700 rounded-full hover:bg-green-200 transition-colors flex items-center justify-center",
      title: "Call Customer"
    },
    /* @__PURE__ */ React.createElement("svg", { className: "w-4 h-4", fill: "none", viewBox: "0 0 24 24", stroke: "currentColor" }, /* @__PURE__ */ React.createElement("path", { strokeLinecap: "round", strokeLinejoin: "round", strokeWidth: 2, d: "M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" }))
  ))), order.customerEmail && /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("p", { className: "text-xs text-slate-500 uppercase tracking-wide mb-1" }, "Email"), /* @__PURE__ */ React.createElement("p", { className: "text-base font-semibold text-slate-800" }, order.customerEmail)), order.customerId && /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("p", { className: "text-xs text-slate-500 uppercase tracking-wide mb-1" }, "Customer Username"), /* @__PURE__ */ React.createElement("p", { className: "text-base font-semibold text-slate-800" }, "Linked Account")))), shouldShowSection() && /* @__PURE__ */ React.createElement("div", { className: "md:hidden bg-white/60 backdrop-blur-xl border border-white/60 rounded-3xl shadow-lg mb-3 overflow-hidden transition-all duration-300" }, /* @__PURE__ */ React.createElement(
    "div",
    {
      onClick: () => !editingCustomer && setActiveSection(activeSection === "customer" ? null : "customer"),
      className: "p-4 flex items-center justify-between cursor-pointer"
    },
    /* @__PURE__ */ React.createElement("h2", { className: "text-lg font-bold text-slate-800 flex items-center gap-2" }, /* @__PURE__ */ React.createElement("svg", { className: "w-5 h-5 text-slate-500", fill: "none", viewBox: "0 0 24 24", stroke: "currentColor" }, /* @__PURE__ */ React.createElement("path", { strokeLinecap: "round", strokeLinejoin: "round", strokeWidth: 2, d: "M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" })), "Customer Details"),
    !editingCustomer ? /* @__PURE__ */ React.createElement("div", { className: "flex items-center gap-2" }, /* @__PURE__ */ React.createElement("button", { onClick: handleEditCustomer, className: "p-1.5 bg-slate-100 text-slate-600 rounded-lg" }, /* @__PURE__ */ React.createElement("svg", { className: "w-4 h-4", fill: "none", viewBox: "0 0 24 24", stroke: "currentColor" }, /* @__PURE__ */ React.createElement("path", { strokeLinecap: "round", strokeLinejoin: "round", strokeWidth: 2, d: "M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" }))), /* @__PURE__ */ React.createElement(
      "svg",
      {
        className: `w-5 h-5 text-slate-500 transition-transform duration-300 ${activeSection === "customer" ? "rotate-180" : ""}`,
        fill: "none",
        stroke: "currentColor",
        viewBox: "0 0 24 24"
      },
      /* @__PURE__ */ React.createElement("path", { strokeLinecap: "round", strokeLinejoin: "round", strokeWidth: 2, d: "M19 9l-7 7-7-7" })
    )) : /* @__PURE__ */ React.createElement("div", { className: "flex gap-2" }, /* @__PURE__ */ React.createElement("button", { onClick: (e) => {
      e.stopPropagation();
      setEditingCustomer(false);
    }, className: "px-3 py-1 bg-slate-200 text-slate-700 text-xs font-medium rounded-lg" }, "Cancel"), /* @__PURE__ */ React.createElement("button", { onClick: handleSaveCustomer, disabled: updatingStatus, className: "px-3 py-1 bg-green-600 text-white text-xs font-medium rounded-lg disabled:opacity-50" }, "Save"))
  ), !editingCustomer && /* @__PURE__ */ React.createElement("div", { className: `px-4 pb-4 ${activeSection === "customer" ? "hidden" : "block"}` }, /* @__PURE__ */ React.createElement("div", { className: "grid grid-cols-2 gap-2" }, /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("p", { className: "text-[10px] text-slate-500 uppercase tracking-wide mb-0.5" }, "Name"), /* @__PURE__ */ React.createElement("p", { className: "text-sm font-semibold text-slate-800 truncate" }, order.customerName)), /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("p", { className: "text-[10px] text-slate-500 uppercase tracking-wide mb-0.5" }, "Mobile"), /* @__PURE__ */ React.createElement("div", { className: "flex items-center gap-2" }, /* @__PURE__ */ React.createElement("p", { className: "text-sm font-semibold text-slate-800" }, order.customerPhone), /* @__PURE__ */ React.createElement(
    "a",
    {
      href: `tel:${order.customerPhone}`,
      onClick: (e) => e.stopPropagation(),
      className: "p-1 bg-green-100 text-green-700 rounded-full hover:bg-green-200 transition-colors flex items-center justify-center shrink-0"
    },
    /* @__PURE__ */ React.createElement("svg", { className: "w-3 h-3", fill: "none", viewBox: "0 0 24 24", stroke: "currentColor" }, /* @__PURE__ */ React.createElement("path", { strokeLinecap: "round", strokeLinejoin: "round", strokeWidth: 2, d: "M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" }))
  ))))), /* @__PURE__ */ React.createElement("div", { className: `px-4 pb-4 transition-all duration-300 ${activeSection === "customer" || editingCustomer ? "block opacity-100" : "hidden opacity-0"}` }, editingCustomer ? /* @__PURE__ */ React.createElement("div", { className: "space-y-4 border-t border-slate-100 pt-3" }, /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("p", { className: "text-[10px] text-slate-500 uppercase tracking-wide mb-1" }, "Customer Name"), /* @__PURE__ */ React.createElement("input", { type: "text", value: tempCustomerData.customerName, onChange: (e) => setTempCustomerData({ ...tempCustomerData, customerName: e.target.value }), className: "w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500" })), /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("p", { className: "text-[10px] text-slate-500 uppercase tracking-wide mb-1" }, "Mobile Number"), /* @__PURE__ */ React.createElement("input", { type: "tel", value: tempCustomerData.customerPhone, onChange: (e) => setTempCustomerData({ ...tempCustomerData, customerPhone: e.target.value }), className: "w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500" })), /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("p", { className: "text-[10px] text-slate-500 uppercase tracking-wide mb-1" }, "Email"), /* @__PURE__ */ React.createElement("input", { type: "email", value: tempCustomerData.customerEmail, onChange: (e) => setTempCustomerData({ ...tempCustomerData, customerEmail: e.target.value }), className: "w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500" }))) : /* @__PURE__ */ React.createElement("div", { className: "space-y-3 border-t border-slate-100 pt-3" }, /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("p", { className: "text-[10px] text-slate-500 uppercase tracking-wide mb-0.5" }, "Customer Name"), /* @__PURE__ */ React.createElement("p", { className: "text-sm font-semibold text-slate-800" }, order.customerName)), /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("p", { className: "text-[10px] text-slate-500 uppercase tracking-wide mb-0.5" }, "Mobile Number"), /* @__PURE__ */ React.createElement("div", { className: "flex items-center gap-2" }, /* @__PURE__ */ React.createElement("p", { className: "text-sm font-semibold text-slate-800" }, order.customerPhone), /* @__PURE__ */ React.createElement(
    "a",
    {
      href: `tel:${order.customerPhone}`,
      className: "p-1.5 bg-green-100 text-green-700 rounded-full hover:bg-green-200 transition-colors flex items-center justify-center shrink-0"
    },
    /* @__PURE__ */ React.createElement("svg", { className: "w-4 h-4", fill: "none", viewBox: "0 0 24 24", stroke: "currentColor" }, /* @__PURE__ */ React.createElement("path", { strokeLinecap: "round", strokeLinejoin: "round", strokeWidth: 2, d: "M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" }))
  ))), order.customerEmail && /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("p", { className: "text-[10px] text-slate-500 uppercase tracking-wide mb-0.5" }, "Email"), /* @__PURE__ */ React.createElement("p", { className: "text-sm font-semibold text-slate-800 break-all" }, order.customerEmail)), order.customerId && /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("p", { className: "text-[10px] text-slate-500 uppercase tracking-wide mb-0.5" }, "Customer Username"), /* @__PURE__ */ React.createElement("p", { className: "text-sm font-semibold text-slate-800" }, "Linked Account"))))), shouldShowSection() && /* @__PURE__ */ React.createElement("div", { className: `bg-amber-50/80 backdrop-blur-xl border-2 border-dashed ${editingMeasurements ? "border-amber-500 ring-2 ring-amber-200" : "border-amber-300"} rounded-3xl shadow-lg mb-3 md:mb-6 overflow-hidden transition-all duration-300 md:p-6` }, /* @__PURE__ */ React.createElement("div", { className: "p-4 md:p-0 flex items-center justify-between" }, /* @__PURE__ */ React.createElement("h2", { className: "text-lg md:text-xl font-bold text-slate-800 flex items-center gap-2" }, /* @__PURE__ */ React.createElement("svg", { className: "w-5 h-5 md:w-6 md:h-6 text-slate-500", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "2", strokeLinecap: "round", strokeLinejoin: "round" }, /* @__PURE__ */ React.createElement("path", { d: "M2 12h20" }), /* @__PURE__ */ React.createElement("path", { d: "M6 12v-2" }), /* @__PURE__ */ React.createElement("path", { d: "M10 12v-4" }), /* @__PURE__ */ React.createElement("path", { d: "M14 12v-2" }), /* @__PURE__ */ React.createElement("path", { d: "M18 12v-4" })), "Measurements"), /* @__PURE__ */ React.createElement("div", { className: "flex items-center gap-2" }, (!order.orderItems || order.orderItems.length === 0) && (editingMeasurements ? /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement(
    "button",
    {
      onClick: () => handleSaveMeasurements(),
      className: "z-10 px-3 py-1.5 md:px-4 md:py-2 bg-green-600 hover:bg-green-700 text-white text-xs md:text-sm font-medium rounded-lg transition-colors relative"
    },
    "Save"
  ), /* @__PURE__ */ React.createElement(
    "button",
    {
      onClick: handleCancelEditingMeasurements,
      className: "z-10 px-3 py-1.5 md:px-4 md:py-2 bg-slate-400 hover:bg-slate-500 text-white text-xs md:text-sm font-medium rounded-lg transition-colors relative"
    },
    "Cancel"
  )) : /* @__PURE__ */ React.createElement(
    "button",
    {
      className: "z-10 px-3 py-1.5 md:px-4 md:py-2 bg-amber-600 hover:bg-amber-700 text-white text-xs md:text-sm font-medium rounded-lg transition-colors relative",
      onClick: (e) => {
        e.stopPropagation();
        handleStartEditingMeasurements();
      }
    },
    /* @__PURE__ */ React.createElement("svg", { className: "w-4 h-4 md:w-5 md:h-5", fill: "none", viewBox: "0 0 24 24", stroke: "currentColor" }, /* @__PURE__ */ React.createElement("path", { strokeLinecap: "round", strokeLinejoin: "round", strokeWidth: 2, d: "M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" }))
  )))), /* @__PURE__ */ React.createElement("div", { className: "px-4 pb-4 md:p-0 border-t border-amber-200/50 pt-4 md:border-none md:pt-0 block" }, order.orderItems && order.orderItems.length > 0 ? /* @__PURE__ */ React.createElement("div", { className: "space-y-3" }, (editingItemIndex !== null ? tempOrderItems : order.orderItems).map((item, index) => /* @__PURE__ */ React.createElement("div", { key: index, className: "bg-white/50 rounded-xl border border-amber-100 overflow-hidden" }, /* @__PURE__ */ React.createElement(
    "div",
    {
      className: "p-3 md:p-4 flex items-center justify-between cursor-pointer hover:bg-amber-50/50 transition-colors",
      onClick: () => setExpandedItemIndex(expandedItemIndex === index ? null : index)
    },
    /* @__PURE__ */ React.createElement("div", { className: "flex items-center gap-3" }, /* @__PURE__ */ React.createElement("span", { className: "bg-amber-100 text-amber-800 text-xs font-bold px-2 py-0.5 rounded-full" }, "Item ", index + 1), /* @__PURE__ */ React.createElement("h3", { className: "font-bold text-slate-800 text-sm md:text-base" }, item.garmentType)),
    /* @__PURE__ */ React.createElement("div", { className: "flex items-center gap-2" }, expandedItemIndex === index && editingItemIndex !== index && /* @__PURE__ */ React.createElement(
      "button",
      {
        className: "p-1.5 bg-amber-100 text-amber-700 rounded-lg hover:bg-amber-200 transition-colors",
        onClick: (e) => {
          e.stopPropagation();
          handleStartEditingMeasurements(index);
        }
      },
      /* @__PURE__ */ React.createElement("svg", { className: "w-4 h-4", fill: "none", viewBox: "0 0 24 24", stroke: "currentColor" }, /* @__PURE__ */ React.createElement("path", { strokeLinecap: "round", strokeLinejoin: "round", strokeWidth: 2, d: "M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" }))
    ), /* @__PURE__ */ React.createElement(
      "svg",
      {
        className: `w-5 h-5 text-slate-400 transition-transform duration-300 ${expandedItemIndex === index ? "rotate-180" : ""}`,
        fill: "none",
        stroke: "currentColor",
        viewBox: "0 0 24 24"
      },
      /* @__PURE__ */ React.createElement("path", { strokeLinecap: "round", strokeLinejoin: "round", strokeWidth: 2, d: "M19 9l-7 7-7-7" })
    ))
  ), expandedItemIndex === index && /* @__PURE__ */ React.createElement("div", { className: "p-3 md:p-4 border-t border-amber-100 bg-white/30" }, editingItemIndex === index && /* @__PURE__ */ React.createElement("div", { className: "flex justify-end gap-2 mb-3" }, /* @__PURE__ */ React.createElement(
    "button",
    {
      onClick: (e) => {
        e.stopPropagation();
        handleSaveMeasurements(index);
      },
      className: "px-3 py-1 bg-green-600 hover:bg-green-700 text-white text-xs font-medium rounded-lg transition-colors"
    },
    "Save"
  ), /* @__PURE__ */ React.createElement(
    "button",
    {
      onClick: (e) => {
        e.stopPropagation();
        handleCancelEditingMeasurements();
      },
      className: "px-3 py-1 bg-slate-400 hover:bg-slate-500 text-white text-xs font-medium rounded-lg transition-colors"
    },
    "Cancel"
  )), item.measurements && Object.keys(item.measurements).length > 0 && /* @__PURE__ */ React.createElement("div", { className: "grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 md:gap-4 mb-3" }, Object.entries(item.measurements).map(([key, value]) => /* @__PURE__ */ React.createElement("div", { key, className: `bg-white rounded-lg p-2 border ${editingItemIndex === index ? "border-amber-300 ring-2 ring-amber-100" : "border-amber-200"} shadow-sm` }, /* @__PURE__ */ React.createElement("p", { className: "text-[10px] md:text-xs text-amber-700 uppercase tracking-wide mb-1 font-medium truncate" }, key.replace(/([A-Z])/g, " $1").trim()), editingItemIndex === index ? /* @__PURE__ */ React.createElement(
    "input",
    {
      type: "text",
      inputMode: "decimal",
      pattern: "[0-9]*\\.?[0-9]*",
      value,
      onClick: (e) => e.stopPropagation(),
      onChange: (e) => handleOrderItemMeasurementChange(index, "measurements", key, e.target.value),
      className: "w-full text-base font-bold text-slate-800 bg-transparent border-b border-amber-200 focus:border-amber-500 focus:outline-none"
    }
  ) : /* @__PURE__ */ React.createElement("p", { className: "text-lg md:text-xl font-bold text-slate-800" }, value)))), item.extraMeasurements && Object.keys(item.extraMeasurements).length > 0 && /* @__PURE__ */ React.createElement("div", { className: "mt-3" }, /* @__PURE__ */ React.createElement("p", { className: "text-xs font-semibold text-slate-500 mb-2" }, "Extra Measurements"), /* @__PURE__ */ React.createElement("div", { className: "grid grid-cols-2 md:grid-cols-3 gap-3" }, Object.entries(item.extraMeasurements).map(([key, value]) => /* @__PURE__ */ React.createElement("div", { key, className: `bg-slate-50 rounded-lg p-2 border ${editingItemIndex === index ? "border-amber-300" : "border-slate-200"}` }, /* @__PURE__ */ React.createElement("p", { className: "text-[10px] text-slate-500 uppercase font-medium" }, key), editingItemIndex === index ? /* @__PURE__ */ React.createElement(
    "input",
    {
      type: "text",
      inputMode: "decimal",
      pattern: "[0-9]*\\.?[0-9]*",
      value,
      onClick: (e) => e.stopPropagation(),
      onChange: (e) => handleOrderItemMeasurementChange(index, "extraMeasurements", key, e.target.value),
      className: "w-full text-sm font-bold text-slate-800 bg-transparent border-b border-slate-300 focus:border-blue-500 focus:outline-none"
    }
  ) : /* @__PURE__ */ React.createElement("p", { className: "text-sm font-bold text-slate-800" }, value))))), item.notes && /* @__PURE__ */ React.createElement("div", { className: "mt-3 text-xs md:text-sm text-slate-600 bg-amber-50 p-2 rounded border border-amber-100 italic" }, "Note: ", item.notes))))) : order.measurements && Object.keys(order.measurements).length > 0 ? (
    // Legacy Measurements Support (Keep using global editingMeasurements for simplicity for now as fallback)
    /* @__PURE__ */ React.createElement("div", { className: "grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 md:gap-4" }, Object.entries(editingMeasurements ? tempLegacyMeasurements : order.measurements).map(([key, value]) => /* @__PURE__ */ React.createElement("div", { key, className: `bg-white rounded-lg p-2 border ${editingMeasurements ? "border-amber-300 ring-2 ring-amber-100" : "border-amber-200"} shadow-sm` }, /* @__PURE__ */ React.createElement("p", { className: "text-[10px] md:text-xs text-amber-700 uppercase tracking-wide mb-1 font-medium truncate" }, key.replace(/([A-Z])/g, " $1").trim()), editingMeasurements ? /* @__PURE__ */ React.createElement(
      "input",
      {
        type: "text",
        inputMode: "decimal",
        pattern: "[0-9]*\\.?[0-9]*",
        value,
        onChange: (e) => handleLegacyMeasurementChange(key, e.target.value),
        className: "w-full text-base font-bold text-slate-800 bg-transparent border-b border-amber-200 focus:border-amber-500 focus:outline-none"
      }
    ) : /* @__PURE__ */ React.createElement("p", { className: "text-lg md:text-xl font-bold text-slate-800" }, value))))
  ) : /* @__PURE__ */ React.createElement("div", { className: "text-center py-8 md:py-12 text-slate-500" }, /* @__PURE__ */ React.createElement("div", { className: "mb-2 md:mb-3 flex justify-center text-slate-300" }, /* @__PURE__ */ React.createElement("svg", { className: "w-12 h-12 md:w-16 md:h-16", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "1.5", strokeLinecap: "round", strokeLinejoin: "round" }, /* @__PURE__ */ React.createElement("path", { d: "M2 12h20" }), /* @__PURE__ */ React.createElement("path", { d: "M6 12v-2" }), /* @__PURE__ */ React.createElement("path", { d: "M10 12v-4" }), /* @__PURE__ */ React.createElement("path", { d: "M14 12v-2" }), /* @__PURE__ */ React.createElement("path", { d: "M18 12v-4" }))), /* @__PURE__ */ React.createElement("p", { className: "text-base md:text-lg font-medium" }, "No measurements"), /* @__PURE__ */ React.createElement("p", { className: "text-xs md:text-sm mt-1" }, "Measurements were not captured for this order")))), shouldShowSection() && /* @__PURE__ */ React.createElement("div", { className: "bg-white/60 backdrop-blur-xl border border-white/60 rounded-3xl shadow-lg p-4 mb-3 md:p-6 md:mb-6" }, /* @__PURE__ */ React.createElement("div", { className: "flex items-center justify-between mb-3 md:mb-4" }, /* @__PURE__ */ React.createElement("h2", { className: "text-lg md:text-xl font-bold text-slate-800 flex items-center gap-2" }, /* @__PURE__ */ React.createElement("svg", { className: "w-5 h-5 md:w-6 md:h-6 text-slate-500", fill: "none", viewBox: "0 0 24 24", stroke: "currentColor" }, /* @__PURE__ */ React.createElement("path", { strokeLinecap: "round", strokeLinejoin: "round", strokeWidth: 2, d: "M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" })), "Notes"), !editingNotes && /* @__PURE__ */ React.createElement(
    "button",
    {
      onClick: () => setEditingNotes(true),
      className: "px-3 py-1.5 md:px-4 md:py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs md:text-sm font-medium rounded-lg transition-colors"
    },
    /* @__PURE__ */ React.createElement("svg", { className: "w-4 h-4 md:w-5 md:h-5", fill: "none", viewBox: "0 0 24 24", stroke: "currentColor" }, /* @__PURE__ */ React.createElement("path", { strokeLinecap: "round", strokeLinejoin: "round", strokeWidth: 2, d: "M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" }))
  )), editingNotes ? /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement(
    "textarea",
    {
      value: notes,
      onChange: (e) => setNotes(e.target.value),
      className: "w-full p-3 md:p-4 border-2 border-blue-300 rounded-lg focus:outline-none focus:border-blue-500 min-h-[100px] md:min-h-[120px] mb-3 text-sm md:text-base",
      placeholder: "Add notes about this order..."
    }
  ), /* @__PURE__ */ React.createElement("div", { className: "flex gap-2 md:gap-3" }, /* @__PURE__ */ React.createElement(
    "button",
    {
      onClick: handleNotesUpdate,
      className: "flex-1 px-3 py-2 md:px-4 bg-green-600 hover:bg-green-700 text-white text-sm md:text-base font-medium rounded-lg transition-colors"
    },
    "Save"
  ), /* @__PURE__ */ React.createElement(
    "button",
    {
      onClick: () => {
        setEditingNotes(false);
        setNotes(order.notes || "");
      },
      className: "flex-1 px-3 py-2 md:px-4 bg-slate-400 hover:bg-slate-500 text-white text-sm md:text-base font-medium rounded-lg transition-colors"
    },
    "Cancel"
  ))) : /* @__PURE__ */ React.createElement("div", { className: "text-slate-700" }, order.notes ? /* @__PURE__ */ React.createElement("p", { className: "text-sm md:text-base leading-relaxed" }, order.notes) : /* @__PURE__ */ React.createElement("p", { className: "text-xs md:text-base text-slate-400 italic" }, "No notes added yet")), order.description && /* @__PURE__ */ React.createElement("div", { className: "mt-3 md:mt-4 pt-3 md:pt-4 border-t border-slate-200" }, /* @__PURE__ */ React.createElement("p", { className: "text-[10px] md:text-xs text-slate-500 uppercase tracking-wide mb-0.5 md:mb-1" }, "Order Description"), /* @__PURE__ */ React.createElement("p", { className: "text-sm md:text-base text-slate-700" }, order.description))), /* @__PURE__ */ React.createElement("div", { className: "bg-white/60 backdrop-blur-xl border border-white/60 rounded-3xl shadow-lg p-4 md:p-6 mb-24 md:mb-0" }, /* @__PURE__ */ React.createElement("h2", { className: "text-lg md:text-xl font-bold text-slate-800 mb-3 md:mb-4 flex items-center gap-2" }, /* @__PURE__ */ React.createElement("svg", { className: "w-5 h-5 md:w-6 md:h-6 text-slate-500", fill: "none", viewBox: "0 0 24 24", stroke: "currentColor" }, /* @__PURE__ */ React.createElement("path", { strokeLinecap: "round", strokeLinejoin: "round", strokeWidth: 2, d: "M13 10V3L4 14h7v7l9-11h-7z" })), "Actions"), (() => {
    const presets = generateInvoicePresets(order, tailorData);
    return /* @__PURE__ */ React.createElement("div", { className: "mb-5 bg-gradient-to-br from-slate-50 to-green-50/40 border border-slate-200 rounded-2xl p-4 shadow-sm" }, /* @__PURE__ */ React.createElement("div", { className: "flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3" }, /* @__PURE__ */ React.createElement("div", { className: "flex items-center gap-2" }, /* @__PURE__ */ React.createElement("svg", { className: "w-5 h-5 text-[#25D366] flex-shrink-0", fill: "currentColor", viewBox: "0 0 24 24" }, /* @__PURE__ */ React.createElement("path", { d: "M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" })), /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("p", { className: "text-sm font-bold text-slate-800" }, "WhatsApp Invoice & Message Center"), /* @__PURE__ */ React.createElement("p", { className: "text-xs text-slate-500" }, "Pick a template or write a personalized message"))), /* @__PURE__ */ React.createElement(
      "a",
      {
        href: `${API_URL}/api/orders/${order._id}/invoice-jpg`,
        target: "_blank",
        rel: "noopener noreferrer",
        className: "inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-blue-50 text-blue-700 hover:bg-blue-100 rounded-lg border border-blue-200 transition-colors whitespace-nowrap"
      },
      /* @__PURE__ */ React.createElement("svg", { className: "w-3.5 h-3.5", fill: "none", viewBox: "0 0 24 24", stroke: "currentColor" }, /* @__PURE__ */ React.createElement("path", { strokeLinecap: "round", strokeLinejoin: "round", strokeWidth: 2, d: "M15 12a3 3 0 11-6 0 3 3 0 016 0z" }), /* @__PURE__ */ React.createElement("path", { strokeLinecap: "round", strokeLinejoin: "round", strokeWidth: 2, d: "M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" })),
      "View Invoice"
    )), /* @__PURE__ */ React.createElement("div", { className: "flex flex-wrap gap-1.5 mb-3" }, presets.map((preset, idx) => /* @__PURE__ */ React.createElement(
      "button",
      {
        key: preset.id,
        type: "button",
        onClick: () => {
          setSelectedInvoicePresetIndex(idx);
          setCustomInvoiceMessage(preset.message);
          setIsCustomInvoiceEditing(false);
        },
        className: `px-2.5 py-1.5 text-xs font-semibold rounded-lg transition-all border flex items-center gap-1 ${selectedInvoicePresetIndex === idx && !isCustomInvoiceEditing ? "bg-slate-900 text-white border-slate-900 shadow" : "bg-white text-slate-600 border-slate-200 hover:bg-slate-100"}`
      },
      /* @__PURE__ */ React.createElement("span", null, preset.icon),
      /* @__PURE__ */ React.createElement("span", null, preset.title)
    )), /* @__PURE__ */ React.createElement(
      "button",
      {
        type: "button",
        onClick: () => {
          setSelectedInvoicePresetIndex(-1);
          setIsCustomInvoiceEditing(true);
        },
        className: `px-2.5 py-1.5 text-xs font-semibold rounded-lg transition-all border flex items-center gap-1 ${isCustomInvoiceEditing ? "bg-emerald-700 text-white border-emerald-700 shadow" : "bg-white text-emerald-700 border-emerald-200 hover:bg-emerald-50"}`
      },
      /* @__PURE__ */ React.createElement("span", null, "\u270D\uFE0F"),
      /* @__PURE__ */ React.createElement("span", null, "Custom")
    )), /* @__PURE__ */ React.createElement("div", { className: "mb-3" }, /* @__PURE__ */ React.createElement("div", { className: "flex justify-between items-center mb-1" }, /* @__PURE__ */ React.createElement("label", { className: "text-[11px] font-bold text-slate-500 uppercase tracking-wide" }, isCustomInvoiceEditing ? "Custom Message" : "Preset Message"), isCustomInvoiceEditing && /* @__PURE__ */ React.createElement(
      "button",
      {
        type: "button",
        onClick: () => {
          const idx = selectedInvoicePresetIndex >= 0 ? selectedInvoicePresetIndex : 0;
          setSelectedInvoicePresetIndex(idx);
          setCustomInvoiceMessage(presets[idx]?.message || "");
          setIsCustomInvoiceEditing(false);
        },
        className: "text-[11px] text-blue-600 hover:underline font-medium"
      },
      "\u21A9 Reset to Preset"
    )), /* @__PURE__ */ React.createElement(
      "textarea",
      {
        rows: 6,
        value: customInvoiceMessage,
        onChange: (e) => {
          setCustomInvoiceMessage(e.target.value);
          setIsCustomInvoiceEditing(true);
        },
        className: "w-full p-3 border border-slate-200 rounded-xl focus:outline-none focus:border-green-400 text-xs font-mono leading-relaxed text-slate-800 bg-white resize-y",
        placeholder: "Write your WhatsApp message here..."
      }
    ), /* @__PURE__ */ React.createElement("p", { className: "text-[10px] text-slate-400 mt-0.5 text-right" }, customInvoiceMessage.length, " chars \u2022 *bold* _italic_")), /* @__PURE__ */ React.createElement("div", { className: "flex gap-2" }, /* @__PURE__ */ React.createElement(
      "button",
      {
        type: "button",
        onClick: handleSendCustomWhatsAppInvoice,
        className: "flex-1 py-2.5 bg-[#25D366] hover:bg-[#20bd5a] text-white font-bold rounded-xl shadow transition-all flex items-center justify-center gap-2 text-sm"
      },
      /* @__PURE__ */ React.createElement("svg", { className: "w-4 h-4", fill: "currentColor", viewBox: "0 0 24 24" }, /* @__PURE__ */ React.createElement("path", { d: "M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" })),
      "Send on WhatsApp"
    ), /* @__PURE__ */ React.createElement(
      "button",
      {
        type: "button",
        onClick: async () => {
          try {
            await navigator.clipboard.writeText(customInvoiceMessage);
            alert("\u{1F4CB} Message copied!");
          } catch (e) {
            console.error(e);
          }
        },
        className: "px-3 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-xl border border-slate-200 transition-all flex items-center gap-1.5 text-xs"
      },
      /* @__PURE__ */ React.createElement("svg", { className: "w-4 h-4", fill: "none", viewBox: "0 0 24 24", stroke: "currentColor" }, /* @__PURE__ */ React.createElement("path", { strokeLinecap: "round", strokeLinejoin: "round", strokeWidth: 2, d: "M8 5H6a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2v-1M8 5a2 2 0 002 2h2a2 2 0 002-2M8 5a2 2 0 012-2h2a2 2 0 012 2m0 0h2a2 2 0 012 2v3m2 4H10m0 0l3-3m-3 3l3 3" })),
      "Copy"
    )));
  })(), /* @__PURE__ */ React.createElement("div", { className: "flex flex-col md:flex-row flex-wrap gap-3 md:gap-4" }, order.status === "Order Created" && /* @__PURE__ */ React.createElement(
    "button",
    {
      onClick: () => handleStatusUpdate("Cutting Completed"),
      disabled: updatingStatus,
      className: "w-full md:flex-1 md:min-w-[200px] px-4 py-3 md:px-6 md:py-4 bg-blue-600 hover:bg-blue-700 text-white text-sm md:text-base font-semibold rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
    },
    updatingStatus ? /* @__PURE__ */ React.createElement("span", null, "Updating...") : /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("svg", { className: "w-4 h-4 md:w-5 md:h-5", fill: "none", viewBox: "0 0 24 24", stroke: "currentColor" }, /* @__PURE__ */ React.createElement("path", { strokeLinecap: "round", strokeLinejoin: "round", strokeWidth: 2, d: "M14.121 14.121L19 19m-7-7l7-7m-7 7l-2.879 2.879M12 12L9.121 9.121m0 5.758a3 3 0 10-4.243 4.243 3 3 0 004.243-4.243zm0-5.758a3 3 0 10-4.243-4.243 3 3 0 004.243 4.243z" })), /* @__PURE__ */ React.createElement("span", null, "Mark Cutting Done"))
  ), order.status === "Cutting Completed" && /* @__PURE__ */ React.createElement(
    "button",
    {
      onClick: () => setShowCompletionModal(true),
      disabled: updatingStatus,
      className: "w-full md:flex-1 md:min-w-[200px] px-4 py-3 md:px-6 md:py-4 bg-green-600 hover:bg-green-700 text-white text-sm md:text-base font-semibold rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
    },
    updatingStatus ? /* @__PURE__ */ React.createElement("span", null, "Updating...") : /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("svg", { className: "w-4 h-4 md:w-5 md:h-5", fill: "none", viewBox: "0 0 24 24", stroke: "currentColor" }, /* @__PURE__ */ React.createElement("path", { strokeLinecap: "round", strokeLinejoin: "round", strokeWidth: 2, d: "M5 13l4 4L19 7" })), /* @__PURE__ */ React.createElement("span", null, "Mark Order Completed"))
  ), order.status === "Order Completed" && showPaymentSection && /* @__PURE__ */ React.createElement("div", { className: "w-full bg-emerald-50/80 backdrop-blur-sm border-2 border-emerald-300 rounded-2xl p-4 md:p-6 shadow-lg" }, /* @__PURE__ */ React.createElement("h3", { className: "text-lg md:text-xl font-bold text-emerald-900 mb-4 flex items-center gap-2" }, /* @__PURE__ */ React.createElement("svg", { className: "w-5 h-5", fill: "none", viewBox: "0 0 24 24", stroke: "currentColor" }, /* @__PURE__ */ React.createElement("path", { strokeLinecap: "round", strokeLinejoin: "round", strokeWidth: 2, d: "M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z" })), "Complete Payment"), /* @__PURE__ */ React.createElement("div", { className: "bg-white rounded-xl p-4 mb-4 shadow-sm" }, /* @__PURE__ */ React.createElement("p", { className: "text-xs font-semibold text-slate-500 uppercase mb-3" }, "Payment Summary"), /* @__PURE__ */ React.createElement("div", { className: "space-y-2 text-sm" }, /* @__PURE__ */ React.createElement("div", { className: "flex justify-between" }, /* @__PURE__ */ React.createElement("span", { className: "text-slate-600" }, "Gross Amount:"), /* @__PURE__ */ React.createElement("span", { className: "font-semibold" }, "\u20B9", paymentSummary.grossAmount.toFixed(2))), paymentSummary.advancePayment > 0 && /* @__PURE__ */ React.createElement("div", { className: "flex justify-between text-green-600" }, /* @__PURE__ */ React.createElement("span", null, "Advance Paid:"), /* @__PURE__ */ React.createElement("span", { className: "font-semibold" }, "- \u20B9", paymentSummary.advancePayment.toFixed(2))), paymentSummary.discount > 0 && /* @__PURE__ */ React.createElement("div", { className: "flex justify-between text-blue-600" }, /* @__PURE__ */ React.createElement("span", null, "Discount:"), /* @__PURE__ */ React.createElement("span", { className: "font-semibold" }, "- \u20B9", paymentSummary.discount.toFixed(2))), /* @__PURE__ */ React.createElement("div", { className: "border-t pt-2 mt-2 flex justify-between" }, /* @__PURE__ */ React.createElement("span", { className: "font-bold text-slate-800" }, "Final Payable:"), /* @__PURE__ */ React.createElement("span", { className: "text-lg font-bold text-emerald-700" }, "\u20B9", paymentSummary.finalPayable.toFixed(2))))), /* @__PURE__ */ React.createElement("div", { className: "mb-4" }, /* @__PURE__ */ React.createElement("label", { className: "block text-sm font-semibold text-slate-700 mb-2" }, "Discount Amount"), /* @__PURE__ */ React.createElement(
    "input",
    {
      type: "number",
      value: paymentData.discountAmount === 0 ? "" : paymentData.discountAmount,
      onChange: (e) => {
        const rawValue = e.target.value;
        setPaymentData({
          ...paymentData,
          discountAmount: rawValue === "" ? "" : parseFloat(rawValue)
        });
      },
      onWheel: preventAccidentalNumberChange,
      onKeyDown: preventAccidentalNumberChange,
      onFocus: (e) => {
        e.target.placeholder = "";
      },
      onBlur: (e) => {
        e.target.placeholder = "\u20B90.00";
      },
      min: "0",
      className: "w-full px-3 py-2.5 border-2 border-slate-200 rounded-lg focus:outline-none focus:border-emerald-500 transition-colors",
      placeholder: "\u20B90.00"
    }
  ), paymentErrors.discount && /* @__PURE__ */ React.createElement("p", { className: "text-red-500 text-xs mt-1" }, paymentErrors.discount)), /* @__PURE__ */ React.createElement("div", { className: "mb-4" }, /* @__PURE__ */ React.createElement("label", { className: "block text-sm font-semibold text-slate-700 mb-2" }, "Payment Mode *"), /* @__PURE__ */ React.createElement(
    "select",
    {
      value: paymentData.paymentMode,
      onChange: (e) => {
        const newMode = e.target.value;
        const gross = Number(order?.price || 0);
        const advance = Number(order?.advancePayment || 0);
        const discountVal = parseFloat(paymentData.discountAmount) || 0;
        const currentFinalPayable = Math.max(0, gross - advance - discountVal);
        setPaymentData((prev) => ({
          ...prev,
          paymentMode: newMode,
          // Reset relevant fields on mode change
          payNowAmount: newMode === "Pay Later" ? 0 : newMode === "Pay Now" ? currentFinalPayable : prev.payNowAmount,
          payLaterDate: newMode === "Pay Now" ? "" : prev.payLaterDate,
          payLaterAmount: newMode === "Pay Now" ? 0 : prev.payLaterAmount
        }));
      },
      className: `w-full p-2.5 border-2 rounded-lg focus:outline-none focus:border-emerald-500 ${paymentErrors.paymentMode ? "border-red-400" : "border-slate-200"}`
    },
    /* @__PURE__ */ React.createElement("option", { value: "" }, "Select Mode"),
    /* @__PURE__ */ React.createElement("option", { value: "Pay Now" }, "Pay Now"),
    /* @__PURE__ */ React.createElement("option", { value: "Pay Later" }, "Pay Later"),
    /* @__PURE__ */ React.createElement("option", { value: "Partial" }, "Partial")
  ), paymentErrors.paymentMode && /* @__PURE__ */ React.createElement("p", { className: "text-red-500 text-xs mt-1" }, paymentErrors.paymentMode)), /* @__PURE__ */ React.createElement("div", { className: "mb-4" }, /* @__PURE__ */ React.createElement("label", { className: "block text-sm font-semibold text-slate-700 mb-2" }, "Payment Method"), /* @__PURE__ */ React.createElement(
    "select",
    {
      value: paymentData.cashPaymentMode,
      onChange: (e) => setPaymentData({ ...paymentData, cashPaymentMode: e.target.value }),
      className: "w-full p-2.5 border-2 border-slate-200 rounded-lg focus:outline-none focus:border-emerald-500"
    },
    /* @__PURE__ */ React.createElement("option", { value: "Cash" }, "Cash"),
    /* @__PURE__ */ React.createElement("option", { value: "UPI" }, "UPI"),
    /* @__PURE__ */ React.createElement("option", { value: "Card" }, "Card"),
    /* @__PURE__ */ React.createElement("option", { value: "Online" }, "Online")
  )), (paymentData.paymentMode === "Pay Now" || paymentData.paymentMode === "Partial") && /* @__PURE__ */ React.createElement("div", { className: "mb-4" }, /* @__PURE__ */ React.createElement("label", { className: "block text-sm font-semibold text-slate-700 mb-2" }, "Pay Now Amount *"), /* @__PURE__ */ React.createElement(
    "input",
    {
      type: "number",
      value: paymentData.payNowAmount === 0 ? "" : paymentData.payNowAmount,
      onChange: (e) => {
        const rawValue = e.target.value;
        setPaymentData({
          ...paymentData,
          payNowAmount: rawValue === "" ? "" : parseFloat(rawValue)
        });
      },
      onWheel: preventAccidentalNumberChange,
      onKeyDown: preventAccidentalNumberChange,
      onFocus: (e) => {
        e.target.placeholder = "";
      },
      onBlur: (e) => {
        e.target.placeholder = "\u20B90.00";
      },
      min: "0",
      max: paymentData.paymentMode === "Pay Now" ? paymentSummary.finalPayable : void 0,
      className: `w-full px-3 py-2.5 border-2 rounded-lg focus:outline-none focus:border-emerald-500 ${paymentErrors.payNowAmount ? "border-red-400" : "border-slate-200"}`,
      placeholder: "\u20B90.00"
    }
  ), paymentErrors.payNowAmount && /* @__PURE__ */ React.createElement("p", { className: "text-red-500 text-xs mt-1" }, paymentErrors.payNowAmount), paymentData.paymentMode === "Partial" && /* @__PURE__ */ React.createElement("p", { className: "text-xs text-slate-500 mt-1" }, "Enter amount less than \u20B9", paymentSummary.finalPayable.toFixed(2))), paymentData.paymentMode === "Pay Later" && /* @__PURE__ */ React.createElement("div", { className: "mb-4" }, /* @__PURE__ */ React.createElement("label", { className: "block text-sm font-semibold text-slate-700 mb-2" }, "Pay Now Amount"), /* @__PURE__ */ React.createElement(
    "input",
    {
      type: "number",
      value: 0,
      disabled: true,
      className: "w-full px-3 py-2.5 border-2 border-slate-200 rounded-lg bg-slate-100 text-slate-400 cursor-not-allowed",
      placeholder: "\u20B90.00"
    }
  ), /* @__PURE__ */ React.createElement("p", { className: "text-xs text-slate-500 mt-1" }, "No payment now - full amount scheduled for later")), (paymentData.paymentMode === "Pay Later" || paymentData.paymentMode === "Partial") && /* @__PURE__ */ React.createElement("div", { className: "bg-amber-50 border border-amber-200 rounded-lg p-4 mb-4" }, /* @__PURE__ */ React.createElement("p", { className: "text-sm font-semibold text-amber-800 mb-3" }, paymentData.paymentMode === "Pay Later" ? "Pay Later Details" : "Remaining Amount Details"), /* @__PURE__ */ React.createElement("div", { className: "mb-3" }, /* @__PURE__ */ React.createElement("label", { className: "block text-sm font-medium text-slate-700 mb-2" }, "Pay Later Amount"), /* @__PURE__ */ React.createElement(
    "input",
    {
      type: "number",
      value: paymentData.payLaterAmount,
      disabled: true,
      className: "w-full px-3 py-2.5 border-2 border-amber-200 rounded-lg bg-amber-50 text-slate-600 font-semibold cursor-not-allowed",
      placeholder: "\u20B90.00"
    }
  ), paymentErrors.payLaterAmount && /* @__PURE__ */ React.createElement("p", { className: "text-red-500 text-xs mt-1" }, paymentErrors.payLaterAmount), paymentData.paymentMode === "Pay Later" && /* @__PURE__ */ React.createElement("p", { className: "text-xs text-amber-700 mt-1" }, "Auto-filled with full final payable amount"), paymentData.paymentMode === "Partial" && /* @__PURE__ */ React.createElement("p", { className: "text-xs text-amber-700 mt-1" }, "Auto-calculated: \u20B9", paymentSummary.finalPayable.toFixed(2), " - \u20B9", paymentData.payNowAmount, " = \u20B9", paymentData.payLaterAmount.toFixed(2))), /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("label", { className: "block text-sm font-medium text-slate-700 mb-2" }, "Due Date *"), /* @__PURE__ */ React.createElement("div", { className: "relative" }, /* @__PURE__ */ React.createElement(
    "input",
    {
      type: "text",
      value: paymentData.payLaterDate,
      onChange: (e) => {
        let value = e.target.value.replace(/\D/g, "");
        if (value.length > 2) {
          value = value.slice(0, 2) + "/" + value.slice(2);
        }
        if (value.length > 5) {
          value = value.slice(0, 5) + "/" + value.slice(5);
        }
        if (value.length > 10) value = value.slice(0, 10);
        setPaymentData({ ...paymentData, payLaterDate: value });
      },
      maxLength: "10",
      placeholder: "DD/MM/YYYY",
      className: `w-full pl-4 pr-12 py-2.5 border-2 rounded-lg focus:outline-none focus:border-amber-500 bg-white ${paymentErrors.payLaterDate ? "border-red-400" : "border-amber-200"}`
    }
  ), /* @__PURE__ */ React.createElement(
    "button",
    {
      type: "button",
      onClick: () => dateInputRef.current && dateInputRef.current.showPicker(),
      className: "absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-amber-600 transition-colors p-1"
    },
    /* @__PURE__ */ React.createElement("svg", { className: "w-5 h-5", fill: "none", stroke: "currentColor", viewBox: "0 0 24 24" }, /* @__PURE__ */ React.createElement("path", { strokeLinecap: "round", strokeLinejoin: "round", strokeWidth: 2, d: "M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" }))
  ), /* @__PURE__ */ React.createElement(
    "input",
    {
      type: "date",
      ref: dateInputRef,
      min: (/* @__PURE__ */ new Date()).toISOString().split("T")[0],
      onChange: (e) => {
        const dateVal = e.target.value;
        if (dateVal) {
          const [year, month, day] = dateVal.split("-");
          const formatted = `${day}/${month}/${year}`;
          setPaymentData({ ...paymentData, payLaterDate: formatted });
        }
      },
      className: "absolute opacity-0 pointer-events-none w-0 h-0",
      tabIndex: -1
    }
  )), paymentErrors.payLaterDate && /* @__PURE__ */ React.createElement("p", { className: "text-red-500 text-xs mt-1" }, paymentErrors.payLaterDate))), /* @__PURE__ */ React.createElement("div", { className: "bg-blue-50 border border-blue-200 rounded-lg p-3 mb-4" }, /* @__PURE__ */ React.createElement("div", { className: "flex justify-between items-center" }, /* @__PURE__ */ React.createElement("span", { className: "text-sm font-semibold text-slate-700" }, "Remaining Balance:"), /* @__PURE__ */ React.createElement("span", { className: "text-xl font-bold text-blue-700" }, "\u20B9", paymentSummary.remaining.toFixed(2))), paymentData.paymentMode === "Partial" && paymentSummary.remaining > 0 && /* @__PURE__ */ React.createElement("p", { className: "text-xs text-blue-600 mt-1" }, "This will be scheduled for later payment")), /* @__PURE__ */ React.createElement(
    "button",
    {
      onClick: handlePaymentComplete,
      disabled: updatingStatus,
      className: "w-full py-3.5 bg-emerald-600 hover:bg-emerald-700 text-white text-base font-bold rounded-xl shadow-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
    },
    updatingStatus ? /* @__PURE__ */ React.createElement("span", null, "Processing...") : /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("svg", { className: "w-5 h-5", fill: "none", viewBox: "0 0 24 24", stroke: "currentColor" }, /* @__PURE__ */ React.createElement("path", { strokeLinecap: "round", strokeLinejoin: "round", strokeWidth: 2, d: "M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" })), /* @__PURE__ */ React.createElement("span", null, paymentData.paymentMode === "Pay Now" ? paymentSummary.remaining === 0 ? "Mark Payment Complete" : "Complete Payment" : paymentData.paymentMode === "Pay Later" ? "Schedule Payment & Complete" : paymentData.paymentMode === "Partial" ? "Complete Partial Payment" : "Complete Payment"))
  )), order.status === "Payment Completed" && /* @__PURE__ */ React.createElement(
    "button",
    {
      onClick: () => handleStatusUpdate("Delivered"),
      disabled: updatingStatus,
      className: "w-full md:flex-1 md:min-w-[200px] px-4 py-3 md:px-6 md:py-4 bg-slate-800 hover:bg-slate-900 text-white text-sm md:text-base font-semibold rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
    },
    updatingStatus ? /* @__PURE__ */ React.createElement("span", null, "Updating...") : /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("svg", { className: "w-4 h-4 md:w-5 md:h-5", fill: "none", viewBox: "0 0 24 24", stroke: "currentColor" }, /* @__PURE__ */ React.createElement("path", { strokeLinecap: "round", strokeLinejoin: "round", strokeWidth: 2, d: "M5 8h14M5 8a2 2 0 110-4h14a2 2 0 110 4M5 8v10a2 2 0 002 2h10a2 2 0 002-2V8m-9 4h4" })), /* @__PURE__ */ React.createElement("span", null, "Mark as Delivered"))
  ), order.status === "Order Completed" && !showPaymentSection && order.deliveredAt && order.paymentStatus === "paid" && /* @__PURE__ */ React.createElement("div", { className: "w-full md:flex-1 md:min-w-[200px] px-4 py-3 md:px-6 md:py-4 bg-emerald-100 border-2 border-emerald-300 text-emerald-800 text-sm md:text-base font-semibold rounded-lg flex items-center justify-center gap-2" }, /* @__PURE__ */ React.createElement("svg", { className: "w-4 h-4 md:w-5 md:h-5", fill: "none", viewBox: "0 0 24 24", stroke: "currentColor" }, /* @__PURE__ */ React.createElement("path", { strokeLinecap: "round", strokeLinejoin: "round", strokeWidth: 2, d: "M5 13l4 4L19 7" })), /* @__PURE__ */ React.createElement("span", null, "Order Fully Completed")), (order.status === "Delivered" || shouldShowPayLaterCollectionSection) && /* @__PURE__ */ React.createElement(React.Fragment, null, order.status === "Delivered" && /* @__PURE__ */ React.createElement("div", { className: "w-full md:flex-1 md:min-w-[200px] px-4 py-3 md:px-6 md:py-4 bg-slate-100 border-2 border-slate-300 text-slate-700 text-sm md:text-base font-semibold rounded-lg flex items-center justify-center gap-2 mb-4 md:mb-0" }, /* @__PURE__ */ React.createElement("svg", { className: "w-4 h-4 md:w-5 md:h-5", fill: "none", viewBox: "0 0 24 24", stroke: "currentColor" }, /* @__PURE__ */ React.createElement("path", { strokeLinecap: "round", strokeLinejoin: "round", strokeWidth: 2, d: "M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" })), /* @__PURE__ */ React.createElement("span", null, "Order Delivered")), shouldShowPayLaterCollectionSection && /* @__PURE__ */ React.createElement("div", { className: "w-full bg-orange-50/80 backdrop-blur-sm border-2 border-orange-200 rounded-2xl p-4 md:p-6 shadow-lg mt-4 md:mt-0 md:col-span-2 lg:col-span-3" }, /* @__PURE__ */ React.createElement("h3", { className: "text-lg md:text-xl font-bold text-orange-900 mb-4 flex items-center gap-2" }, /* @__PURE__ */ React.createElement("svg", { className: "w-5 h-5", fill: "none", viewBox: "0 0 24 24", stroke: "currentColor" }, /* @__PURE__ */ React.createElement("path", { strokeLinecap: "round", strokeLinejoin: "round", strokeWidth: 2, d: "M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" })), "Collect Remaining Payment (After Delivery)"), /* @__PURE__ */ React.createElement("div", { className: "grid grid-cols-2 lg:grid-cols-4 gap-3 mb-6" }, /* @__PURE__ */ React.createElement("div", { className: "bg-white p-3 rounded-xl border border-orange-100 shadow-sm" }, /* @__PURE__ */ React.createElement("p", { className: "text-xs text-slate-500 uppercase font-bold" }, "Total"), /* @__PURE__ */ React.createElement("p", { className: "text-slate-800 font-semibold" }, "\u20B9", order.price?.toLocaleString("en-IN"))), /* @__PURE__ */ React.createElement("div", { className: "bg-white p-3 rounded-xl border border-orange-100 shadow-sm" }, /* @__PURE__ */ React.createElement("p", { className: "text-xs text-slate-500 uppercase font-bold" }, "Collected"), /* @__PURE__ */ React.createElement("p", { className: "text-green-600 font-semibold" }, "\u20B9", ((order.price || 0) - (order.remainingAmount || 0) - (order.discount || 0)).toLocaleString("en-IN"))), order.payLaterDate && /* @__PURE__ */ React.createElement("div", { className: "bg-white p-3 rounded-xl border border-orange-100 shadow-sm" }, /* @__PURE__ */ React.createElement("p", { className: "text-xs text-slate-500 uppercase font-bold" }, "Due Date"), /* @__PURE__ */ React.createElement("p", { className: "text-orange-600 font-semibold" }, new Date(order.payLaterDate).toLocaleDateString())), /* @__PURE__ */ React.createElement("div", { className: "bg-red-50 p-3 rounded-xl border border-red-200 shadow-sm" }, /* @__PURE__ */ React.createElement("p", { className: "text-xs text-red-600 uppercase font-bold" }, "Remaining"), /* @__PURE__ */ React.createElement("p", { className: "text-red-700 font-bold text-lg" }, "\u20B9", order.remainingAmount?.toLocaleString("en-IN")))), /* @__PURE__ */ React.createElement("div", { className: "bg-white p-4 rounded-xl border border-orange-100 shadow-sm" }, /* @__PURE__ */ React.createElement("div", { className: "grid grid-cols-1 md:grid-cols-2 gap-4" }, /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("label", { className: "block text-sm font-semibold text-slate-700 mb-2" }, "Amount Received Now *"), /* @__PURE__ */ React.createElement(
    "input",
    {
      type: "number",
      value: postDeliveryPayment.amount,
      onChange: (e) => {
        setPostDeliveryPayment({ ...postDeliveryPayment, amount: e.target.value });
        setPostDeliveryError("");
      },
      onWheel: preventAccidentalNumberChange,
      onKeyDown: preventAccidentalNumberChange,
      onFocus: (e) => {
        e.target.placeholder = "";
      },
      onBlur: (e) => {
        e.target.placeholder = `\u20B9${order.remainingAmount || 0}`;
      },
      className: "w-full px-3 py-2.5 border-2 border-slate-200 rounded-lg focus:outline-none focus:border-orange-500 transition-colors",
      placeholder: `\u20B9${order.remainingAmount || 0}`,
      max: order.remainingAmount
    }
  )), /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("label", { className: "block text-sm font-semibold text-slate-700 mb-2" }, "Payment Method"), /* @__PURE__ */ React.createElement(
    "select",
    {
      value: postDeliveryPayment.method,
      onChange: (e) => setPostDeliveryPayment({ ...postDeliveryPayment, method: e.target.value }),
      className: "w-full p-2.5 border-2 border-slate-200 rounded-lg focus:outline-none focus:border-orange-500 bg-white"
    },
    /* @__PURE__ */ React.createElement("option", { value: "Cash" }, "Cash"),
    /* @__PURE__ */ React.createElement("option", { value: "UPI" }, "UPI"),
    /* @__PURE__ */ React.createElement("option", { value: "Card" }, "Card"),
    /* @__PURE__ */ React.createElement("option", { value: "Online" }, "Online")
  )), /* @__PURE__ */ React.createElement("div", { className: "md:col-span-2" }, /* @__PURE__ */ React.createElement("label", { className: "block text-sm font-semibold text-slate-700 mb-2" }, "Notes (Optional)"), /* @__PURE__ */ React.createElement(
    "input",
    {
      type: "text",
      value: postDeliveryPayment.notes,
      onChange: (e) => setPostDeliveryPayment({ ...postDeliveryPayment, notes: e.target.value }),
      className: "w-full p-2.5 border-2 border-slate-200 rounded-lg focus:outline-none focus:border-orange-500 transition-colors",
      placeholder: "Add payment verification details or comments"
    }
  ))), postDeliveryError && /* @__PURE__ */ React.createElement("p", { className: "text-red-500 text-sm mt-3 font-medium flex items-center gap-1" }, /* @__PURE__ */ React.createElement("svg", { className: "w-4 h-4", fill: "none", viewBox: "0 0 24 24", stroke: "currentColor" }, /* @__PURE__ */ React.createElement("path", { strokeLinecap: "round", strokeLinejoin: "round", strokeWidth: 2, d: "M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" })), postDeliveryError), /* @__PURE__ */ React.createElement(
    "button",
    {
      onClick: handleRecordPostDeliveryPayment,
      disabled: updatingStatus,
      className: "w-full mt-4 py-3 bg-orange-600 hover:bg-orange-700 text-white font-bold rounded-xl shadow-md transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
    },
    updatingStatus ? "Processing..." : "Record Payment"
  )))), /* @__PURE__ */ React.createElement("div", { className: "flex flex-row justify-between md:flex-col md:justify-start gap-2 w-full md:w-auto mt-4 md:mt-0" }, order.cuttingCompletedAt && /* @__PURE__ */ React.createElement("div", { className: "text-xs md:text-sm text-slate-600" }, /* @__PURE__ */ React.createElement("p", { className: "font-medium inline md:block mr-1" }, "Cutting:"), /* @__PURE__ */ React.createElement("p", { className: "inline md:block" }, formatDate(order.cuttingCompletedAt))), order.completedAt && /* @__PURE__ */ React.createElement("div", { className: "text-xs md:text-sm text-slate-600" }, /* @__PURE__ */ React.createElement("p", { className: "font-medium inline md:block mr-1" }, "Completed:"), /* @__PURE__ */ React.createElement("p", { className: "inline md:block" }, formatDate(order.completedAt))))), order.status !== "Order Completed" && order.status !== "Delivered" && order.status !== "Cancelled" && /* @__PURE__ */ React.createElement("div", { className: "mt-4 pt-4 border-t border-slate-200/60 flex justify-end" }, /* @__PURE__ */ React.createElement(
    "button",
    {
      onClick: () => {
        if (window.confirm("Are you sure you want to cancel this order? This action cannot be undone.")) {
          handleStatusUpdate("Cancelled");
        }
      },
      className: "flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-red-500 hover:text-red-700 hover:bg-red-50 rounded-lg transition-colors opacity-80 hover:opacity-100"
    },
    /* @__PURE__ */ React.createElement("svg", { className: "w-3.5 h-3.5", fill: "none", viewBox: "0 0 24 24", stroke: "currentColor" }, /* @__PURE__ */ React.createElement("path", { strokeLinecap: "round", strokeLinejoin: "round", strokeWidth: 2, d: "M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" })),
    "Cancel Order"
  ))))), showCompletionModal && /* @__PURE__ */ React.createElement("div", { className: "fixed inset-0 z-9999 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm" }, /* @__PURE__ */ React.createElement("div", { className: "bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in duration-300" }, /* @__PURE__ */ React.createElement("div", { className: "bg-green-600 p-6 text-center" }, /* @__PURE__ */ React.createElement("div", { className: "w-16 h-16 bg-white rounded-full flex items-center justify-center mx-auto mb-4 shadow-lg" }, /* @__PURE__ */ React.createElement("svg", { className: "w-8 h-8 text-green-600", fill: "none", viewBox: "0 0 24 24", stroke: "currentColor" }, /* @__PURE__ */ React.createElement("path", { strokeLinecap: "round", strokeLinejoin: "round", strokeWidth: 2, d: "M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" }))), /* @__PURE__ */ React.createElement("h3", { className: "text-2xl font-bold text-white mb-2" }, "Order Completed!"), /* @__PURE__ */ React.createElement("p", { className: "text-green-50" }, "Ready to proceed to payment collection")), /* @__PURE__ */ React.createElement("div", { className: "p-6" }, /* @__PURE__ */ React.createElement("p", { className: "text-slate-600 text-center mb-6" }, "Would you like to send an invoice notification to the customer?"), /* @__PURE__ */ React.createElement("div", { className: "flex flex-col gap-3" }, /* @__PURE__ */ React.createElement(
    "button",
    {
      onClick: async () => {
        setShowCompletionModal(false);
        await handleStatusUpdate("Order Completed", true);
      },
      disabled: updatingStatus,
      className: "w-full py-3 bg-green-600 hover:bg-green-700 text-white font-bold rounded-xl shadow-md transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
    },
    /* @__PURE__ */ React.createElement("svg", { className: "w-5 h-5", fill: "none", viewBox: "0 0 24 24", stroke: "currentColor" }, /* @__PURE__ */ React.createElement("path", { strokeLinecap: "round", strokeLinejoin: "round", strokeWidth: 2, d: "M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" })),
    /* @__PURE__ */ React.createElement("span", null, "Send Invoice & Continue")
  ), /* @__PURE__ */ React.createElement(
    "button",
    {
      onClick: async () => {
        setShowCompletionModal(false);
        await handleStatusUpdate("Order Completed", false);
      },
      disabled: updatingStatus,
      className: "w-full py-3 bg-slate-600 hover:bg-slate-700 text-white font-bold rounded-xl shadow-md transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
    },
    /* @__PURE__ */ React.createElement("svg", { className: "w-5 h-5", fill: "none", viewBox: "0 0 24 24", stroke: "currentColor" }, /* @__PURE__ */ React.createElement("path", { strokeLinecap: "round", strokeLinejoin: "round", strokeWidth: 2, d: "M13 7l5 5m0 0l-5 5m5-5H6" })),
    /* @__PURE__ */ React.createElement("span", null, "Continue Without Sending")
  ), /* @__PURE__ */ React.createElement(
    "button",
    {
      onClick: () => setShowCompletionModal(false),
      className: "w-full py-2.5 text-slate-600 hover:text-slate-800 font-medium transition-colors"
    },
    "Cancel"
  ))))), showDeliveryModal && deliveryData && /* @__PURE__ */ React.createElement("div", { className: "fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm" }, /* @__PURE__ */ React.createElement("div", { className: "bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in duration-300" }, /* @__PURE__ */ React.createElement("div", { className: "bg-green-600 p-6 text-center" }, /* @__PURE__ */ React.createElement("div", { className: "w-16 h-16 bg-white rounded-full flex items-center justify-center mx-auto mb-4 shadow-lg" }, /* @__PURE__ */ React.createElement("svg", { className: "w-8 h-8 text-green-600", fill: "none", viewBox: "0 0 24 24", stroke: "currentColor" }, /* @__PURE__ */ React.createElement("path", { strokeLinecap: "round", strokeLinejoin: "round", strokeWidth: 3, d: "M5 13l4 4L19 7" }))), /* @__PURE__ */ React.createElement("h3", { className: "text-2xl font-bold text-white mb-1" }, order?.status === "Delivered" ? "Payment Recorded!" : "Order Delivered!"), /* @__PURE__ */ React.createElement("p", { className: "text-green-100 text-sm" }, "Invoice generated successfully")), /* @__PURE__ */ React.createElement("div", { className: "p-6" }, /* @__PURE__ */ React.createElement("div", { className: "mb-6 bg-slate-50 p-4 rounded-xl border border-slate-100 flex items-center justify-center" }, /* @__PURE__ */ React.createElement(
    "img",
    {
      src: `${API_URL}/api/orders/${order._id}/invoice-jpg`,
      alt: "Invoice Preview",
      className: "max-h-64 object-contain shadow-md rounded-lg border border-slate-200 bg-white"
    }
  )), /* @__PURE__ */ React.createElement("p", { className: "text-center text-slate-600 mb-6 text-sm" }, "Share the invoice directly with the customer on WhatsApp."), /* @__PURE__ */ React.createElement(
    "button",
    {
      onClick: handleShareInvoice,
      className: "w-full py-3.5 bg-[#25D366] hover:bg-[#20bd5a] text-white font-bold rounded-xl shadow-lg shadow-green-200 transition-all flex items-center justify-center gap-2 mb-3"
    },
    /* @__PURE__ */ React.createElement("svg", { className: "w-6 h-6", fill: "currentColor", viewBox: "0 0 24 24" }, /* @__PURE__ */ React.createElement("path", { d: "M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" })),
    "Share Invoice on WhatsApp"
  ), /* @__PURE__ */ React.createElement(
    "button",
    {
      onClick: () => setShowDeliveryModal(false),
      className: "w-full py-3 text-slate-500 font-medium hover:text-slate-800 transition-colors"
    },
    "Close"
  )))));
};
export default OrderDetailsPage;
