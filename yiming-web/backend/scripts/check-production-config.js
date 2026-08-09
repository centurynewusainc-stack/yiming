'use strict';

require('dotenv').config();
const { assertProductionSecurity } = require('../config/productionSecurity');

assertProductionSecurity(process.env);
console.log('Production security configuration is valid.');
