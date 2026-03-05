const serverUrl = 'https://my-csi203-service.onrender.com'; 
const currentRole = localStorage.getItem('role');
const currentUsername = localStorage.getItem('username'); 

if (!currentRole) window.location.href = 'index.html';

document.addEventListener('DOMContentLoaded', () => {
    const displayUsernameEl = document.getElementById('displayUsername');
    const userRoleBadgeEl = document.getElementById('userRoleBadge');
    
    if(displayUsernameEl) displayUsernameEl.textContent = currentUsername;
    if(userRoleBadgeEl) {
        userRoleBadgeEl.textContent = currentRole.toUpperCase();
        if(currentRole === 'admin') userRoleBadgeEl.style.background = '#e74c3c';
    }
});

function logout() {
    localStorage.removeItem('role');
    localStorage.removeItem('username');
    window.location.href = 'index.html';
}

// 📌 ฟังก์ชันจัดการ Dropdown เพื่อล็อคประเภทไฟล์ตอนเลือก
function updateFileAccept() {
    const select = document.getElementById('fileTypeSelect').value;
    const fileInput = document.getElementById('fileInput');
    
    if(select === 'image') fileInput.accept = 'image/*';
    else if(select === 'document') fileInput.accept = '.pdf,.doc,.docx,.txt,.xls,.xlsx';
    else if(select === 'video') fileInput.accept = 'video/*';
    else fileInput.accept = '*/*'; // รับทุกไฟล์
}

// 📌 ฟังก์ชันแสดงชื่อไฟล์ที่เลือก และเปิดปุ่มอัปโหลด
function handleFileSelect() {
    const fileInput = document.getElementById('fileInput').files[0];
    const fileNameDisplay = document.getElementById('selectedFileName');
    const uploadBtn = document.getElementById('uploadBtn');

    if (fileInput) {
        fileNameDisplay.textContent = `📁 ${fileInput.name}`;
        fileNameDisplay.style.color = '#1a73e8';
        uploadBtn.disabled = false; // เปิดปุ่มให้กดได้
    } else {
        fileNameDisplay.textContent = 'ยังไม่ได้เลือกไฟล์';
        fileNameDisplay.style.color = '#5f6368';
        uploadBtn.disabled = true;
    }
}

// 📌 ฟังก์ชันหาไอคอน (Emoji) จากนามสกุลไฟล์
function getFileIcon(filename) {
    const ext = filename.split('.').pop().toLowerCase();
    
    const images = ['jpg', 'jpeg', 'png', 'gif', 'webp'];
    const docs = ['pdf', 'doc', 'docx', 'txt', 'xls', 'xlsx', 'ppt', 'pptx'];
    const media = ['mp4', 'mp3', 'wav', 'mov'];
    const code = ['js', 'html', 'css', 'json', 'py'];
    const archive = ['zip', 'rar', '7z'];

    if(images.includes(ext)) return '🖼️';
    if(docs.includes(ext)) return '📄';
    if(media.includes(ext)) return '🎬';
    if(code.includes(ext)) return '💻';
    if(archive.includes(ext)) return '🗂️';
    return '📝'; // ไฟล์อื่นๆ
}

function uploadFile() { 
    const fileInput = document.getElementById('fileInput').files[0]; 
    if (!fileInput) return; 
    
    const uploadBtn = document.getElementById('uploadBtn');
    uploadBtn.disabled = true;
    uploadBtn.textContent = '⏳ กำลังอัปโหลด...';

    const formData = new FormData(); 
    formData.append('file', fileInput); 

    fetch(`${serverUrl}/upload`, { method: 'POST', body: formData }) 
        .then(response => response.json()) 
        .then(data => { 
            document.getElementById('uploadStatus').textContent = `✅ อัปโหลดสำเร็จ`; 
            
            // รีเซ็ตค่ากลับเป็นเหมือนเดิม
            document.getElementById('fileInput').value = ''; 
            handleFileSelect(); 
            uploadBtn.textContent = '📤 เริ่มอัปโหลด';
            
            loadFileList(); 
            setTimeout(() => document.getElementById('uploadStatus').textContent = '', 3000);
        }) 
        .catch(error => {
            console.error('Upload error:', error);
            uploadBtn.disabled = false;
            uploadBtn.textContent = '📤 เริ่มอัปโหลด';
        }); 
} 

function loadFileList() { 
    fetch(`${serverUrl}/files`) 
        .then(response => response.json()) 
        .then(files => { 
            const tbody = document.getElementById('fileTableBody'); 
            tbody.innerHTML = ''; 
            
            if(files.length === 0) {
                tbody.innerHTML = '<tr><td colspan="3" style="text-align:center; padding: 30px; color:#7f8c8d;">โฟลเดอร์นี้ว่างเปล่า</td></tr>';
                return;
            }

            files.forEach(file => { 
                const sizeKB = (file.size / 1024).toFixed(2); 
                const icon = getFileIcon(file.name); // เรียกใช้ฟังก์ชันหาไอคอน
                
                let deleteButtonHTML = '';
                if (currentRole === 'admin') {
                    deleteButtonHTML = `<button class="btn-logout" onclick="deleteFile('${file.name}')">🗑️ ลบ</button>`;
                }

                const tr = document.createElement('tr'); 
                tr.innerHTML = `
                    <td><span class="file-icon">${icon}</span> ${file.name}</td>
                    <td>${sizeKB} KB</td>
                    <td class="action-btns">
                        <a href="${serverUrl}/download/${file.name}" class="btn-download" download>⬇️ โหลด</a>
                        ${deleteButtonHTML}
                    </td>
                `;
                tbody.appendChild(tr); 
            }); 
        }) 
        .catch(error => console.error('Error loading file list:', error)); 
} 

function deleteFile(filename) {
    if(!confirm(`ลบไฟล์ "${filename}" อย่างถาวร?`)) return;

    fetch(`${serverUrl}/delete/${filename}`, { method: 'DELETE' })
        .then(response => response.json())
        .then(data => loadFileList());
}

loadFileList();