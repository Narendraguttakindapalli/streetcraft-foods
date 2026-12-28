import Stall from '../models/Stall.js';

const getTodayIST = () => {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
};

export const generateNextStallToken = async (stallId) => {
  const todayIST = getTodayIST();

  let updatedStall = await Stall.findOneAndUpdate(
    { _id: stallId, lastTokenDate: todayIST },
    { $inc: { currentTokenSeq: 1 } },
    { new: true }
  );

  if (!updatedStall) {
    updatedStall = await Stall.findOneAndUpdate(
      { _id: stallId, lastTokenDate: { $ne: todayIST } },
      { $set: { lastTokenDate: todayIST, currentTokenSeq: 1 } },
      { new: true }
    );
  }

  if (!updatedStall) {
    updatedStall = await Stall.findOneAndUpdate(
      { _id: stallId, lastTokenDate: todayIST },
      { $inc: { currentTokenSeq: 1 } },
      { new: true }
    );
  }

  if (!updatedStall) {
    throw new Error('Could not generate stall token: Stall not found.');
  }

  const seq = String(updatedStall.currentTokenSeq).padStart(3, '0');
  return `${updatedStall.tokenPrefix}-${seq}`;
};