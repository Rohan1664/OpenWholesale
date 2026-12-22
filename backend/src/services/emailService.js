import nodemailer from 'nodemailer';

const createTransporter = () => {
  return nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: process.env.SMTP_PORT,
    secure: process.env.SMTP_PORT === 465,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS
    }
  });
};

export const sendEmail = async ({ to, subject, html, text }) => {
  try {
    const transporter = createTransporter();

    const mailOptions = {
      from: process.env.SMTP_FROM,
      to,
      subject,
      html,
      text
    };

    const info = await transporter.sendMail(mailOptions);
    console.log('Email sent:', info.messageId);
    return info;
  } catch (error) {
    console.error('Error sending email:', error);
    throw error;
  }
};

export const sendWelcomeEmail = async (user) => {
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
      <h1 style="color: #F97316;">Welcome to OpenWholesale!</h1>
      <p>Dear ${user.name},</p>
      <p>Welcome to OpenWholesale - Your trusted wholesale grocery marketplace.</p>
      <p>Start shopping for your business today and enjoy:</p>
      <ul>
        <li>Best wholesale prices</li>
        <li>Bulk discounts</li>
        <li>Fast & reliable delivery</li>
        <li>Secure payments</li>
      </ul>
      <p>If you have any questions, feel free to contact our support team.</p>
      <p>Best regards,<br>OpenWholesale Team</p>
    </div>
  `;

  await sendEmail({
    to: user.email,
    subject: 'Welcome to OpenWholesale',
    html
  });
};

export const sendOrderConfirmationEmail = async (order, user) => {
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
      <h1 style="color: #F97316;">Order Confirmation</h1>
      <p>Dear ${user.name},</p>
      <p>Your order has been placed successfully!</p>
      <h3>Order Details:</h3>
      <p>Order Number: ${order.orderNumber}</p>
      <p>Total Amount: ₹${order.totalAmount}</p>
      <p>Payment Method: ${order.paymentMethod.toUpperCase()}</p>
      <p>Delivery Address: ${order.shippingAddress.addressLine1}, ${order.shippingAddress.city}</p>
      
      <h3>Items:</h3>
      <table style="width: 100%; border-collapse: collapse;">
        <thead>
          <tr style="background-color: #FFF7ED;">
            <th style="padding: 8px; text-align: left;">Product</th>
            <th style="padding: 8px; text-align: center;">Quantity</th>
            <th style="padding: 8px; text-align: right;">Price</th>
          </tr>
        </thead>
        <tbody>
          ${order.items.map(item => `
            <tr>
              <td style="padding: 8px;">${item.name}</td>
              <td style="padding: 8px; text-align: center;">${item.quantity} ${item.unit}</td>
              <td style="padding: 8px; text-align: right;">₹${item.totalPrice}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>
      
      <p>Thank you for shopping with OpenWholesale!</p>
      <p>Best regards,<br>OpenWholesale Team</p>
    </div>
  `;

  await sendEmail({
    to: user.email,
    subject: `Order Confirmation - ${order.orderNumber}`,
    html
  });
};

export const sendPaymentReminderEmail = async (order, user) => {
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
      <h1 style="color: #F97316;">Payment Reminder</h1>
      <p>Dear ${user.name},</p>
      <p>This is a reminder that you have an outstanding payment for your order.</p>
      <h3>Payment Details:</h3>
      <p>Order Number: ${order.orderNumber}</p>
      <p>Total Amount: ₹${order.totalAmount}</p>
      <p>Paid Amount: ₹${order.paidAmount}</p>
      <p>Remaining Amount: ₹${order.remainingAmount}</p>
      <p>Due Date: ${order.paymentDueDate ? new Date(order.paymentDueDate).toLocaleDateString() : 'N/A'}</p>
      
      <p>Please complete your payment at the earliest to avoid any inconvenience.</p>
      <p>You can pay using UPI or Cash at our store.</p>
      
      <p>Best regards,<br>OpenWholesale Team</p>
    </div>
  `;

  await sendEmail({
    to: user.email,
    subject: `Payment Reminder - ${order.orderNumber}`,
    html
  });
};