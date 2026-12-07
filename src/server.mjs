import { createServer } from 'node:http';
import { handleRequest } from './app.mjs';

const port = Number(process.env.PORT ?? 8080);
createServer(handleRequest).listen(port, '0.0.0.0', () => {
  console.log(`Calculator listening on port ${port}`);
});
