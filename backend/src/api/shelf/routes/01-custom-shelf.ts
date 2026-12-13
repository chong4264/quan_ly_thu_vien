export default {
  routes: [
    {
      method: "GET",
      path: "/shelfs/manage",
      handler: "shelf.manageList",
      config: { auth: {}, policies: ["global::is-library-staff"] },
    },
    {
      method: "POST",
      path: "/shelfs/manage",
      handler: "shelf.manageCreate",
      config: { auth: {}, policies: ["global::is-library-staff"] },
    },
    {
      method: "PUT",
      path: "/shelfs/manage/:documentId",
      handler: "shelf.manageUpdate",
      config: { auth: {}, policies: ["global::is-library-staff"] },
    },
    {
      method: "DELETE",
      path: "/shelfs/manage/:documentId",
      handler: "shelf.manageDelete",
      config: { auth: {}, policies: ["global::is-library-staff"] },
    },
  ],
};
