import mongoose from 'mongoose';
import Stall from '../models/Stall.js';

/**
 * Resolves the stall scope strictly for the logged-in Owner (`createdBy: ownerId`).
 * Prevents any owner from viewing or modifying another owner's stalls or records.
 */
export const resolveOwnerStallScope = async (ownerId, requestedStallId) => {
  const ownedStalls = await Stall.find({ createdBy: ownerId }).select('_id');
  const ownedIds = ownedStalls.map((s) => s._id);

  if (requestedStallId && requestedStallId !== 'all') {
    if (!mongoose.Types.ObjectId.isValid(requestedStallId)) {
      const err = new Error('Invalid stallId parameter.');
      err.statusCode = 400;
      throw err;
    }
    const isOwner = ownedIds.some((id) => id.toString() === requestedStallId);
    if (!isOwner) {
      const err = new Error('Access denied: You do not own this stall.');
      err.statusCode = 403;
      throw err;
    }
    const objId = new mongoose.Types.ObjectId(requestedStallId);
    return {
      ownedIds,
      scopedMatch: { stallId: objId },
      stallFilter: { _id: objId, createdBy: ownerId },
    };
  }

  return {
    ownedIds,
    scopedMatch: { stallId: { $in: ownedIds } },
    stallFilter: { createdBy: ownerId },
  };
};

export const verifyStallOwnership = async (ownerId, stallId) => {
  if (!mongoose.Types.ObjectId.isValid(stallId)) {
    const err = new Error('Invalid stallId.');
    err.statusCode = 400;
    throw err;
  }
  const stall = await Stall.findOne({ _id: stallId, createdBy: ownerId });
  if (!stall) {
    const err = new Error('Stall not found or access denied.');
    err.statusCode = 403;
    throw err;
  }
  return stall;
};