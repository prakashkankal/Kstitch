import Counter from '../models/Counter.js';
import Invoice from '../models/Invoice.js';
import Order from '../models/Order.js';

export const getNextInvoiceNumber = async () => {
    const counter = await Counter.findOneAndUpdate(
        { key: 'invoice' },
        { $inc: { seq: 1 } },
        { new: true, upsert: true }
    );
    const seq = String(counter.seq).padStart(4, '0');
    return `KST-INV-${seq}`;
};

export const buildInvoiceMessage = ({ invoice, order, tailor, invoiceLink }) => {
    const dueDate = order?.dueDate
        ? new Date(order.dueDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })
        : 'N/A';

    const totalAmount = Number(invoice.totalAmount || 0).toFixed(2);
    const advanceAmount = Number(invoice.advanceAmount || 0).toFixed(2);
    const discountAmount = Number(invoice.discount || 0).toFixed(2);
    const balanceDue = Number(invoice.dueAmount || 0).toFixed(2);

    let messageBody = `Dear ${invoice.customerName},\n\n` +
        `Thank you for choosing our tailoring services. Your order has been successfully created and the details are as follows:\n\n` +
        `Order ID: ${order._id.toString().slice(-6).toUpperCase()}\n` +
        `Order Status: ${order.status || 'Order Created'}\n` +
        `Due Date: ${dueDate}\n\n` +
        `Payment Summary:\n` +
        `Total Amount: ₹${totalAmount}\n` +
        (Number(discountAmount) > 0 ? `Discount: ₹${discountAmount}\n` : '') +
        `Advance Paid: ₹${advanceAmount}\n` +
        `Balance Due: ₹${balanceDue}\n\n` +
        `Kindly ensure the remaining balance is paid on or before the delivery date. If you have any questions regarding your order, feel free to contact us using the details below.\n\n`;

    if (order.isGuest) {
        messageBody += `*Track your order:* Sign up on KStitch using your mobile number (${order.customerPhone}) to track your order live!\nVisit: https://kstitch-teilor.vercel.app\n\n`;
    }

    if (invoiceLink) {
        messageBody += `*View Invoice:* ${invoiceLink}\n\n`;
    }

    messageBody += `Thank you for your trust and support.\n\n` +
        `Best regards,\n` +
        `${tailor?.shopName || tailor?.name || 'KStitch'}\n` +
        `Contact: ${tailor?.phone || ''}\n\n` +
        `Powered by KStitch`;

    return messageBody;
};

export const createInvoiceForOrder = async ({ order }) => {
    const existing = await Invoice.findOne({ orderId: order._id });
    if (existing) return existing;

    const invoiceNumber = await getNextInvoiceNumber();
    const totalAmount = Number(order.price || 0);
    const advanceAmount = Number(order.advancePayment || 0);
    const discountAmount = Number(order.discountAmount ?? order.discount ?? 0);
    const dueAmount = Math.max(totalAmount - advanceAmount - discountAmount, 0);

    const items = (order.orderItems && order.orderItems.length > 0)
        ? order.orderItems.map((item) => ({
            description: item.garmentType,
            quantity: item.quantity || 1,
            pricePerItem: Number(item.pricePerItem || 0),
            totalPrice: Number(item.totalPrice || 0),
            stitchingType: item.notes || ''
        }))
        : [{
            description: order.orderType || 'Order',
            quantity: 1,
            pricePerItem: Number(order.price || 0),
            totalPrice: Number(order.price || 0),
            stitchingType: order.description || ''
        }];

    const invoice = await Invoice.create({
        invoiceNumber,
        orderId: order._id,
        tailorId: order.tailorId,
        customerName: order.customerName,
        customerMobile: order.customerPhone,
        customerEmail: order.customerEmail,
        items,
        totalAmount,
        advanceAmount,
        discount: discountAmount,
        dueAmount,
        dueDate: order.dueDate,
        paymentStatus: dueAmount === 0 ? 'Paid' : (advanceAmount > 0 ? 'Partial' : 'Pending'),
        note: order.notes || ''
    });

    await Order.findByIdAndUpdate(order._id, { invoiceId: invoice._id });

    return invoice;
};
