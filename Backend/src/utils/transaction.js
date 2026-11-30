import mongoose from "mongoose";

/**
 * Executes fn(session) inside a MongoDB transaction when running on a replica set / mongos.
 * Falls back cleanly to non-transactional execution on standalone MongoDB instances.
 */
export const withOptionalTransaction = async (fn) => {
  const topologyType = mongoose.connection.client?.topology?.description?.type;
  if (topologyType === "Single") {
    return fn(null);
  }

  const session = await mongoose.startSession();
  try {
    let result;
    try {
      await session.withTransaction(async () => {
        result = await fn(session);
      });
      return result;
    } catch (err) {
      const msg = typeof err?.message === "string" ? err.message : "";
      const isStandaloneTxnError =
        err?.code === 20 ||
        msg.includes("Transaction numbers are only allowed") ||
        msg.includes("does not support retryable writes");
      if (!isStandaloneTxnError) {
        throw err;
      }
      return await fn(null);
    }
  } finally {
    await session.endSession();
  }
};
