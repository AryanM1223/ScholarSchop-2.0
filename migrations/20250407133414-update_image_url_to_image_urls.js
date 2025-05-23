'use strict';

module.exports = {
  up: async (queryInterface, Sequelize) => {
    // Step 1: Rename the column from imageurl (lowercase) to imageUrls
    await queryInterface.renameColumn('items', 'imageurl', 'imageUrls');

    // Step 2: Change the column type to TEXT
    await queryInterface.changeColumn('items', 'imageUrls', {
      type: Sequelize.TEXT,
      allowNull: false,
    });

    // Step 3: Update existing data (convert single imageurl to JSON array)
    await queryInterface.sequelize.query(`
      UPDATE items
      SET "imageUrls" = '["' || "imageUrls" || '"]'
      WHERE "imageUrls" IS NOT NULL;
    `);
  },

  down: async (queryInterface, Sequelize) => {
    // Revert the changes in case of rollback
    await queryInterface.sequelize.query(`
      UPDATE items
      SET "imageUrl" = (SELECT jsonb_array_elements_text("imageUrls"::json))
      WHERE "imageUrls" IS NOT NULL;
    `);
    await queryInterface.changeColumn('items', 'imageUrls', {
      type: Sequelize.STRING(255),
      allowNull: false,
    });
    await queryInterface.renameColumn('items', 'imageUrls', 'imageurl');
  },
};