const express = require('express');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const app = express();
app.use(cors());
app.use(express.json());

const SECRET = process.env.JWT_SECRET || 'student-project-secret';

let users = [
  { id: 1, name: 'Admin User', email: 'admin@just.edu.jo', password: bcrypt.hashSync('admin123', 8), role: 'admin' },
  { id: 2, name: 'Student User', email: 'student@just.edu.jo', password: bcrypt.hashSync('student123', 8), role: 'student' }
];
let tickets = [];
let replies = [];
let nextTicketId = 1;
let nextReplyId = 1;

function classifyTicket(title, description) {
  const text = `${title} ${description}`.toLowerCase();
  const rules = [
    { category: 'Registration', priority: 'High', words: ['registration', 'register', 'section', 'drop', 'add'] },
    { category: 'Courses', priority: 'Medium', words: ['course', 'material', 'lecture', 'exam', 'quiz'] },
    { category: 'Account', priority: 'High', words: ['account', 'password', 'login', 'email', 'portal'] },
    { category: 'Schedule', priority: 'Medium', words: ['schedule', 'time', 'conflict', 'table'] },
    { category: 'Health', priority: 'High', words: ['health', 'medical', 'sick', 'doctor'] },
    { category: 'Psychological Support', priority: 'High', words: ['stress', 'anxiety', 'psychological', 'mental'] },
    { category: 'Student Affairs', priority: 'Medium', words: ['student affairs', 'card', 'transportation', 'housing'] }
  ];
  for (const rule of rules) {
    if (rule.words.some(w => text.includes(w))) return { suggestedCategory: rule.category, suggestedPriority: rule.priority };
  }
  return { suggestedCategory: 'Other', suggestedPriority: 'Low' };
}

function auth(requiredRole) {
  return function(req, res, next) {
    const header = req.headers.authorization || '';
    const token = header.replace('Bearer ', '');
    if (!token) return res.status(401).json({ message: 'Missing token' });
    try {
      const payload = jwt.verify(token, SECRET);
      req.user = payload;
      if (requiredRole && payload.role !== requiredRole) return res.status(403).json({ message: 'Forbidden' });
      next();
    } catch (e) {
      return res.status(401).json({ message: 'Invalid token' });
    }
  };
}

app.get('/', (req, res) => res.json({ app: 'Student Help Desk System', status: 'running' }));

app.post('/api/auth/register', (req, res) => {
  const { name, email, password } = req.body;
  if (!name || !email || !password) return res.status(400).json({ message: 'Missing fields' });
  if (users.find(u => u.email === email)) return res.status(409).json({ message: 'Email already exists' });
  const user = { id: users.length + 1, name, email, password: bcrypt.hashSync(password, 8), role: 'student' };
  users.push(user);
  res.status(201).json({ id: user.id, name: user.name, email: user.email, role: user.role });
});

app.post('/api/auth/login', (req, res) => {
  const { email, password } = req.body;
  const user = users.find(u => u.email === email);
  if (!user || !bcrypt.compareSync(password, user.password)) return res.status(401).json({ message: 'Invalid email or password' });
  const token = jwt.sign({ id: user.id, name: user.name, role: user.role }, SECRET, { expiresIn: '2h' });
  res.json({ token, user: { id: user.id, name: user.name, email: user.email, role: user.role } });
});

app.post('/api/tickets', auth('student'), (req, res) => {
  const { title, description, category } = req.body;
  if (!title || !description) return res.status(400).json({ message: 'Title and description are required' });
  const ai = classifyTicket(title, description);
  const ticket = {
    id: nextTicketId++, title, description,
    category: category || ai.suggestedCategory,
    priority: ai.suggestedPriority,
    status: 'Open', user_id: req.user.id,
    created_at: new Date().toISOString(), updated_at: new Date().toISOString()
  };
  tickets.push(ticket);
  res.status(201).json(ticket);
});

app.get('/api/tickets/my', auth('student'), (req, res) => {
  res.json(tickets.filter(t => t.user_id === req.user.id));
});

app.get('/api/admin/tickets', auth('admin'), (req, res) => res.json(tickets));

app.patch('/api/admin/tickets/:id/status', auth('admin'), (req, res) => {
  const ticket = tickets.find(t => t.id === Number(req.params.id));
  if (!ticket) return res.status(404).json({ message: 'Ticket not found' });
  const allowed = ['Open', 'In Progress', 'Closed'];
  if (!allowed.includes(req.body.status)) return res.status(400).json({ message: 'Invalid status' });
  ticket.status = req.body.status;
  ticket.updated_at = new Date().toISOString();
  res.json(ticket);
});

app.post('/api/admin/tickets/:id/replies', auth('admin'), (req, res) => {
  const ticket = tickets.find(t => t.id === Number(req.params.id));
  if (!ticket) return res.status(404).json({ message: 'Ticket not found' });
  const reply = { id: nextReplyId++, ticket_id: ticket.id, message: req.body.message, created_at: new Date().toISOString() };
  replies.push(reply);
  res.status(201).json(reply);
});

app.get('/api/tickets/:id/replies', auth(), (req, res) => {
  res.json(replies.filter(r => r.ticket_id === Number(req.params.id)));
});

if (require.main === module) {
  const port = process.env.PORT || 5000;
  app.listen(port, () => console.log(`Student Help Desk System running on port ${port}`));
}

module.exports = { app, classifyTicket };
