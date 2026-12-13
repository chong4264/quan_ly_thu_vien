export default {
  routes: [
    {
      method: "GET",
      path: "/copies/lookup",
      handler: "copy.lookup",
      config: { auth: {}, policies: ["global::is-library-staff"] },
    },
    {
      method: "GET",
      path: "/copies/manage/options",
      handler: "copy.manageOptions",
      config: { auth: {}, policies: ["global::is-library-staff"] },
    },
    {
      method: "GET",
      path: "/copies/manage",
      handler: "copy.manageList",
      config: { auth: {}, policies: ["global::is-library-staff"] },
    },
    {
      method: "POST",
      path: "/copies/manage/bulk",
      handler: "copy.manageBulk",
      config: { auth: {}, policies: ["global::is-library-staff"] },
    },
    {
      method: "POST",
      path: "/copies/manage",
      handler: "copy.manageCreate",
      config: { auth: {}, policies: ["global::is-library-staff"] },
    },
    {
      method: "GET",
      path: "/copies/manage/:documentId/history",
      handler: "copy.manageHistory",
      config: { auth: {}, policies: ["global::is-library-staff"] },
    },
    {
      method: "PUT",
      path: "/copies/manage/:documentId",
      handler: "copy.manageUpdate",
      config: { auth: {}, policies: ["global::is-library-staff"] },
    },
    {
      method: "DELETE",
      path: "/copies/manage/:documentId",
      handler: "copy.manageDelete",
      config: { auth: {}, policies: ["global::is-library-staff"] },
    },
  ],
};
