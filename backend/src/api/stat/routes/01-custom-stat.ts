// Đặt tên bắt đầu bằng "01-" để được nạp trước route /stats/:id của core
export default {
  routes: [
    {
      method: "GET",
      path: "/stats/dashboard",
      handler: "stat.dashboard",
      config: {
        auth: {},
        policies: ["global::is-library-staff"],
      },
    },
    {
      method: "GET",
      path: "/stats/recent-transactions",
      handler: "stat.recentTransactions",
      config: {
        auth: {},
        policies: ["global::is-library-staff"],
      },
    },
    {
      method: "POST",
      path: "/stats/snapshot",
      handler: "stat.snapshot",
      config: {
        auth: {},
        policies: ["global::is-library-staff"],
      },
    },
  ],
};
