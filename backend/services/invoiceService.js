import PDFDocument from 'pdfkit';

const formatAmount = (amount) => {
  const value = Number(amount || 0);
  const formatted = Math.abs(value).toLocaleString('en-US');
  return value < 0 ? `- NPR ${formatted}` : `NPR ${formatted}`;
};

function drawPageFrame(doc) {
  const { width, height } = doc.page;
  doc.save();
  doc.lineWidth(1.2).strokeColor('#14532D').roundedRect(24, 24, width - 48, height - 48, 8).stroke();
  doc.restore();
}

export function generateInvoicePdfStream(order, settings = {}, res) {
  const doc = new PDFDocument({ size: 'A4', margin: 45 });
  const pageWidth = doc.page.width;
  const pageHeight = doc.page.height;
  const storeName = settings.storeName || 'Kids Durbar';
  const supportEmail = settings.supportEmail || 'care@kidsdurbar.com';
  const supportPhone = settings.supportPhone || '';
  const paymentLabel = {
    ESEWA: 'eSewa Digital Wallet',
    KHALTI: 'Khalti Digital Wallet',
    COD: 'Cash on Delivery',
  }[order.paymentMethod] || order.paymentMethod || 'Cash on Delivery';
  const left = 44;
  const right = pageWidth - 44;
  const contentWidth = right - left;

  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="${order.orderNumber}-Invoice.pdf"`);
  doc.pipe(res);
  doc.on('pageAdded', () => drawPageFrame(doc));
  drawPageFrame(doc);

  doc.roundedRect(34, 34, pageWidth - 68, 80, 8).fill('#14532D');
  doc.fillColor('#FFFFFF').font('Helvetica-Bold').fontSize(21).text(storeName, 48, 52, { width: 270 });
  doc.font('Helvetica').fontSize(9).text('ORDER INVOICE', 48, 82);
  doc.fontSize(10).text(`Invoice #${order.invoiceNumber || order.orderNumber}`, 320, 52, {
    width: pageWidth - 370,
    align: 'right',
  });
  doc.fontSize(9).text(`Order #${order.orderNumber}`, 320, 69, {
    width: pageWidth - 370,
    align: 'right',
  });
  doc.text(`Date: ${new Date(order.createdAt || Date.now()).toLocaleDateString('en-GB')}`, 320, 86, {
    width: pageWidth - 370,
    align: 'right',
  });

  const cardY = 128;
  const cardHeight = 106;
  const cardGap = 12;
  const cardWidth = (contentWidth - cardGap) / 2;
  doc.roundedRect(left, cardY, cardWidth, cardHeight, 6).fillAndStroke('#F8FAFC', '#CBD5E1');
  doc.roundedRect(left + cardWidth + cardGap, cardY, cardWidth, cardHeight, 6).fillAndStroke('#F8FAFC', '#CBD5E1');

  doc.fillColor('#14532D').font('Helvetica-Bold').fontSize(8).text('BILL TO', left + 12, cardY + 13);
  doc.fillColor('#0F172A').fontSize(10).text(order.customerName || 'Customer', left + 12, cardY + 29, {
    width: cardWidth - 24,
  });
  const address = order.shippingAddress || {};
  const addressLines = [
    address.line1,
    address.line2,
    [address.city, address.state, address.postalCode].filter(Boolean).join(', '),
    address.country,
    order.customerEmail,
    order.customerPhone,
  ].filter(Boolean);
  doc.fillColor('#475569').font('Helvetica').fontSize(8).text(addressLines.join(' · '), left + 12, cardY + 45, {
    width: cardWidth - 24,
    height: 54,
    lineGap: 2,
  });

  const detailsX = left + cardWidth + cardGap;
  doc.fillColor('#14532D').font('Helvetica-Bold').fontSize(8).text('ORDER DETAILS', detailsX + 12, cardY + 13);
  doc.fillColor('#334155').font('Helvetica').fontSize(8.5);
  doc.text(`Payment: ${paymentLabel}`, detailsX + 12, cardY + 30, { width: cardWidth - 24 });
  doc.text(`Payment status: ${order.paymentStatus || 'Pending'}`, detailsX + 12, cardY + 47, { width: cardWidth - 24 });
  doc.text(`Order status: ${order.orderStatus || 'Order Placed'}`, detailsX + 12, cardY + 64, { width: cardWidth - 24 });
  doc.text(`Shipping: ${order.shippingZoneName || 'Standard Delivery'}`, detailsX + 12, cardY + 81, { width: cardWidth - 24 });

  const tableX = left;
  const tableWidth = contentWidth;
  const columns = {
    item: tableX + 10,
    sku: tableX + 246,
    quantity: tableX + 326,
    rate: tableX + 372,
    total: tableX + 438,
  };
  const drawTableHeader = (top) => {
    doc.roundedRect(tableX, top, tableWidth, 24, 4).fill('#14532D');
    doc.fillColor('#FFFFFF').font('Helvetica-Bold').fontSize(7.5);
    doc.text('ITEM', columns.item, top + 8);
    doc.text('SKU', columns.sku, top + 8, { width: 72 });
    doc.text('QTY', columns.quantity, top + 8, { width: 34, align: 'right' });
    doc.text('RATE', columns.rate, top + 8, { width: 58, align: 'right' });
    doc.text('TOTAL', columns.total, top + 8, { width: 58, align: 'right' });
  };

  let y = 252;
  drawTableHeader(y);
  y += 24;
  for (const [index, item] of (order.items || []).entries()) {
    const itemName = item.productName || item.name || 'Item';
    const options = [item.size, item.color].filter(Boolean).join(' · ');
    const itemText = options ? `${itemName}\n${options}` : itemName;
    doc.font('Helvetica').fontSize(8.5);
    const rowHeight = Math.max(34, doc.heightOfString(itemText, { width: 220, lineGap: 2 }) + 12);
    if (y + rowHeight > pageHeight - 80) {
      doc.addPage();
      y = 46;
      drawTableHeader(y);
      y += 24;
    }

    if (index % 2 === 0) {
      doc.rect(tableX, y, tableWidth, rowHeight).fill('#F8FAFC');
    }
    doc.fillColor('#0F172A').font('Helvetica').fontSize(8.5).text(itemText, columns.item, y + 7, {
      width: 220,
      lineGap: 2,
    });
    doc.fillColor('#475569').fontSize(8).text(item.sku || '-', columns.sku, y + 10, { width: 72 });
    doc.fillColor('#0F172A').text(String(item.quantity || 0), columns.quantity, y + 10, { width: 34, align: 'right' });
    doc.text(formatAmount(item.unitPrice), columns.rate, y + 10, { width: 58, align: 'right' });
    doc.font('Helvetica-Bold').text(formatAmount(item.lineTotal), columns.total, y + 10, { width: 58, align: 'right' });
    doc.moveTo(tableX, y + rowHeight).lineTo(right, y + rowHeight).lineWidth(0.5).strokeColor('#CBD5E1').stroke();
    y += rowHeight;
  }

  if (y + 132 > pageHeight - 60) {
    doc.addPage();
    y = 52;
  } else {
    y += 18;
  }

  const summaryX = tableX + 300;
  const summaryValueX = right - 70;
  doc.moveTo(summaryX, y).lineTo(right, y).lineWidth(0.8).strokeColor('#94A3B8').stroke();
  y += 17;
  const addSummaryRow = (label, amount, color = '#475569', bold = false) => {
    doc.fillColor(color).font(bold ? 'Helvetica-Bold' : 'Helvetica').fontSize(bold ? 10 : 8.5);
    doc.text(label, summaryX + 8, y, { width: 125 });
    doc.text(amount === 'FREE' ? amount : formatAmount(amount), summaryValueX, y, {
      width: right - summaryValueX,
      align: 'right',
    });
    y += bold ? 24 : 17;
  };

  addSummaryRow('Subtotal', order.subtotal);
  if (Number(order.discountAmount) > 0) {
    addSummaryRow(`Discount${order.couponCode ? ` (${order.couponCode})` : ''}`, -Number(order.discountAmount), '#15803D');
  }
  addSummaryRow('Shipping', Number(order.shippingCharge) === 0 ? 'FREE' : order.shippingCharge);
  doc.roundedRect(summaryX, y - 4, right - summaryX, 28, 4).fill('#ECFDF5');
  addSummaryRow(order.paymentStatus === 'Paid' ? 'TOTAL PAID' : 'TOTAL DUE', order.totalAmount, '#14532D', true);

  const footerY = Math.min(y + 28, pageHeight - 52);
  doc.moveTo(left, footerY - 12).lineTo(right, footerY - 12).lineWidth(0.6).strokeColor('#CBD5E1').stroke();
  doc.fillColor('#64748B').font('Helvetica').fontSize(8);
  doc.text(`Thank you for shopping with ${storeName}.`, left, footerY, { width: 260 });
  doc.text([supportEmail, supportPhone].filter(Boolean).join('  ·  '), 310, footerY, {
    width: right - 310,
    align: 'right',
  });

  doc.end();
}
