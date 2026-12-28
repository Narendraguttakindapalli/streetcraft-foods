import User from '../models/User.js';
import Worker from '../models/Worker.js';
import Stall from '../models/Stall.js';

export const getWorkers = async (req, res, next) => {
  try {
    const { stallId } = req.query;
    const filter = {};
    if (stallId && stallId !== 'all') {
      filter.stallId = stallId;
    }

    const workers = await Worker.find(filter)
      .populate('userId', 'name email phone isActive lastLoginAt')
      .populate('stallId', 'name stallCode location isActive')
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      workers,
    });
  } catch (error) {
    next(error);
  }
};

export const createWorker = async (req, res, next) => {
  try {
    const {
      name,
      email,
      phone,
      password,
      stallId,
      employeeCode,
      shift,
      dailyWage,
    } = req.body;

    if (!name || !email || !phone || !password || !stallId) {
      return res.status(400).json({
        success: false,
        message: 'Name, email, phone, password, and assigned stall are required.',
      });
    }

    const stall = await Stall.findById(stallId);
    if (!stall) {
      return res.status(404).json({
        success: false,
        message: 'Selected stall does not exist.',
      });
    }

    const existingUser = await User.findOne({ email: email.trim().toLowerCase() });
    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: 'An account with this email already exists.',
      });
    }

    const workerCount = await Worker.countDocuments();
    const generatedEmpCode = employeeCode
      ? employeeCode.trim().toUpperCase()
      : `WRK-${String(workerCount + 1).padStart(3, '0')}`;

    const user = await User.create({
      name: name.trim(),
      email: email.trim().toLowerCase(),
      phone: phone.trim(),
      passwordHash: password,
      role: 'worker',
      stallId: stall._id,
      isActive: true,
    });

    let worker;
    try {
      worker = await Worker.create({
        userId: user._id,
        stallId: stall._id,
        employeeCode: generatedEmpCode,
        phone: phone.trim(),
        shift: shift || 'full',
        dailyWage: Number(dailyWage) || 0,
      });
    } catch (workerErr) {
      await User.findByIdAndDelete(user._id);
      throw workerErr;
    }

    const populatedWorker = await Worker.findById(worker._id)
      .populate('userId', 'name email phone isActive lastLoginAt')
      .populate('stallId', 'name stallCode location isActive');

    res.status(201).json({
      success: true,
      message: `Worker "${user.name}" assigned to ${stall.name}.`,
      worker: populatedWorker,
    });
  } catch (error) {
    next(error);
  }
};

export const updateWorker = async (req, res, next) => {
  try {
    const worker = await Worker.findById(req.params.id);
    if (!worker) {
      return res.status(404).json({
        success: false,
        message: 'Worker not found.',
      });
    }

    const user = await User.findById(worker.userId);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'Linked user account not found.',
      });
    }

    const { name, phone, stallId, shift, dailyWage, password } = req.body;

    if (stallId) {
      const stall = await Stall.findById(stallId);
      if (!stall) {
        return res.status(404).json({
          success: false,
          message: 'Target stall not found.',
        });
      }
      worker.stallId = stall._id;
      user.stallId = stall._id;
    }

    if (name !== undefined) user.name = name.trim();
    if (phone !== undefined) {
      user.phone = phone.trim();
      worker.phone = phone.trim();
    }
    if (shift !== undefined) worker.shift = shift;
    if (dailyWage !== undefined) worker.dailyWage = Number(dailyWage) || 0;
    if (password && password.trim().length >= 6) {
      user.passwordHash = password.trim();
    }

    await user.save();
    await worker.save();

    const updatedWorker = await Worker.findById(worker._id)
      .populate('userId', 'name email phone isActive lastLoginAt')
      .populate('stallId', 'name stallCode location isActive');

    res.json({
      success: true,
      message: 'Worker updated successfully.',
      worker: updatedWorker,
    });
  } catch (error) {
    next(error);
  }
};

export const toggleWorkerStatus = async (req, res, next) => {
  try {
    const worker = await Worker.findById(req.params.id);
    if (!worker) {
      return res.status(404).json({
        success: false,
        message: 'Worker not found.',
      });
    }

    const user = await User.findById(worker.userId);
    const newStatus = !worker.isActive;

    worker.isActive = newStatus;
    await worker.save();

    if (user) {
      user.isActive = newStatus;
      await user.save({ validateBeforeSave: false });
    }

    res.json({
      success: true,
      message: `Worker is now ${newStatus ? 'Active' : 'Inactive'}.`,
      isActive: newStatus,
    });
  } catch (error) {
    next(error);
  }
};