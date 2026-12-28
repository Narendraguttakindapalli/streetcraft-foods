import crypto from 'crypto';
import User from '../models/User.js';
import Worker from '../models/Worker.js';
import generateToken from '../utils/generateToken.js';
import { sendEmail } from '../utils/sendEmail.js';

export const getSetupStatus = async (req, res, next) => {
  try {
    const ownerCount = await User.countDocuments({ role: 'owner' });
    res.json({
      success: true,
      ownerExists: ownerCount > 0,
    });
  } catch (error) {
    next(error);
  }
};

export const setupOwner = async (req, res, next) => {
  try {
    const ownerCount = await User.countDocuments({ role: 'owner' });
    const { name, email, phone, password, signupKey } = req.body;

    // If an owner already exists, require the secret OWNER_SIGNUP_KEY
    if (ownerCount > 0) {
      const configuredKey = process.env.OWNER_SIGNUP_KEY?.trim();
      if (!configuredKey) {
        return res.status(403).json({
          success: false,
          message:
            'Additional owner sign up is disabled. Set OWNER_SIGNUP_KEY in backend/.env to enable it.',
        });
      }
      if (!signupKey || signupKey.trim() !== configuredKey) {
        return res.status(403).json({
          success: false,
          message: 'Invalid Owner Invite Key. Contact the primary business owner.',
        });
      }
    }

    if (!name || !email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Name, email, and password are required.',
      });
    }

    if (password.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Password must be at least 6 characters long.',
      });
    }

    const existing = await User.findOne({ email: email.trim().toLowerCase() });
    if (existing) {
      return res.status(400).json({
        success: false,
        message: 'An account with this email already exists.',
      });
    }

    const owner = await User.create({
      name: name.trim(),
      email: email.trim().toLowerCase(),
      phone: phone ? phone.trim() : '',
      passwordHash: password,
      role: 'owner',
      stallId: null,
    });

    const token = generateToken(owner);

    res.status(201).json({
      success: true,
      message: 'Owner account created successfully.',
      token,
      user: {
        id: owner._id,
        name: owner.name,
        email: owner.email,
        phone: owner.phone,
        role: owner.role,
        stall: null,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const loginUser = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Please provide both email and password.',
      });
    }

    const user = await User.findOne({ email: email.trim().toLowerCase() })
      .select('+passwordHash')
      .populate('stallId', 'name stallCode slug location tokenPrefix isActive');

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.',
      });
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.',
      });
    }

    if (!user.isActive) {
      return res.status(403).json({
        success: false,
        message: 'Your account is deactivated. Please contact the owner.',
      });
    }

    if (user.role === 'worker' && (!user.stallId || !user.stallId.isActive)) {
      return res.status(403).json({
        success: false,
        message: 'Your assigned stall is inactive. Contact the owner.',
      });
    }

    await User.updateOne(
      { _id: user._id },
      { $set: { lastLoginAt: new Date() } }
    );

    let workerProfile = null;
    if (user.role === 'worker') {
      workerProfile = await Worker.findOne({ userId: user._id }).select(
        'employeeCode shift dailyWage joinedDate'
      );
    }

    const token = generateToken(user);

    res.json({
      success: true,
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
        stall: user.stallId || null,
        workerProfile,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const getMe = async (req, res, next) => {
  try {
    let workerProfile = null;
    if (req.user.role === 'worker') {
      workerProfile = await Worker.findOne({ userId: req.user._id }).select(
        'employeeCode shift dailyWage joinedDate'
      );
    }

    res.json({
      success: true,
      user: {
        id: req.user._id,
        name: req.user.name,
        email: req.user.email,
        phone: req.user.phone,
        role: req.user.role,
        stall: req.user.stallId || null,
        workerProfile,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({
        success: false,
        message: 'Current password and new password are required.',
      });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'New password must be at least 6 characters.',
      });
    }

    const user = await User.findById(req.user._id).select('+passwordHash');
    const isMatch = await user.comparePassword(currentPassword);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Current password is incorrect.',
      });
    }

    user.passwordHash = newPassword;
    await user.save();

    res.json({
      success: true,
      message: 'Password updated successfully.',
    });
  } catch (error) {
    next(error);
  }
};

export const forgotPassword = async (req, res, next) => {
  try {
    const { email } = req.body;
    if (!email || !email.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Please enter the Owner email address.',
      });
    }

    const cleanEmail = email.trim().toLowerCase();
    const user = await User.findOne({ email: cleanEmail, isActive: true });

    if (user && user.role !== 'owner') {
      return res.status(403).json({
        success: false,
        message:
          'Email OTP reset is enabled only for the Business Owner. Workers must contact the Owner to reset their password.',
      });
    }

    if (user && user.role === 'owner') {
      const otp = String(crypto.randomInt(100000, 999999));
      const otpHash = crypto.createHash('sha256').update(otp).digest('hex');

      await User.updateOne(
        { _id: user._id },
        {
          $set: {
            resetOtpHash: otpHash,
            resetOtpExpiresAt: new Date(Date.now() + 10 * 60 * 1000),
            resetOtpAttempts: 0,
          },
        }
      );

      await sendEmail({
        to: user.email,
        subject: 'StreetCraft Foods — Owner Password Reset OTP',
        text: `Hello ${user.name},\n\nYour StreetCraft Foods Owner password reset OTP is: ${otp}\n\nThis OTP is valid for 10 minutes. If you did not request this, please ignore this email.`,
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 480px; margin: 0 auto; padding: 20px; border: 1px solid #e2e8f0; border-radius: 12px;">
            <h2 style="color: #0f172a; margin-top: 0;">StreetCraft Foods — Owner Password Reset</h2>
            <p style="color: #334155;">Hello <strong>${user.name}</strong>,</p>
            <p style="color: #334155;">Use this 6-digit OTP to reset your Owner password:</p>
            <div style="background: #fef3c7; border: 1px solid #f59e0b; border-radius: 10px; padding: 14px; text-align: center; margin: 16px 0;">
              <span style="font-size: 28px; font-weight: 800; letter-spacing: 6px; color: #0f172a;">${otp}</span>
            </div>
            <p style="color: #64748b; font-size: 12px;">Valid for 10 minutes. Do not share this OTP with anyone.</p>
          </div>
        `,
      });
    }

    res.json({
      success: true,
      message:
        'If this matches the registered Owner email, a 6-digit OTP has been sent. Check your Gmail inbox (or spam folder).',
    });
  } catch (error) {
    next(error);
  }
};

export const resetPasswordWithOtp = async (req, res, next) => {
  try {
    const { email, otp, newPassword } = req.body;

    if (!email || !otp || !newPassword) {
      return res.status(400).json({
        success: false,
        message: 'Email, 6-digit OTP, and new password are required.',
      });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'New password must be at least 6 characters long.',
      });
    }

    const user = await User.findOne({
      email: email.trim().toLowerCase(),
      role: 'owner',
      isActive: true,
    }).select('+resetOtpHash +resetOtpExpiresAt +resetOtpAttempts');

    if (!user || !user.resetOtpHash || !user.resetOtpExpiresAt) {
      return res.status(400).json({
        success: false,
        message: 'Invalid or expired OTP. Please request a new OTP.',
      });
    }

    if (user.resetOtpExpiresAt < new Date()) {
      await User.updateOne(
        { _id: user._id },
        { $set: { resetOtpHash: null, resetOtpExpiresAt: null, resetOtpAttempts: 0 } }
      );
      return res.status(400).json({
        success: false,
        message: 'OTP has expired. Please request a new OTP.',
      });
    }

    if ((user.resetOtpAttempts || 0) >= 5) {
      await User.updateOne(
        { _id: user._id },
        { $set: { resetOtpHash: null, resetOtpExpiresAt: null } }
      );
      return res.status(429).json({
        success: false,
        message: 'Too many incorrect OTP attempts. Please request a new OTP.',
      });
    }

    const providedHash = crypto
      .createHash('sha256')
      .update(otp.trim())
      .digest('hex');

    if (providedHash !== user.resetOtpHash) {
      await User.updateOne(
        { _id: user._id },
        { $inc: { resetOtpAttempts: 1 } }
      );
      return res.status(400).json({
        success: false,
        message: 'Incorrect OTP. Please double-check and try again.',
      });
    }

    user.passwordHash = newPassword;
    user.resetOtpHash = null;
    user.resetOtpExpiresAt = null;
    user.resetOtpAttempts = 0;
    await user.save();

    res.json({
      success: true,
      message:
        'Owner password reset successfully! You can now sign in with your new password.',
    });
  } catch (error) {
    next(error);
  }
};