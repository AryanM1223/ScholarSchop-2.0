const Admin = require('./adminModel');
const Feedback = require('./feedbackModel');

Feedback.belongsTo(Admin, {
  foreignKey: 'reviewedBy',
  as: 'reviewer'
});

Admin.hasMany(Feedback, {
  foreignKey: 'reviewedBy',
  as: 'reviewedFeedbacks'
});

module.exports = {
  Admin,
  Feedback
};
