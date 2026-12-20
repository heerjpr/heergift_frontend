export const ORDER_STATUS_STYLE = {
  pending: "bg-amber-50 text-amber-800 border-amber-200",
  confirmed: "bg-[#f7dce5] text-[#984762] border-[#e7bfd0]",
  processing: "bg-sky-50 text-sky-800 border-sky-200",
  shipped: "bg-indigo-50 text-indigo-800 border-indigo-200",
  delivered: "bg-emerald-50 text-emerald-800 border-emerald-200",
  cancelled: "bg-gray-100 text-gray-600 border-gray-200"
};

export const paymentLabel = (method) =>
  method === "cod" ? "Cash on Delivery" : method === "cashfree" ? "Cashfree Online" : "Online";
