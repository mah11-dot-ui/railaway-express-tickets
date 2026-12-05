import { bookingCollection, type Booking } from "./booking.model.ts";
import { trainCollection, type Train } from "../train/train.model.ts";

/**
 * Reads only the authoritative counter fields needed for the advisory
 * quantity check at submission. No reservation or decrement happens here.
 */
const findTrainCapacity = async (
  trainId: string
): Promise<Pick<Train, "capacity" | "confirmedCount"> | null> => {
  return trainCollection.findOne(
    { _id: trainId },
    { projection: { capacity: 1, confirmedCount: 1 } }
  );
};

const insertBooking = async (booking: Booking): Promise<Booking> => {
  await bookingCollection.insertOne(booking);
  return booking;
};

export default {
  findTrainCapacity,
  insertBooking,
};
