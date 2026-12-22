// backend/src/controllers/contactController.js
import Contact from '../models/Contact.js'
import { sendEmail } from '../services/emailService.js'

export const submitContact = async (req, res) => {
  try {
    const { name, email, phone, subject, message } = req.body

    if (!name || !email || !subject || !message) {
      return res.status(400).json({
        success: false,
        message: 'Please provide name, email, subject and message',
      })
    }

    const contact = new Contact({
      name,
      email,
      phone,
      subject,
      message,
    })

    await contact.save()

    // Send auto-reply to user
    try {
      await sendEmail({
        to: email,
        subject: `Thank you for contacting OpenWholesale - ${subject}`,
        html: `
          <!DOCTYPE html>
          <html>
          <head>
            <meta charset="UTF-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
            <title>Thank You</title>
            <style>
              body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; margin: 0; padding: 0; }
              .container { max-width: 600px; margin: 0 auto; padding: 20px; background: #ffffff; }
              .header { background: linear-gradient(135deg, #1a1a2e 0%, #16213e 100%); padding: 30px 20px; text-align: center; border-radius: 10px 10px 0 0; }
              .header h1 { color: #F97316; margin: 0; font-size: 28px; }
              .header p { color: #e5e5e5; margin: 5px 0 0; font-size: 14px; }
              .content { padding: 30px 20px; background: #f8f9fa; border-radius: 0 0 10px 10px; }
              .message-box { background: white; padding: 15px; border-radius: 8px; margin: 15px 0; border-left: 4px solid #F97316; }
              .contact-info { background: #fff7ed; padding: 15px; border-radius: 8px; margin: 15px 0; text-align: center; }
              .contact-info a { color: #F97316; text-decoration: none; }
              .footer { text-align: center; padding: 20px; font-size: 12px; color: #888; border-top: 1px solid #eee; margin-top: 20px; }
            </style>
          </head>
          <body>
            <div class="container">
              <div class="header">
                <h1>🏪 OpenWholesale</h1>
                <p>Your Trusted Wholesale Grocery Partner</p>
              </div>
              <div class="content">
                <h2>Thank You, ${name}!</h2>
                <p>We have received your message and our team will get back to you within 24 hours.</p>
                
                <div class="message-box">
                  <p><strong>Your Message:</strong></p>
                  <p style="color: #555;">${message}</p>
                </div>
                
                <p>Here's what you can do while you wait:</p>
                <ul>
                  <li>🛒 <a href="${process.env.FRONTEND_URL || 'http://localhost:5173'}/shop">Browse our products</a></li>
                  <li>📦 Check out our <a href="${process.env.FRONTEND_URL || 'http://localhost:5173'}/shop?sort=discount">bulk deals</a></li>
                </ul>
                
                <div class="contact-info">
                  <p style="margin: 0; font-weight: bold;">📞 Need Immediate Assistance?</p>
                  <p style="margin: 5px 0;">
                    Phone: not configured
                  </p>
                </div>
                
                <p>Best regards,<br><strong>OpenWholesale Team</strong></p>
              </div>
              <div class="footer">
                <p>© ${new Date().getFullYear()} OpenWholesale. All rights reserved.</p>
                <p>Demo store — address not configured</p>
              </div>
            </div>
          </body>
          </html>
        `,
        text: `
          Thank you for contacting OpenWholesale!
          
          We have received your message and our team will get back to you within 24 hours.
          
          Your Message:
          ${message}
          
          Best regards,
          OpenWholesale Team
          
          Contact: not configured
          Email: ${process.env.SMTP_USER || 'support@example.invalid'}
        `
      })
    } catch (emailError) {
      console.error('Auto-reply email failed:', emailError)
    }

    res.status(201).json({
      success: true,
      message: 'Message sent successfully! You will receive a confirmation email shortly.',
      data: contact,
    })
  } catch (error) {
    console.error('Contact submission error:', error)
    res.status(500).json({
      success: false,
      message: 'Failed to send message. Please try again.',
    })
  }
}

// Get all contact messages (Admin only)
export const getContacts = async (req, res) => {
  try {
    const { status, page = 1, limit = 20 } = req.query

    const filter = {}
    if (status) filter.status = status

    const skip = (parseInt(page) - 1) * parseInt(limit)

    const contacts = await Contact.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit))

    const total = await Contact.countDocuments(filter)

    res.json({
      success: true,
      data: contacts,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / parseInt(limit)),
      },
    })
  } catch (error) {
    console.error('Error fetching contacts:', error)
    res.status(500).json({
      success: false,
      message: 'Failed to fetch contacts',
    })
  }
}

// Get single contact message (Admin only)
export const getContactById = async (req, res) => {
  try {
    const contact = await Contact.findById(req.params.id)

    if (!contact) {
      return res.status(404).json({
        success: false,
        message: 'Contact message not found',
      })
    }

    // Mark as read
    if (!contact.isRead) {
      contact.isRead = true
      await contact.save()
    }

    res.json({
      success: true,
      data: contact,
    })
  } catch (error) {
    console.error('Error fetching contact:', error)
    res.status(500).json({
      success: false,
      message: 'Failed to fetch contact',
    })
  }
}

// Update contact status (Admin only)
export const updateContactStatus = async (req, res) => {
  try {
    const { status, adminNotes } = req.body
    const contact = await Contact.findById(req.params.id)

    if (!contact) {
      return res.status(404).json({
        success: false,
        message: 'Contact message not found',
      })
    }

    if (status) {
      contact.status = status
      if (status === 'replied') {
        contact.repliedAt = new Date()
      }
    }

    if (adminNotes !== undefined) {
      contact.adminNotes = adminNotes
    }

    await contact.save()

    res.json({
      success: true,
      message: 'Contact updated successfully',
      data: contact,
    })
  } catch (error) {
    console.error('Error updating contact:', error)
    res.status(500).json({
      success: false,
      message: 'Failed to update contact',
    })
  }
}

// Reply to contact message (Admin only)
export const replyToContact = async (req, res) => {
  try {
    const { id } = req.params
    const { replyMessage, subject } = req.body

    if (!replyMessage) {
      return res.status(400).json({
        success: false,
        message: 'Reply message is required',
      })
    }

    const contact = await Contact.findById(id)
    if (!contact) {
      return res.status(404).json({
        success: false,
        message: 'Contact message not found',
      })
    }

    // Send reply email to customer
    await sendEmail({
      to: contact.email,
      subject: subject || `Re: ${contact.subject}`,
      html: `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="UTF-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>Re: ${contact.subject}</title>
          <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; margin: 0; padding: 0; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; background: #ffffff; }
            .header { background: linear-gradient(135deg, #1a1a2e 0%, #16213e 100%); padding: 30px 20px; text-align: center; border-radius: 10px 10px 0 0; }
            .header h1 { color: #F97316; margin: 0; font-size: 28px; }
            .header p { color: #e5e5e5; margin: 5px 0 0; font-size: 14px; }
            .content { padding: 30px 20px; background: #f8f9fa; border-radius: 0 0 10px 10px; }
            .reply-box { background: white; padding: 20px; border-radius: 8px; margin: 15px 0; border-left: 4px solid #22c55e; }
            .original-message { background: #f0f0f0; padding: 15px; border-radius: 8px; margin: 15px 0; border-left: 4px solid #F97316; font-size: 14px; color: #555; }
            .contact-info { background: #fff7ed; padding: 15px; border-radius: 8px; margin: 15px 0; text-align: center; }
            .contact-info a { color: #F97316; text-decoration: none; }
            .footer { text-align: center; padding: 20px; font-size: 12px; color: #888; border-top: 1px solid #eee; margin-top: 20px; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>🏪 OpenWholesale</h1>
              <p>Your Trusted Wholesale Grocery Partner</p>
            </div>
            <div class="content">
              <h2>Hello ${contact.name}!</h2>
              <p>Thank you for reaching out to OpenWholesale.</p>
              
              <div class="reply-box">
                <p><strong>📧 Our Response:</strong></p>
                <p style="color: #1a1a2e; font-size: 15px; white-space: pre-wrap;">${replyMessage}</p>
              </div>
              
              <div class="original-message">
                <p><strong>Your Original Message:</strong></p>
                <p style="font-style: italic;">"${contact.message}"</p>
              </div>
              
              <div class="contact-info">
                <p style="margin: 0; font-weight: bold;">📞 Need More Help?</p>
                <p style="margin: 5px 0;">
                  Phone: not configured | 
                  Email: <a href="mailto:${process.env.SMTP_USER || 'support@example.invalid'}">${process.env.SMTP_USER || 'support@example.invalid'}</a>
                </p>
              </div>
              
              <p>Best regards,<br><strong>OpenWholesale Team</strong></p>
            </div>
            <div class="footer">
              <p>© ${new Date().getFullYear()} OpenWholesale. All rights reserved.</p>
              <p>Demo store — address not configured</p>
            </div>
          </div>
        </body>
        </html>
      `,
      text: `
        Hello ${contact.name},

        Thank you for reaching out to OpenWholesale.

        Our Response:
        ${replyMessage}

        Your Original Message:
        "${contact.message}"

        Best regards,
        OpenWholesale Team

        Contact: not configured
        Email: ${process.env.SMTP_USER || 'support@example.invalid'}
        Address: Demo store — address not configured
      `
    })

    // Update contact status
    contact.status = 'replied'
    contact.repliedAt = new Date()
    await contact.save()

    res.json({
      success: true,
      message: 'Reply sent successfully to customer',
      data: contact,
    })
  } catch (error) {
    console.error('Error sending reply:', error)
    res.status(500).json({
      success: false,
      message: 'Failed to send reply. Please try again.',
    })
  }
}

// Delete contact message (Admin only)
export const deleteContact = async (req, res) => {
  try {
    const contact = await Contact.findById(req.params.id)

    if (!contact) {
      return res.status(404).json({
        success: false,
        message: 'Contact message not found',
      })
    }

    await contact.deleteOne()

    res.json({
      success: true,
      message: 'Contact message deleted successfully',
    })
  } catch (error) {
    console.error('Error deleting contact:', error)
    res.status(500).json({
      success: false,
      message: 'Failed to delete contact',
    })
  }
}

// Bulk update contact status (Admin only)
export const bulkUpdateContactStatus = async (req, res) => {
  try {
    const { contactIds, status } = req.body

    if (!contactIds || !Array.isArray(contactIds) || contactIds.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Please provide contact IDs',
      })
    }

    await Contact.updateMany(
      { _id: { $in: contactIds } },
      { status, isRead: true }
    )

    res.json({
      success: true,
      message: `Updated ${contactIds.length} contacts`,
    })
  } catch (error) {
    console.error('Error bulk updating contacts:', error)
    res.status(500).json({
      success: false,
      message: 'Failed to update contacts',
    })
  }
}