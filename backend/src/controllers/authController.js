import asyncHandler from 'express-async-handler';
import User from '../models/User.js';
import { generateToken } from '../utils/generateToken.js';
import crypto from 'crypto';
import nodemailer from 'nodemailer';

const sendEmail = async ({ to, subject, text, html }) => {
  const host = process.env.SMTP_HOST;
  const user = process.env.SMTP_USER;
  const password = process.env.SMTP_PASS;
  const port = Number(process.env.SMTP_PORT);
  if (!host || !user || !password) return false;
  const transporter = nodemailer.createTransport({
    host,
    port,
    secure: String(process.env.SMTP_SECURE || 'false') === 'true',
    auth: { user, pass: password }
  });
  await transporter.sendMail({ from: process.env.SMTP_FROM || user, to, subject, text, html });
  return true;
};

// @desc    Register user
// @route   POST /api/auth/register
// @access  Public
export const register = asyncHandler(async (req, res) => {
  const { shopName, ownerName, name, email, phone, password, contactPerson } = req.body;
  const owner=String(ownerName||name||'').trim(),shop=String(shopName||'').trim(),contact=String(contactPerson||'').trim();
  if(!shop||!owner||!phone||!email||!contact||!password){res.status(400);throw new Error('Shop name, owner name, mobile number, email, contact person and password are required');}
  if(await User.findOne({$or:[{email:String(email).toLowerCase()},{phone:String(phone).trim()}]})){res.status(400);throw new Error('User already exists with this email or phone');}
  const user=await User.create({name:owner,ownerName:owner,shopName:shop,email,phone,password,contactPersons:[{name:contact}],role:'customer'});
  const verificationToken=crypto.randomBytes(20).toString('hex');user.emailVerificationToken=crypto.createHash('sha256').update(verificationToken).digest('hex');user.emailVerificationExpires=Date.now()+24*60*60*1000;await user.save();
  await sendEmail({to:user.email,subject:'Verify your OpenWholesale account',text:`Verify your account using this link: ${process.env.API_PUBLIC_URL || `http://localhost:${process.env.PORT || 5000}`}/api/auth/verify/${verificationToken}`,html:`<p>Verify your OpenWholesale account.</p><p><a href="${process.env.API_PUBLIC_URL || `http://localhost:${process.env.PORT || 5000}`}/api/auth/verify/${verificationToken}">Verify email</a></p>`});
  res.status(201).json({success:true,data:{_id:user._id,name:user.name,ownerName:user.ownerName,shopName:user.shopName,email:user.email,phone:user.phone,contactPersons:user.contactPersons,isUrban:user.isUrban,role:user.role,token:generateToken(user._id,user.role)}});
});

// @desc    Login user
// @route   POST /api/auth/login
// @access  Public
export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  // Validate email & password
  if (!email || !password) {
    res.status(400);
    throw new Error('Please provide email and password');
  }

  // Check for user
  const user = await User.findOne({ email }).select('+password');

  if (!user) {
    res.status(401);
    throw new Error('Invalid credentials');
  }

  // Check if user is active
  if (!user.isActive) {
    res.status(401);
    throw new Error('Account is deactivated. Contact support.');
  }

  // Check password
  const isPasswordMatch = await user.matchPassword(password);

  if (!isPasswordMatch) {
    res.status(401);
    throw new Error('Invalid credentials');
  }

  // Update last login
  user.lastLogin = new Date();
  await user.save();

  res.json({
    success: true,
    data: {
      _id: user._id,
      name: user.name,
      ownerName: user.ownerName,
      shopName: user.shopName,
      email: user.email,
      phone: user.phone,
      role: user.role,
      avatar: user.avatar,
      outstandingBalance: user.outstandingBalance,
      isUrban: user.isUrban,
      token: generateToken(user._id, user.role)
    }
  });
});

// @desc    Get current logged in user
// @route   GET /api/auth/me
// @access  Private
export const getMe = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user.id)
    .populate('addresses')
    .populate('wishlist');

  res.json({
    success: true,
    data: user
  });
});

// @desc    Logout user / clear cookie
// @route   POST /api/auth/logout
// @access  Private
export const logout = asyncHandler(async (req, res) => {
  res.json({
    success: true,
    message: 'Logged out successfully'
  });
});

// @desc    Forgot password
// @route   POST /api/auth/forgotpassword
// @access  Public
export const forgotPassword = asyncHandler(async (req, res) => {
  const user = await User.findOne({ email: req.body.email });

  if (!user) {
    res.status(404);
    throw new Error('User not found with this email');
  }

  // Get reset token
  const resetToken = crypto.randomBytes(20).toString('hex');

  // Hash token
  user.passwordResetToken = crypto
    .createHash('sha256')
    .update(resetToken)
    .digest('hex');

  // Set expire
  user.passwordResetExpires = Date.now() + 30 * 60 * 1000; // 30 minutes

  await user.save();

  const resetUrl = `${process.env.CLIENT_URL || 'http://localhost:5173'}/reset-password/${resetToken}`;
  await sendEmail({
    to: user.email,
    subject: 'Reset your OpenWholesale password',
    text: `Reset your password using: ${resetUrl}`,
    html: `<p>Reset your password:</p><p><a href="${resetUrl}">Reset password</a></p>`
  });

  res.json({
    success: true,
    message: (process.env.SMTP_USER || process.env.SMTP_USER) ? 'Password reset email sent' : 'Password reset token generated. Configure SMTP to send email.'
  });
});



// @desc Send OTP for password reset
// @route POST /api/auth/reset-otp/send
// @access Public
export const sendResetOtp = asyncHandler(async (req, res) => {
  const identifier = String(req.body.identifier || req.body.email || req.body.phone || '').trim();
  if (!identifier) { res.status(400); throw new Error('Email or mobile number is required'); }

  const lookup = identifier.includes('@')
    ? { email: identifier.toLowerCase() }
    : { phone: identifier };
  const user = await User.findOne(lookup);
  if (!user) { res.status(404); throw new Error('User not found'); }

  const otp = String(crypto.randomInt(100000, 1000000));
  user.passwordResetOtp = crypto.createHash('sha256').update(otp).digest('hex');
  user.passwordResetOtpExpires = Date.now() + 10 * 60 * 1000;
  await user.save();

  const emailSent = await sendEmail({
    to: user.email,
    subject: 'OpenWholesale password reset OTP',
    text: `Your password reset OTP is ${otp}. It expires in 10 minutes.`,
    html: `<p>Your password reset OTP is <strong>${otp}</strong>.</p><p>This OTP expires in 10 minutes.</p>`
  });

  res.json({
    success: true,
    message: emailSent ? 'OTP sent to your registered email' : 'OTP generated. Configure SMTP to deliver it by email.',
    otp: process.env.NODE_ENV === 'production' ? undefined : otp
  });
});

// @desc Verify OTP and update password
// @route POST /api/auth/reset-otp/verify
// @access Public
export const resetPasswordWithOtp = asyncHandler(async (req, res) => {
  const identifier = String(req.body.identifier || req.body.email || req.body.phone || '').trim();
  const otp = String(req.body.otp || '').trim();
  const password = String(req.body.password || '');
  if (!identifier || !otp || !password) { res.status(400); throw new Error('Email/mobile, OTP and new password are required'); }
  if (password.length < 6) { res.status(400); throw new Error('Password must be at least 6 characters'); }

  const lookup = identifier.includes('@')
    ? { email: identifier.toLowerCase() }
    : { phone: identifier };
  const user = await User.findOne(lookup);
  if (!user) { res.status(404); throw new Error('User not found'); }

  const hash = crypto.createHash('sha256').update(otp).digest('hex');
  if (!user.passwordResetOtp || user.passwordResetOtp !== hash || !user.passwordResetOtpExpires || user.passwordResetOtpExpires < Date.now()) {
    res.status(400); throw new Error('Invalid or expired OTP');
  }

  user.password = password;
  user.passwordResetOtp = undefined;
  user.passwordResetOtpExpires = undefined;
  user.passwordResetToken = undefined;
  user.passwordResetExpires = undefined;
  await user.save();
  res.json({ success: true, message: 'Password updated successfully' });
});

// @desc    Reset password
// @route   PUT /api/auth/resetpassword/:resettoken
// @access  Public
export const resetPassword = asyncHandler(async (req, res) => {
  // Get hashed token
  const passwordResetToken = crypto
    .createHash('sha256')
    .update(req.params.resettoken)
    .digest('hex');

  const user = await User.findOne({
    passwordResetToken,
    passwordResetExpires: { $gt: Date.now() }
  });

  if (!user) {
    res.status(400);
    throw new Error('Invalid or expired token');
  }

  // Set new password
  user.password = req.body.password;
  user.passwordResetToken = undefined;
  user.passwordResetExpires = undefined;

  await user.save();

  res.json({
    success: true,
    message: 'Password reset successful',
    token: generateToken(user._id, user.role)
  });
});

// @desc    Verify email
// @route   GET /api/auth/verify/:token
// @access  Public
export const verifyEmail = asyncHandler(async (req, res) => {
  const emailVerificationToken = crypto
    .createHash('sha256')
    .update(req.params.token)
    .digest('hex');

  const user = await User.findOne({
    emailVerificationToken,
    emailVerificationExpires: { $gt: Date.now() }
  });

  if (!user) {
    res.status(400);
    throw new Error('Invalid or expired token');
  }

  user.isEmailVerified = true;
  user.emailVerificationToken = undefined;
  user.emailVerificationExpires = undefined;

  await user.save();

  res.json({
    success: true,
    message: 'Email verified successfully'
  });
});

// @desc Change password using current password
// @route PUT /api/auth/change-password
// @access Private
export const changePassword = asyncHandler(async (req, res) => {
  const currentPassword = String(req.body.currentPassword || '');
  const newPassword = String(req.body.newPassword || '');
  if (!currentPassword || newPassword.length < 6) { res.status(400); throw new Error('Current password and a new password of at least 6 characters are required'); }
  const user = await User.findById(req.user.id).select('+password');
  if (!user || !(await user.matchPassword(currentPassword))) { res.status(400); throw new Error('Current password is incorrect'); }
  user.password = newPassword;
  await user.save();
  res.json({ success: true, message: 'Password updated successfully' });
});
