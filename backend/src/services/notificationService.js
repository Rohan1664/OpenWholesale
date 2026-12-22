// Notification service - can be extended for push notifications, SMS, etc.

export const sendNotification = async ({ userId, title, message, type, data }) => {
  try {
    // TODO: Implement actual notification logic (push, in-app, SMS, etc.)
    console.log('Notification sent:', {
      userId,
      title,
      message,
      type,
      data,
      timestamp: new Date()
    });

    return {
      success: true,
      message: 'Notification sent'
    };
  } catch (error) {
    console.error('Error sending notification:', error);
    throw error;
  }
};

export const sendOrderStatusNotification = async (order, user) => {
  const notifications = {
    placed: {
      title: 'Order Placed',
      message: `Your order ${order.orderNumber} has been placed successfully.`
    },
    confirmed: {
      title: 'Order Confirmed',
      message: `Your order ${order.orderNumber} has been confirmed.`
    },
    packed: {
      title: 'Order Packed',
      message: `Your order ${order.orderNumber} has been packed and ready for delivery.`
    },
    assigned: {
      title: 'Delivery Partner Assigned',
      message: `A delivery partner has been assigned to your order ${order.orderNumber}.`
    },
    picked_up: {
      title: 'Order Picked Up',
      message: `Your order ${order.orderNumber} has been picked up for delivery.`
    },
    out_for_delivery: {
      title: 'Out for Delivery',
      message: `Your order ${order.orderNumber} is out for delivery.`
    },
    delivered: {
      title: 'Order Delivered',
      message: `Your order ${order.orderNumber} has been delivered successfully.`
    },
    cancelled: {
      title: 'Order Cancelled',
      message: `Your order ${order.orderNumber} has been cancelled.`
    }
  };

  const notification = notifications[order.orderStatus];
  if (notification) {
    await sendNotification({
      userId: user._id,
      title: notification.title,
      message: notification.message,
      type: 'order_status',
      data: { orderId: order._id, orderNumber: order.orderNumber, status: order.orderStatus }
    });
  }
};

export const sendPaymentNotification = async (payment, order, user) => {
  await sendNotification({
    userId: user._id,
    title: 'Payment Received',
    message: `Payment of ₹${payment.amount} received for order ${order.orderNumber}.`,
    type: 'payment',
    data: { paymentId: payment._id, orderId: order._id }
  });
};