module.exports = {
  up: async (queryInterface, Sequelize) => {
    await queryInterface.addColumn('chats', 'createdAt', {
      type: Sequelize.DATE,
      allowNull: false,
      defaultValue: Sequelize.fn('NOW'),
    });

    await queryInterface.addColumn('chats', 'updatedAt', {
      type: Sequelize.DATE,
      allowNull: false,
      defaultValue: Sequelize.fn('NOW'),
    });
  },

  down: async (queryInterface, Sequelize) => {
    await queryInterface.removeColumn('chats', 'createdAt');
    await queryInterface.removeColumn('chats', 'updatedAt');
  }
};
