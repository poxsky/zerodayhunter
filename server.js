import express from 'express';
import cors from 'cors';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3000;
const SUBMISSIONS_FILE = path.join(__dirname, 'submissions.json');
const USERS_FILE = path.join(__dirname, 'users.json');

app.use(cors());
app.use(express.json());

// Initialize files if not present
if (!fs.existsSync(SUBMISSIONS_FILE)) {
  fs.writeFileSync(SUBMISSIONS_FILE, JSON.stringify([]));
}
if (!fs.existsSync(USERS_FILE)) {
  // Pre-seed with default admin account
  fs.writeFileSync(USERS_FILE, JSON.stringify([
    {
      id: 'admin-1',
      name: 'Admin Specialist',
      email: 'admin@dayzeroshunter.com',
      password: 'admin', // Simple password for demo
      role: 'Admin',
      avatar: 'owner.jpeg'
    }
  ], null, 2));
}

// POST endpoint to receive contact form data
app.post('/api/contact', (req, res) => {
  try {
    const { name, company, email, service, message } = req.body;
    
    if (!name || !email || !message) {
      return res.status(400).json({ error: 'Name, email, and message are required.' });
    }

    const newSubmission = {
      id: Date.now().toString(),
      name,
      company: company || 'N/A',
      email,
      service: service || 'Not Specified',
      message,
      timestamp: new Date().toISOString()
    };

    const fileData = fs.readFileSync(SUBMISSIONS_FILE, 'utf8');
    const submissions = JSON.parse(fileData || '[]');
    submissions.push(newSubmission);
    fs.writeFileSync(SUBMISSIONS_FILE, JSON.stringify(submissions, null, 2));

    console.log(`[Backend] Saved new submission from ${name} (${email})`);
    return res.status(201).json({ success: true, message: 'Submission saved successfully.' });
  } catch (error) {
    console.error('[Backend Error] Failed to save submission:', error);
    return res.status(500).json({ error: 'Internal Server Error' });
  }
});

// GET endpoint to return submissions list (for the admin dashboard)
app.get('/api/submissions', (req, res) => {
  try {
    const fileData = fs.readFileSync(SUBMISSIONS_FILE, 'utf8');
    const submissions = JSON.parse(fileData || '[]');
    const sortedSubmissions = [...submissions].sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
    return res.json(sortedSubmissions);
  } catch (error) {
    console.error('[Backend Error] Failed to fetch submissions:', error);
    return res.status(500).json({ error: 'Internal Server Error' });
  }
});

// POST signup route for new customers
app.post('/api/signup', (req, res) => {
  try {
    const { name, email, password } = req.body;
    
    if (!name || !email || !password) {
      return res.status(400).json({ error: 'All fields are required.' });
    }

    const usersData = fs.readFileSync(USERS_FILE, 'utf8');
    const users = JSON.parse(usersData || '[]');

    // Check if user already exists
    const userExists = users.some(u => u.email.toLowerCase() === email.toLowerCase());
    if (userExists) {
      return res.status(400).json({ error: 'User with this email already exists.' });
    }

    const newUser = {
      id: Date.now().toString(),
      name,
      email: email.toLowerCase(),
      password, // In a real app we would hash this
      role: 'Customer',
      avatar: '' // Will use default user icon on frontend
    };

    users.push(newUser);
    fs.writeFileSync(USERS_FILE, JSON.stringify(users, null, 2));

    console.log(`[Backend] New customer registered: ${name} (${email})`);
    
    // Return session data (excluding password)
    const { password: _, ...sessionUser } = newUser;
    return res.status(201).json({ success: true, user: sessionUser });
  } catch (error) {
    console.error('[Backend Error] Signup failed:', error);
    return res.status(500).json({ error: 'Internal Server Error' });
  }
});

// POST login route
app.post('/api/login', (req, res) => {
  try {
    const { email, password } = req.body;
    
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required.' });
    }

    const usersData = fs.readFileSync(USERS_FILE, 'utf8');
    const users = JSON.parse(usersData || '[]');

    const user = users.find(u => u.email.toLowerCase() === email.toLowerCase() && u.password === password);
    
    if (!user) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    console.log(`[Backend] User logged in: ${user.name} (${user.email})`);
    
    const { password: _, ...sessionUser } = user;
    return res.json({ success: true, user: sessionUser });
  } catch (error) {
    console.error('[Backend Error] Login failed:', error);
    return res.status(500).json({ error: 'Internal Server Error' });
  }
});

app.listen(PORT, () => {
  console.log(`[Backend Server] Running on http://localhost:${PORT}`);
});
