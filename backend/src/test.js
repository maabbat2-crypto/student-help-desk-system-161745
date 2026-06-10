const assert = require('assert');
const { classifyTicket } = require('./server');

assert.strictEqual(classifyTicket('Login problem', 'I cannot access my account').suggestedCategory, 'Account');
assert.strictEqual(classifyTicket('Course issue', 'I need help with exam material').suggestedCategory, 'Courses');
assert.strictEqual(classifyTicket('New issue', 'General question').suggestedCategory, 'Other');

console.log('All tests passed');
