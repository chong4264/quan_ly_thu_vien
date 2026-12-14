export default {
  routes: [
    {
      method: "GET",
      path: "/library-settings/manage",
      handler: "library-setting.manageGet",
      config: { auth: {}, policies: ["global::is-library-staff"] },
    },
    {
      method: "PUT",
      path: "/library-settings/manage",
      handler: "library-setting.manageUpdate",
      config: { auth: {}, policies: ["global::is-library-staff"] },
    },
    {
      method: "POST",
      path: "/library-settings/reset",
      handler: "library-setting.manageReset",
      config: { auth: {}, policies: ["global::is-library-staff"] },
    },
    {
      method: "POST",
      path: "/library-settings/test-email",
      handler: "library-setting.testEmail",
      config: { auth: {}, policies: ["global::is-library-staff"] },
    },
  ],
};
