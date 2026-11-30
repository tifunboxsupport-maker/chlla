export const formatCurrency = (amount, currency = "INR") => {
  if (amount === null || amount === undefined || Number.isNaN(Number(amount))) {
    return "—";
  }
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency,
    maximumFractionDigits: 2,
  }).format(Number(amount));
};

export const formatDateTime = (dateValue) => {
  if (!dateValue) return "—";
  const d = new Date(dateValue);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  });
};

export const extractApiError = (err, fallback = "Something went wrong") => {
  const resData = err?.response?.data;
  if (resData?.errors?.length > 0) {
    return resData.errors.map((e) => e.message).join(", ");
  }
  return resData?.message || err?.message || fallback;
};

export const buildIsoDateTime = (dateStr, timeStr = "10:00") => {
  if (!dateStr) return undefined;
  return new Date(`${dateStr}T${timeStr}:00.000Z`).toISOString();
};
