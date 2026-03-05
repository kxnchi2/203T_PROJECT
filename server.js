const express = require('express'); 
const multer = require('multer'); 
const cors = require('cors'); 
const fs = require('fs'); 
const path = require('path'); 

const app = express(); 
const port = process.env.PORT || 5000;

app.use(cors()); 
app.use(express.json()); 
app.use(express.static('uploads')); 

// ══════════════════════════════════════════════════
//  จัดการ users.json
// ══════════════════════════════════════════════════
const usersFilePath = path.join(__dirname, 'users.json');

if (!fs.existsSync(usersFilePath)) {
    const init = [{ username: 'admin', password: 'password', role: 'admin' }];
    fs.writeFileSync(usersFilePath, JSON.stringify(init, null, 2));
}

const getUsers  = ()      => JSON.parse(fs.readFileSync(usersFilePath, 'utf-8'));
const saveUsers = (users) => fs.writeFileSync(usersFilePath, JSON.stringify(users, null, 2));

// ══════════════════════════════════════════════════
//  Multer
// ══════════════════════════════════════════════════
if (!fs.existsSync('uploads')) fs.mkdirSync('uploads');

const storage = multer.diskStorage({ 
    destination: 'uploads/', 
    filename: (req, file, cb) => cb(null, file.originalname)
}); 
const upload = multer({ storage }); 

// ══════════════════════════════════════════════════
//  AUTH
// ══════════════════════════════════════════════════

// POST /api/register
app.post('/api/register', (req, res) => {
    const { username, password } = req.body;
    if (!username || !password)
        return res.status(400).json({ success: false, message: 'กรุณากรอกข้อมูลให้ครบ' });

    const users = getUsers();
    if (users.find(u => u.username === username))
        return res.status(400).json({ success: false, message: 'ชื่อผู้ใช้นี้มีคนใช้แล้ว!' });

    users.push({ username, password, role: 'user' });
    saveUsers(users);
    res.json({ success: true, message: 'สมัครสมาชิกสำเร็จ! สามารถเข้าสู่ระบบได้เลย' });
});

// POST /api/login
app.post('/api/login', (req, res) => {
    const { username, password } = req.body;
    const user = getUsers().find(u => u.username === username && u.password === password);

    if (user) {
        res.json({ success: true, role: user.role, username: user.username });
    } else {
        res.status(401).json({ success: false, message: 'ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง!' });
    }
});

// ══════════════════════════════════════════════════
//  USER MANAGEMENT (Admin APIs)
// ══════════════════════════════════════════════════

// GET /api/users — รายชื่อผู้ใช้ (ไม่ส่ง password)
app.get('/api/users', (req, res) => {
    const safe = getUsers().map(({ password, ...rest }) => rest);
    res.json(safe);
});

// POST /api/users — เพิ่มผู้ใช้ใหม่
app.post('/api/users', (req, res) => {
    const { username, password, role } = req.body;
    if (!username || !password)
        return res.status(400).json({ success: false, message: 'กรุณากรอกข้อมูลให้ครบ' });

    const users = getUsers();
    if (users.find(u => u.username === username))
        return res.status(400).json({ success: false, message: 'ชื่อผู้ใช้นี้มีคนใช้แล้ว!' });

    users.push({ username, password, role: role || 'user' });
    saveUsers(users);
    res.json({ success: true, message: `เพิ่มผู้ใช้ "${username}" สำเร็จ` });
});

// PUT /api/users/:username/role — เปลี่ยน role
app.put('/api/users/:username/role', (req, res) => {
    const { username } = req.params;
    const { role } = req.body;

    if (!['admin', 'user'].includes(role))
        return res.status(400).json({ success: false, message: 'Role ไม่ถูกต้อง' });

    const users = getUsers();
    const idx = users.findIndex(u => u.username === username);
    if (idx === -1) return res.status(404).json({ success: false, message: 'ไม่พบผู้ใช้' });

    users[idx].role = role;
    saveUsers(users);
    res.json({ success: true, message: `เปลี่ยน role ของ "${username}" เป็น "${role}" สำเร็จ` });
});

// PUT /api/users/:username/password — รีเซ็ตรหัสผ่าน
app.put('/api/users/:username/password', (req, res) => {
    const { username } = req.params;
    const { newPassword } = req.body;

    if (!newPassword || newPassword.length < 4)
        return res.status(400).json({ success: false, message: 'รหัสผ่านต้องมีอย่างน้อย 4 ตัวอักษร' });

    const users = getUsers();
    const idx = users.findIndex(u => u.username === username);
    if (idx === -1) return res.status(404).json({ success: false, message: 'ไม่พบผู้ใช้' });

    users[idx].password = newPassword;
    saveUsers(users);
    res.json({ success: true, message: `รีเซ็ตรหัสผ่านของ "${username}" สำเร็จ` });
});

// DELETE /api/users/:username — ลบผู้ใช้
app.delete('/api/users/:username', (req, res) => {
    const { username } = req.params;

    if (username === 'admin')
        return res.status(403).json({ success: false, message: 'ไม่สามารถลบบัญชี admin หลักได้!' });

    let users = getUsers();
    const before = users.length;
    users = users.filter(u => u.username !== username);

    if (users.length === before)
        return res.status(404).json({ success: false, message: 'ไม่พบผู้ใช้' });

    saveUsers(users);
    res.json({ success: true, message: `ลบผู้ใช้ "${username}" สำเร็จ` });
});

// ══════════════════════════════════════════════════
//  FILE APIs
// ══════════════════════════════════════════════════

// POST /upload
app.post('/upload', upload.single('file'), (req, res) => { 
    // 🟢 แสดงข้อความแจ้งเตือนใน Terminal เมื่อมีไฟล์ใหม่
    console.log(`📥 ได้รับไฟล์ใหม่: ${req.file.filename}`); 
    res.json({ message: 'อัปโหลดไฟล์สำเร็จ!', filename: req.file.filename }); 
}); 

// GET /files
app.get('/files', (req, res) => { 
    fs.readdir('uploads', (err, files) => { 
        if (err) return res.status(500).json({ error: 'ไม่สามารถอ่านรายชื่อไฟล์ได้' }); 
        const fileDetails = files
            .filter(f => !f.startsWith('.'))
            .map(file => {
                const stats = fs.statSync(path.join(__dirname, 'uploads', file));
                return { name: file, size: stats.size };
            });
        res.json(fileDetails); 
    }); 
}); 

// GET /download/:filename
app.get('/download/:filename', (req, res) => { 
    const filePath = path.join(__dirname, 'uploads', req.params.filename); 
    if (!fs.existsSync(filePath))
        return res.status(404).json({ error: 'ไม่พบไฟล์' });
    res.download(filePath); 
}); 

// DELETE /delete/:filename
app.delete('/delete/:filename', (req, res) => {
    const filePath = path.join(__dirname, 'uploads', req.params.filename);
    fs.unlink(filePath, (err) => {
        if (err) return res.status(500).json({ error: 'ไม่สามารถลบไฟล์ได้' });
        res.json({ message: 'ลบไฟล์สำเร็จ!' });
    });
});

// ══════════════════════════════════════════════════
app.listen(port, () => { 
    console.log(`🚀 Server running at https://my-csi203-service.onrender.com:${port}`);
    console.log(`📁 Upload folder : ${path.join(__dirname, 'uploads')}`);
    console.log(`👥 Users file    : ${usersFilePath}`);
    console.log('');
    console.log('APIs พร้อมใช้งาน:');
    console.log('  POST   /api/login');
    console.log('  POST   /api/register');
    console.log('  GET    /api/users');
    console.log('  POST   /api/users');
    console.log('  PUT    /api/users/:username/role');
    console.log('  PUT    /api/users/:username/password');
    console.log('  DELETE /api/users/:username');
    console.log('  POST   /upload');
    console.log('  GET    /files');
    console.log('  GET    /download/:filename');
    console.log('  DELETE /delete/:filename');
});