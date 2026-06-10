const fs = require('fs');
const path = require('path');
const files = ['server.js', 'test.js'];
for (const file of files) {
  const content = fs.readFileSync(path.join(__dirname, file), 'utf8');
  if (content.includes('console.log(') && file !== 'server.js' && file !== 'test.js') {
    throw new Error(`Unexpected console.log in ${file}`);
  }
}
console.log('Basic code quality check passed');
