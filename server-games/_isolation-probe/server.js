'use strict';
// Isolation probe (operator tool). See README.md. The logic is in handler.js and probe.js.
const http = require('node:http');
const { createHandler } = require('./handler');

const PORT = Number(process.env.PORT) || 8080;
const server = http.createServer(createHandler());
server.listen(PORT, '0.0.0.0', () => console.log(`tg-isolation-probe listening on ${PORT}`));
