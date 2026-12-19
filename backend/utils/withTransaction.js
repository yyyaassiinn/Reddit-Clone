const mongoose = require("mongoose");

// Standalone development servers don't support multi-document transactions.
async function withTransaction(work) {
  const hello = await mongoose.connection.db.admin().command({ hello: 1 });
  if (hello.setName || hello.msg === "isdbgrid") {
    return mongoose.connection.transaction(work);
  }
  return work(null);
}

module.exports = withTransaction;
