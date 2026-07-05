'use strict';

/**
 * Model registry / loader.
 *
 * Auto-discovers every `*.model.js` file in this directory, initializes it
 * with the shared Sequelize instance, wires up associations, and exports a
 * `db` object: { sequelize, Sequelize, <ModelName>, ... }.
 *
 * Each model file is expected to export a function:
 *   module.exports = (sequelize, DataTypes) => { ... return Model; }
 * and MAY expose a static `associate(models)` method for relationships.
 */

const fs = require('fs');
const path = require('path');

const { Sequelize, DataTypes } = require('sequelize');

const { sequelize } = require('../config/database');
const logger = require('../config/logger');

const db = {};
const basename = path.basename(__filename);
const MODEL_SUFFIX = '.model.js';

fs.readdirSync(__dirname)
  .filter(
    (file) =>
      file !== basename &&
      !file.startsWith('.') &&
      file.endsWith(MODEL_SUFFIX),
  )
  .forEach((file) => {
    const definition = require(path.join(__dirname, file));
    const model = definition(sequelize, DataTypes);
    db[model.name] = model;
    logger.debug(`Model loaded: ${model.name}`);
  });

// Set up associations once all models are registered.
Object.values(db).forEach((model) => {
  if (typeof model.associate === 'function') {
    model.associate(db);
  }
});

db.sequelize = sequelize;
db.Sequelize = Sequelize;

module.exports = db;
