// Route behavior is implemented in app.js to keep this project dependency-free.
// This module exposes the supported API paths for documentation and integrations.
module.exports = {
  collection: "/api/medicines",
  item: "/api/medicines/:id",
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE"],
};
