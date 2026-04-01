const uploadedFiles = {};
for (let i = 1; i <= 20; i++) {
  uploadedFiles[`pertemuan${i}`] = [];
}

function saveUploadedFilesToStorage() {
  const data = {};
  for (const key in uploadedFiles) {
    data[key] = uploadedFiles[key].map(item => ({
      name: item.name,
      type: item.type,
      ext: item.ext,
      dataUrl: item.dataUrl,
      nama: item.nama,
      nim: item.nim
    }));
  }
  localStorage.setItem('uploadedFiles', JSON.stringify(data));
}

function loadUploadedFilesFromStorage() {
  const raw = localStorage.getItem('uploadedFiles');
  if (!raw) return;

  try {
    const data = JSON.parse(raw);
    for (const key in data) {
      if (!uploadedFiles[key]) continue;
      uploadedFiles[key] = data[key].map(item => ({
        name: item.name,
        type: item.type,
        ext: item.ext,
        dataUrl: item.dataUrl,
        nama: item.nama,
        nim: item.nim
      }));
    }
  } catch (err) {
    console.error('Gagal memuat data saved from localStorage:', err);
    localStorage.removeItem('uploadedFiles');
  }
}

function generatePertemuanGrid() {
  const grid = document.getElementById('pertemuan-grid');
  let html = '';

  for (let i = 1; i <= 20; i++) {
    html += `
      <article class="pertemuan-card">
        <h3>Pertemuan ${i}</h3>
        <div id="upload-controls-pertemuan${i}">
          <label>
            File Tugas:
            <input type="file" id="file-pertemuan${i}" />
          </label>
          <button type="button" onclick="handleUploadPertemuan('pertemuan${i}')">Upload</button>
        </div>
        <p id="status-pertemuan${i}" class="upload-status"></p>
        <div id="view-pertemuan${i}" class="view-area"></div>
      </article>
    `;
  }

  grid.innerHTML = html;
  for (let i = 1; i <= 20; i++) {
    updateViewArea(`pertemuan${i}`);
  }
}

function handleUploadPertemuan(pertemuan) {
  const nama = document.getElementById('nama').value.trim();
  const nim = document.getElementById('nim').value.trim();
  const statusEl = document.getElementById(`status-${pertemuan}`);
  const fileInput = document.getElementById(`file-${pertemuan}`);

  if (!nama || !nim) {
    statusEl.textContent = 'Mohon isi biodata (Nama + NIM) terlebih dahulu.';
    statusEl.style.color = '#c03838';
    return;
  }

  if (!fileInput.files.length) {
    statusEl.textContent = 'Pilih file terlebih dahulu.';
    statusEl.style.color = '#c03838';
    return;
  }

  const file = fileInput.files[0];
  const allowedExtensions = ['pdf', 'docx', 'doc', 'zip'];
  const extension = file.name.split('.').pop().toLowerCase();

  if (!allowedExtensions.includes(extension)) {
    statusEl.textContent = 'Format file tidak didukung. Hanya PDF, DOCX, DOC, dan ZIP yang diperbolehkan.';
    statusEl.style.color = '#c03838';
    return;
  }

  const reader = new FileReader();
  reader.onload = function(e) {
    const dataUrl = e.target.result;

    uploadedFiles[pertemuan].push({
      name: file.name,
      type: file.type || (extension === 'pdf' ? 'application/pdf' : ''),
      ext: extension,
      dataUrl: dataUrl,
      nama: nama,
      nim: nim
    });

    statusEl.textContent = `File ${file.name} berhasil diupload untuk ${pertemuan}.`;
    statusEl.style.color = '#2f7131';

    fileInput.value = '';
    updateViewArea(pertemuan);
    saveUploadedFilesToStorage();
  };

  reader.readAsDataURL(file);
}

function updateViewArea(pertemuan) {
  const area = document.getElementById(`view-${pertemuan}`);
  const controls = document.getElementById(`upload-controls-${pertemuan}`);
  const statusEl = document.getElementById(`status-${pertemuan}`);
  const files = uploadedFiles[pertemuan];

  if (!files.length) {
    area.innerHTML = '';
    if (controls) controls.style.display = 'block';
    if (statusEl) statusEl.textContent = '';
    return;
  }

  area.innerHTML = files.map((item, index) => `
    <div class="view-item">
      <span>${index + 1}. ${item.name} (${item.nama})</span>
      <div style="display: flex; gap: 0.5rem; width: 100%; justify-content: center;">
        <button type="button" onclick="viewFile('${pertemuan}', ${index})">Lihat</button>
        <button type="button" onclick="deleteFile('${pertemuan}', ${index})" style="background: #c03838;">Hapus</button>
      </div>
    </div>
  `).join('');

  if (controls) controls.style.display = 'none';
}

function viewFile(pertemuan, index) {
  const fileObj = uploadedFiles[pertemuan][index];
  if (!fileObj) return;

  const extension = fileObj.ext;
  const dataUrl = fileObj.dataUrl;
  const mimeType = fileObj.type;

  function openModal(contentHtml) {
    const modal = document.createElement('div');
    modal.className = 'modal';

    modal.innerHTML = `
      <div class="modal-content">
        <h3>${fileObj.name} (${fileObj.nama} - ${fileObj.nim})</h3>
        ${contentHtml}
        <div style="display: flex; gap: 0.6rem; margin-top: 1rem; justify-content: flex-start;">
          <button class="modal-close-btn">Tutup</button>
        </div>
      </div>
    `;

    modal.querySelector('.modal-close-btn').addEventListener('click', () => {
      document.body.removeChild(modal);
    });

    document.body.appendChild(modal);
  }

  const viewPdf = extension === 'pdf';
  const viewText = mimeType && mimeType.startsWith('text/');
  const viewImage = mimeType && mimeType.startsWith('image/');

  if (viewPdf) {
    openModal(`<embed src="${dataUrl}" type="application/pdf" width="100%" height="400px" />`);
  } else if (viewImage) {
    openModal(`<img src="${dataUrl}" alt="${fileObj.name}" style="max-width: 100%; max-height: 400px;" />`);
  } else if (viewText) {
    fetch(dataUrl)
      .then(res => res.text())
      .then(text => {
        openModal(`<pre style="white-space: pre-wrap; word-wrap: break-word;">${text}</pre>`);
      });
  } else if (['doc', 'docx', 'zip'].includes(extension)) {
    openModal(`
      <p>Pratinjau tidak tersedia. Klik tombol unduh untuk membuka file di aplikasi anda.</p>
      <a href="${dataUrl}" download="${fileObj.name}" class="download-link">Unduh / Buka File</a>
    `);
  } else {
    openModal(`<p>Pratinjau tidak didukung untuk tipe ${mimeType || 'unknown'}.</p>`);
  }
}

function deleteFile(pertemuan, index) {
  if (!uploadedFiles[pertemuan] || uploadedFiles[pertemuan].length <= index) return;

  uploadedFiles[pertemuan].splice(index, 1);
  saveUploadedFilesToStorage();
  updateViewArea(pertemuan);

  const statusEl = document.getElementById(`status-${pertemuan}`);
  if (statusEl) {
    statusEl.textContent = `File berhasil dihapus dari ${pertemuan}.`;
    statusEl.style.color = '#c03838';
  }
}

window.addEventListener('DOMContentLoaded', () => {
  loadUploadedFilesFromStorage();
  generatePertemuanGrid();
});
