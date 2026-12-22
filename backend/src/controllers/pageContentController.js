import asyncHandler from 'express-async-handler';
import PageContent from '../models/PageContent.js';

// Default content dictionaries for each page
const defaultPageContents = {
  home: {
    heroBadge: 'Your Trusted Wholesale Partner',
    heroTitle: 'Wholesale Grocery Shopping',
    heroHighlight: 'Simplified',
    heroSubtitle:
      'Access thousands of quality grocery products at wholesale prices. Bulk ordering made simple for businesses.',
    stats: [
      { value: 'Demo', label: 'Happy Businesses' },
      { value: 'Demo', label: 'Trusted Products' },
      { value: 'Demo', label: 'Products Available' },
      { value: 'Demo area', label: 'Delivery Network' },
      { value: 'Demo', label: 'Customer Support' },
    ],
    features: [
      {
        title: 'Best Wholesale Prices',
        description: 'Competitive prices for every business',
      },
      {
        title: 'Bulk Discounts',
        description: 'Save more when you order more',
      },
      {
        title: 'Fast Delivery',
        description: 'Reliable delivery to your doorstep',
      },
      {
        title: 'Secure Payments',
        description: 'Safe and trusted payment options',
      },
      {
        title: 'Easy Returns',
        description: 'Simple support when you need it',
      },
    ],
  },
  about: {
    heroBadge: 'About Us',
    heroTitle: 'Your Trusted Wholesale Partner',
    heroSubtitle:
      'OpenWholesale is an educational wholesale grocery platform demonstrating product catalogs, ordering, inventory and delivery workflows.',
    storyTitle: 'Building a Wholesale Revolution',
    storyParagraphs: [
      'OpenWholesale is designed as a contribution project for exploring wholesale commerce workflows.',
      'This educational project demonstrates wholesale ordering and business management workflows.',
      'Our success is measured by the success of our customers. We believe in building long-term relationships based on trust, quality, and value.',
    ],
    coreValues: [
      {
        title: 'Customer First',
        description: "Every decision we make starts with our customers' success",
      },
      {
        title: 'Quality Commitment',
        description: 'Rigorous quality checks on every product we source',
      },
      {
        title: 'Transparent Pricing',
        description: 'Clear, competitive pricing with no hidden costs',
      },
      {
        title: 'Configurable service area',
        description: 'Service coverage can be configured for a demo store',
      },
    ],
    stats: [
      { value: 'Demo', label: 'Happy Businesses' },
      { value: 'Demo', label: 'Trusted Brands' },
      { value: 'Demo', label: 'Products Available' },
      { value: 'Demo area', label: 'Delivery Network' },
      { value: 'Demo', label: 'Customer Support' },
    ],
    whyChooseUs: [
      {
        title: 'Best Wholesale Prices',
        description: 'Competitive pricing for businesses of all sizes',
      },
      {
        title: 'Quality Assured',
        description: 'Every product goes through rigorous quality checks',
      },
      {
        title: 'Reliable Delivery',
        description: 'Delivery management and tracking workflows',
      },
      {
        title: 'Easy Returns',
        description: 'Hassle-free returns and replacements',
      },
      {
        title: 'Dedicated Support',
        description: 'Configurable support information',
      },
      {
        title: 'Bulk Discounts',
        description: 'Save more when you order in bulk quantities',
      },
    ],
  },
  contact: {
    heroBadge: 'Get in Touch',
    heroTitle: "Let's Connect",
    heroSubtitle:
      "Have questions about our products, pricing, or services? We're here to help. Reach out to our team and we'll get back to you promptly.",
    companyName: 'OpenWholesale',
    tagline: 'A demo wholesale grocery marketplace',
    addressLines: [
      'OpenWholesale',
      'Demo address — not configured',
      'Demo service area',
      'India',
    ],
    contactPersons: [
      { name: 'Support Team', phone: '' },
      { name: 'Sales Team', phone: '' },
    ],
    whatsappNumber: '',
    whatsappLabel: 'Sales Team',
    email: 'support@example.invalid',
    businessHours: [
      'Monday - Saturday: 9:00 AM - 8:00 PM',
      'Sunday: 10:00 AM - 6:00 PM',
      'Demo support hours',
    ],
    supportAvgResponse: 'Not configured',
  },
  terms: {
    title: 'Terms & Conditions',
    subtitle: 'Please read our terms and conditions carefully before placing orders.',
    sections: [
      {
        id: 'terms',
        title: 'Terms & Conditions',
        description:
          'By using the OpenWholesale website, the customer agrees to these terms and conditions.',
        items: [
          'Information and prices displayed on the website are subject to change from time to time.',
          'Orders will be confirmed subject to stock availability and verification of the final price.',
          'The name, mobile number, and delivery address provided by the customer must be accurate.',
          'The customer is responsible for the accuracy of information regarding their order and payment.',
          'In the event that a product becomes unavailable, OpenWholesale may fulfill or cancel the order based on available stock.',
          'Orders or credit facilities may be suspended if incorrect information is provided or payment terms are not adhered to.',
          'Misuse, illegal use, or fraudulent use of the website is not permitted.',
          'Efforts will be made to resolve any disputes through mutual discussion.',
        ],
      },
      {
        id: 'product-order',
        title: 'Product & Order Policy',
        description: '',
        items: [
          'The demo platform supports configurable B2B grocery product categories.',
          'Minimum Order Value: ₹1,000',
          'Prices displayed on the website are based on wholesale/B2B pricing and are subject to change due to stock availability, supplier pricing, market conditions, or other factors.',
          'Orders will be confirmed subject to stock availability and verification of applicable prices.',
          'If a product is out of stock, OpenWholesale may inform the customer about available options.',
          'Billing will be conducted in accordance with applicable laws and OpenWholesale\' actual tax/registration status.',
          'OpenWholesale shall not be held liable if the customer provides incorrect GST or billing information.',
        ],
      },
      {
        id: 'shipping',
        title: 'Shipping & Delivery Policy',
        description: '',
        items: [
          'OpenWholesale currently provides delivery for B2B orders in the configured service area.',
          'Minimum order value: ₹1,000',
          'Estimated delivery time: Approximately 48 hours after order confirmation',
          'Delivery charges may apply depending on the order and delivery location.',
          'Delivery is subject to stock availability and local conditions.',
          'Deliveries may be delayed due to rain, traffic, natural disasters, vehicle-related issues, law and order situations, or other unforeseen circumstances.',
          'The customer should inspect the product and quantity at the time of delivery and immediately report any apparent issues.',
        ],
      },
      {
        id: 'returns',
        title: 'Return & Refund Policy',
        description: '',
        items: [
          'If a customer receives an incorrect, damaged, or expired product, they must lodge a complaint within 24 hours of delivery.',
          'It may be necessary to provide photographs or videos of the product along with order details when filing the complaint.',
          'Upon verification and validation of the complaint, OpenWholesale may, at its discretion: replace the product, adjust the relevant amount in the customer\'s account, or issue a refund.',
          'Returns of products delivered in good condition will generally not be accepted unless authorized by OpenWholesale.',
          'Returns or refunds cannot be accepted if the product is damaged due to improper storage, misuse, or actions attributable to the customer.',
        ],
      },
      {
        id: 'cancellation',
        title: 'Cancellation Policy',
        description: '',
        items: [
          'Customers may contact OpenWholesale to cancel an order before it is dispatched.',
          'Order cancellations are generally not accepted after dispatch.',
          'If a cancellation is accepted under special circumstances, the decision will be made by OpenWholesale based on the order status and relevant factors.',
          'If the order has already been delivered, the Return & Refund Policy will apply instead of the cancellation policy.',
        ],
      },
      {
        id: 'payment',
        title: 'Payment & Credit Policy',
        description:
          'OpenWholesale may offer the following payment methods to customers, subject to availability:',
        items: [
          'Cash',
          'COD (Cash on Delivery)',
          'UPI',
          'Bank Transfer',
        ],
      },
    ],
  },
  privacy: {
    title: 'Privacy Policy',
    subtitle: "We respect your privacy and are committed to protecting your personal data.",
    sections: [
      {
        id: 'introduction',
        title: 'Introduction',
        description:
          'OpenWholesale ("we", "our") respects the privacy and security of its customers\' personal information. This Privacy Policy explains how we collect, use, store, and protect your personal information when you use our website and services.',
        items: [],
      },
      {
        id: 'information-collect',
        title: 'Information We Collect',
        description:
          'We may collect the following information through the website/orders:',
        items: [
          'Customer name',
          'Mobile number',
          'Email address',
          'Delivery/billing address',
          'GST details, if provided by the customer',
          'Order and purchase details',
          'Necessary payment-related information',
        ],
      },
      {
        id: 'how-we-use',
        title: 'How We Use Your Information',
        description: 'This information is used to:',
        items: [
          'Process orders',
          'Facilitate delivery',
          'Contact the customer',
          'Maintain billing records',
          'Provide customer service',
        ],
      },
      {
        id: 'data-protection',
        title: 'Data Protection',
        description:
          'We will not sell or share the customer\'s personal information with unauthorized individuals, except:',
        items: [
          'Where legally required',
          'When necessary to engage service providers to complete the order',
          'For payment processing',
          'For delivery services',
        ],
      },
      {
        id: 'your-rights',
        title: 'Your Rights',
        description: 'Customers may contact OpenWholesale to:',
        items: [
          'Correct or update their information',
          'Request information about stored data',
          'Withdraw consent for data collection',
        ],
      },
      {
        id: 'contact',
        title: 'Contact Us',
        description:
          'If you have any questions about this Privacy Policy or wish to correct or update your information, please contact us:',
        items: [
          'Phone: Not configured',
          'Email: support@example.invalid',
        ],
      },
    ],
  },
  stats: {
    stats: [
      { value: 'Demo', label: 'Happy Businesses' },
      { value: 'Demo', label: 'Trusted Brands' },
      { value: 'Demo', label: 'Products Available' },
      { value: 'Demo area', label: 'Delivery Network' },
      { value: 'Demo', label: 'Customer Support' },
    ],
  },
};

// @desc    Get all page contents
// @route   GET /api/page-content
// @access  Public
export const getAllPageContents = asyncHandler(async (req, res) => {
  const records = await PageContent.find({});
  const result = { ...defaultPageContents };

  records.forEach((record) => {
    if (record.pageKey && record.content) {
      result[record.pageKey] = {
        ...defaultPageContents[record.pageKey],
        ...record.content,
      };
    }
  });

  // Ensure shared stats take precedence across both home and about
  const sharedStats =
    result.stats?.stats?.length > 0
      ? result.stats.stats
      : result.home?.stats?.length > 0
      ? result.home.stats
      : defaultPageContents.stats.stats;

  result.stats = { stats: sharedStats };
  result.home = { ...result.home, stats: sharedStats };
  result.about = { ...result.about, stats: sharedStats };

  res.json({
    success: true,
    data: result,
  });
});

// @desc    Get content for a specific page
// @route   GET /api/page-content/:pageKey
// @access  Public
export const getPageContent = asyncHandler(async (req, res) => {
  const { pageKey } = req.params;
  const validKeys = ['home', 'about', 'contact', 'terms', 'privacy', 'stats'];

  if (!validKeys.includes(pageKey)) {
    res.status(400);
    throw new Error(`Invalid page key: ${pageKey}. Must be one of ${validKeys.join(', ')}`);
  }

  const record = await PageContent.findOne({ pageKey });
  let content = record?.content
    ? { ...defaultPageContents[pageKey], ...record.content }
    : defaultPageContents[pageKey] || {};

  // If requesting home or about or stats, sync with shared stats record
  if (pageKey === 'home' || pageKey === 'about' || pageKey === 'stats') {
    const statsRecord = await PageContent.findOne({ pageKey: 'stats' });
    if (statsRecord?.content?.stats?.length > 0) {
      if (pageKey === 'stats') {
        content = { stats: statsRecord.content.stats };
      } else {
        content = { ...content, stats: statsRecord.content.stats };
      }
    }
  }

  res.json({
    success: true,
    data: {
      pageKey,
      title: record?.title || pageKey,
      content,
      updatedAt: record?.updatedAt || null,
    },
  });
});

// @desc    Update/upsert content for a specific page
// @route   PUT /api/page-content/:pageKey
// @access  Private/Admin
export const updatePageContent = asyncHandler(async (req, res) => {
  const { pageKey } = req.params;
  const validKeys = ['home', 'about', 'contact', 'terms', 'privacy', 'stats'];

  if (!validKeys.includes(pageKey)) {
    res.status(400);
    throw new Error(`Invalid page key: ${pageKey}. Must be one of ${validKeys.join(', ')}`);
  }

  const { title, content } = req.body;

  if (!content || typeof content !== 'object') {
    res.status(400);
    throw new Error('Content must be a valid JSON object');
  }

  const updated = await PageContent.findOneAndUpdate(
    { pageKey },
    {
      pageKey,
      title: title || pageKey,
      content,
      updatedBy: req.user?._id || null,
    },
    { new: true, upsert: true, setDefaultsOnInsert: true }
  );

  // If updating stats, also update home and about DB records
  if (pageKey === 'stats' && Array.isArray(content.stats)) {
    await PageContent.updateOne(
      { pageKey: 'home' },
      { $set: { 'content.stats': content.stats } },
      { upsert: true }
    );
    await PageContent.updateOne(
      { pageKey: 'about' },
      { $set: { 'content.stats': content.stats } },
      { upsert: true }
    );
  }

  res.json({
    success: true,
    message: `${pageKey.charAt(0).toUpperCase() + pageKey.slice(1)} content updated successfully`,
    data: updated,
  });
});
