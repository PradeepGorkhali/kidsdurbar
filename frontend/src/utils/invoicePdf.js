import { jsPDF } from 'jspdf';

const PAGE_WIDTH = 595.28;
const PAGE_HEIGHT = 841.89;

function drawPageFrame(doc) {
  doc.setDrawColor(20, 83, 45);
  doc.setLineWidth(1.2);
  doc.roundedRect(20, 20, PAGE_WIDTH - 40, PAGE_HEIGHT - 40, 10, 10, 'S');
}

function formatAmount(amount) {
  const value = Number(amount || 0);
  const formatted = Math.abs(value).toLocaleString('en-US');
  return value < 0 ? `- NPR ${formatted}` : `NPR ${formatted}`;
}

export function downloadOrderInvoicePdf(order, settings = {}) {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const storeName = settings.storeName || 'Kids Durbar';
  const paymentLabel =
    order.paymentMethod === 'ESEWA'
      ? 'eSewa Digital Wallet'
      : order.paymentMethod === 'KHALTI'
      ? 'Khalti Digital Wallet'
      : 'Cash on Delivery (COD)';
  const address = order.shippingAddress || {};
  const headerText = (text, x, y, options = {}) => {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(71, 85, 105);
    doc.text(text, x, y, options);
  };

  drawPageFrame(doc);
  doc.setFillColor(20, 83, 45);
  doc.roundedRect(30, 30, PAGE_WIDTH - 60, 92, 9, 9, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(22);
  doc.text(storeName, 48, 62);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.text('ORDER INVOICE', 48, 84);
  doc.setFontSize(10);
  doc.text(`Invoice #${order.invoiceNumber || order.orderNumber}`, PAGE_WIDTH - 48, 62, { align: 'right' });
  doc.text(`Order #${order.orderNumber}`, PAGE_WIDTH - 48, 80, { align: 'right' });
  doc.text(
    `Date: ${new Date(order.createdAt || Date.now()).toLocaleDateString('en-GB')}`,
    PAGE_WIDTH - 48,
    98,
    { align: 'right' }
  );

  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(226, 232, 240);
  doc.roundedRect(42, 138, 248, 94, 7, 7, 'FD');
  doc.roundedRect(302, 138, 251, 94, 7, 7, 'FD');
  headerText('BILL TO', 54, 158);
  headerText('ORDER DETAILS', 314, 158);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(15, 23, 42);
  doc.text(doc.splitTextToSize(order.customerName || 'Customer', 220), 54, 176);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(71, 85, 105);
  const addressLines = [
    address.line1,
    address.line2,
    [address.city, address.state, address.postalCode].filter(Boolean).join(', '),
    address.country,
    order.customerEmail,
    order.customerPhone,
  ].filter(Boolean);
  doc.text(doc.splitTextToSize(addressLines.join(' · '), 220), 54, 190);
  doc.text(`Payment: ${paymentLabel}`, 314, 178);
  doc.text(`Payment status: ${order.paymentStatus || 'Pending'}`, 314, 194);
  doc.text(`Order status: ${order.orderStatus || 'Order Placed'}`, 314, 210);

  const drawTableHeader = (top) => {
    doc.setFillColor(20, 83, 45);
    doc.roundedRect(42, top, PAGE_WIDTH - 84, 26, 5, 5, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(255, 255, 255);
    doc.text('ITEM', 52, top + 17);
    doc.text('SKU', 322, top + 17);
    doc.text('QTY', 387, top + 17, { align: 'right' });
    doc.text('RATE', 466, top + 17, { align: 'right' });
    doc.text('TOTAL', 543, top + 17, { align: 'right' });
  };

  let y = 250;
  drawTableHeader(y);
  y += 26;
  for (const [index, item] of (order.items || []).entries()) {
    const itemName = item.productName || item.name || 'Item';
    const options = [item.size, item.color].filter(Boolean).join(' · ');
    const nameLines = doc.splitTextToSize(itemName, 248);
    const rowHeight = Math.max(38, nameLines.length * 11 + (options ? 22 : 12));
    if (y + rowHeight > PAGE_HEIGHT - 100) {
      doc.addPage();
      drawPageFrame(doc);
      y = 48;
      drawTableHeader(y);
      y += 26;
    }

    if (index % 2 === 0) {
      doc.setFillColor(248, 250, 252);
      doc.rect(42, y, PAGE_WIDTH - 84, rowHeight, 'F');
    }
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(15, 23, 42);
    doc.text(nameLines, 52, y + 14);
    if (options) {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.5);
      doc.setTextColor(100, 116, 139);
      doc.text(options, 52, y + 14 + nameLines.length * 10);
    }
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(51, 65, 85);
    doc.text(item.sku || '-', 322, y + 16);
    doc.text(String(item.quantity || 0), 387, y + 16, { align: 'right' });
    doc.text(formatAmount(item.unitPrice), 466, y + 16, { align: 'right' });
    doc.setFont('helvetica', 'bold');
    doc.text(formatAmount(item.lineTotal), 543, y + 16, { align: 'right' });
    doc.setDrawColor(226, 232, 240);
    doc.line(42, y + rowHeight, PAGE_WIDTH - 42, y + rowHeight);
    y += rowHeight;
  }

  y += 18;
  if (y + 132 > PAGE_HEIGHT - 65) {
    doc.addPage();
    drawPageFrame(doc);
    y = 58;
  }

  doc.setDrawColor(203, 213, 225);
  doc.line(328, y, PAGE_WIDTH - 42, y);
  y += 22;
  const addSummaryRow = (label, amount, color = [71, 85, 105], bold = false) => {
    doc.setFont('helvetica', bold ? 'bold' : 'normal');
    doc.setFontSize(bold ? 11 : 9);
    doc.setTextColor(...color);
    doc.text(label, 338, y);
    doc.text(amount === 'FREE' ? amount : formatAmount(amount), 543, y, { align: 'right' });
    y += bold ? 24 : 18;
  };
  addSummaryRow('Subtotal', order.subtotal);
  if (Number(order.discountAmount) > 0) {
    addSummaryRow(`Discount${order.couponCode ? ` (${order.couponCode})` : ''}`, -Number(order.discountAmount), [21, 128, 61]);
  }
  addSummaryRow('Shipping', Number(order.shippingCharge) === 0 ? 'FREE' : order.shippingCharge);
  doc.setFillColor(236, 253, 245);
  doc.roundedRect(328, y - 4, PAGE_WIDTH - 370, 30, 5, 5, 'F');
  addSummaryRow(order.paymentStatus === 'Paid' ? 'TOTAL PAID' : 'TOTAL DUE', order.totalAmount, [20, 83, 45], true);

  const footerY = Math.min(Math.max(y + 26, 770), PAGE_HEIGHT - 48);
  doc.setDrawColor(226, 232, 240);
  doc.line(42, footerY - 12, PAGE_WIDTH - 42, footerY - 12);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(100, 116, 139);
  doc.text(`Thank you for shopping with ${storeName}.`, 42, footerY + 2);
  if (settings.supportEmail || settings.supportPhone) {
    doc.text([settings.supportEmail, settings.supportPhone].filter(Boolean).join('  ·  '), PAGE_WIDTH - 42, footerY + 2, { align: 'right' });
  }

  doc.save(`${order.orderNumber}-Invoice.pdf`);
}
