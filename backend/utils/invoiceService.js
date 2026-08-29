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

export const DEFAULT_INVOICE_MESSAGE_TEMPLATE = `Hi {customerName},\n\nThank you for choosing {shopName}. We are happy to help with your order.\nPlease check the final fitting details and payment schedule.\nWe look forward to serving you.`;

export const buildInvoiceMessage = ({ invoice, order, tailor, invoiceLink }) => {
    const dueDate = order?.dueDate
        ? new Date(order.dueDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })
        : 'N/A';

    const totalAmount = Number(invoice.totalAmount || 0).toFixed(2);
    const advanceAmount = Number(invoice.advanceAmount || 0).toFixed(2);
    const discountAmount = Number(invoice.discount || 0).toFixed(2);
    const balanceDue = Number(invoice.dueAmount || 0).toFixed(2);
    const orderId = order?._id ? order._id.toString().slice(-6).toUpperCase() : 'N/A';
    const shopName = tailor?.shopName || tailor?.name || 'KStitch';
    const tailorName = tailor?.name || 'Tailor';
    const customerName = invoice?.customerName || order?.customerName || 'Customer';
    const isMarathi = (tailor?.invoiceMessageTemplate || '').includes('नमस्कार') || (tailor?.invoiceMessageTemplate || '').includes('धन्यवाद');

    const customTemplate = tailor?.invoiceMessageTemplate && tailor.invoiceMessageTemplate.trim()
        ? tailor.invoiceMessageTemplate
        : DEFAULT_INVOICE_MESSAGE_TEMPLATE;

    const summaryText = [
        `Order ID: ${orderId}`,
        `Due Date: ${dueDate}`,
        `Total Amount: ₹${totalAmount}`,
        `Advance Paid: ₹${advanceAmount}`,
        `Balance Due: ₹${balanceDue}`
    ].join('\n');

    const footerText = isMarathi
        ? `${shopName}\nटेलर: ${tailorName}\nमोबाइल: ${tailor?.phone || ''}\nधन्यवाद\nby Kstitch\nhttps://kstitch-teilor.vercel.app`
        : `${shopName}\nTailor: ${tailorName}\nMobile: ${tailor?.phone || ''}\nThank you\nby Kstitch\nhttps://kstitch-teilor.vercel.app`;

    const replacements = {
        customerName,
        orderId,
        dueDate,
        totalAmount,
        advanceAmount,
        discountAmount,
        balanceDue,
        shopName,
        tailorName,
        shopPhone: tailor?.phone || '',
        invoiceLink: invoiceLink || ''
    };

    const messageBody = customTemplate.replace(/\{(\w+)\}/g, (_, key) => {
        return replacements[key] !== undefined && replacements[key] !== null ? String(replacements[key]) : '';
    }).trim();

    const cleanedMessageBody = messageBody.replace(/\n{3,}/g, '\n\n').trim();
    const formattedMessage = [
        cleanedMessageBody,
        '',
        summaryText,
        '',
        footerText
    ].filter(Boolean).join('\n\n');

    return formattedMessage;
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
