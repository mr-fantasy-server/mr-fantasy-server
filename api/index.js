'use strict';
process.env.SERVERLESS=process.env.SERVERLESS||'1';
module.exports=require('../server').handler;
