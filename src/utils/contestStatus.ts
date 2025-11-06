import { Contest } from "@/types/contest";

export const calculateContestStatus = (contest: Contest): Contest["status"] => {
  const now = new Date();
  const startDate = contest.start_date ? new Date(contest.start_date) : null;
  const endDate = contest.end_date ? new Date(contest.end_date) : null;
  const registrationDeadline = contest.registration_deadline ? new Date(contest.registration_deadline) : null;

  // If contest was manually cancelled, keep it cancelled
  if (contest.status === "cancelled") {
    return "cancelled";
  }

  // If contest has ended
  if (endDate && now > endDate) {
    return "finished";
  }

  // If contest has started but not ended
  if (startDate && now >= startDate && (!endDate || now <= endDate)) {
    return "active";
  }

  // If contest hasn't started yet
  if (startDate && now < startDate) {
    return "upcoming";
  }

  // Fallback to original status if dates are not set properly
  return contest.status;
};

export const getContestWithCalculatedStatus = (contest: Contest): Contest => {
  return {
    ...contest,
    status: calculateContestStatus(contest)
  };
};
