'use strict';
// Older personal libraries include two retired entries. Keep the remaining
// IDs stable because route progress and completion flags refer to them.
module.exports = function adventureCatalog(raw) {
  const {modes=[]} = JSON.parse(raw);
  return JSON.stringify({modes:modes.filter(m => m.id !== 18 && m.id !== 19)});
};
