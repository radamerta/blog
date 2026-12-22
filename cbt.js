/**
 * =========================================================================
 * APLIKASI CBT RADAMERTA.ID (FRONTEND LOGIC - cbt.js v2.1)
 * Menghubungkan HTML/CSS GitHub Pages dengan Google Sign-In & Apps Script
 * Menyatu langsung di dalam halaman statis Blogger (/p/cbt.html) tanpa iframe
 * =========================================================================
 */
const CONFIG = {
  // Google Client ID dari Google Cloud Console (Project: CBT Radamerta)
  GOOGLE_CLIENT_ID: '375396764906-n73ghtgnsflth5b8vrlbltbiial8tv7o.apps.googleusercontent.com',

  // URL Web App (/exec) dari Google Apps Script
  APPS_SCRIPT_URL: 'https://script.google.com/macros/s/AKfycbzuPWGq9IHHGvh4Cxq0h2AsaeNS_0Pr8v6y_Wu1Ue_24_BSkwEXohmUqvpnLto9sbC2Ew/exec',

  // URL Blog Radamerta untuk menarik artikel label 'cbtcpns'
  BLOG_URL: 'https://www.radamerta.id',
  BLOG_LABEL: 'cbtcpns',

  // Avatar & Logo default resmi Radamerta jika akun Google tidak memiliki foto profil
  DEFAULT_LOGO: 'https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEgjPXv4L_mq0Q42zRIKibVggBEbkeKJ9-inFX57gWFsFdYQ6MgWzLi2bNoGd2vDhKGo7mIoPoh8doVdfFyhZLTfeUNlf1WImwh7bFa1rYhlRmr2OB3yfiDM1qHLO0vO3a56qGqf_I8NmGc-vntCArhaUliOY8mUMxvF7iJwrpr6RvbrNA/s1600/android-chrome-192x192.png'
};
// =========================================================================// STATE GLOBAL APLIKASI// =========================================================================const STATE = {
  user: null,               // { email, nama, foto, tglDaftar, tier }
  kuota: { batas: 2, terpakai: 0, sisa: 2 },
  paketList: [],            // Daftar paket aktif dari tab Paket
  riwayatUser: [],          // Riwayat ujian milik user yang sedang login
  allRanking: [],           // Data skor untuk tabel Ranking Top 10 & Bottom 10
  selectedPaket: null,      // Paket yang sedang dilihat di halaman Detail Paket
  activeExam: null,         // Sesi ujian berjalan { idPaket, judul, endTime, durasiMenit, soalList, jawaban, currentIndex }
  timerInterval: null,      // Interval hitung mundur timer
  pembahasanData: [],       // Daftar soal & pembahasan hasil ujian aktif
  pembahasanFilter: 'ALL',  // Filter tab pembahasan (ALL / TWK / TIU / TKP)
  pembahasanIndex: 0        // Indeks soal pembahasan yang sedang dilihat
};
// Kunci penyimpanan lokal browserconst STORAGE_KEYS = {
  USER: 'radamerta_cbt_user',
  ACTIVE_EXAM: 'radamerta_cbt_active_exam'
};
// =========================================================================// 1. INISIALISASI SAAT HALAMAN DIMUAT// =========================================================================
document.addEventListener('DOMContentLoaded', () => {
  setDynamicIndonesianDate();
  bindUIEvents();
  initGoogleSignIn();
  checkSavedSession();
});
// Menampilkan tanggal hari ini & sapaan waktu otomatis (Asia/Jakarta)function setDynamicIndonesianDate() {
  const now = new Date();
  const opsiTanggal = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric', timeZone: 'Asia/Jakarta' };
  const tglText = now.toLocaleDateString('id-ID', opsiTanggal);

  const elTopbarDate = document.getElementById('topbar-date');
  const elDashDate = document.getElementById('dash-date-badge');
  if (elTopbarDate) elTopbarDate.textContent = tglText;
  if (elDashDate) elDashDate.textContent = tglText;
}
function getGreetingByHour() {
  const jam = Number(new Date().toLocaleTimeString('en-GB', { hour: '2-digit', timeZone: 'Asia/Jakarta' }));
  if (jam >= 4 && jam < 11) return 'Selamat pagi';
  if (jam >= 11 && jam < 15) return 'Selamat siang';
  if (jam >= 15 && jam < 18) return 'Selamat sore';
  return 'Selamat malam';
}
// =========================================================================// 2. GOOGLE IDENTITY SERVICES (1-KLIK LOGIN GOOGLE)// =========================================================================function initGoogleSignIn() {
  const renderBtn = () => {
    if (window.google && google.accounts && google.accounts.id) {
      google.accounts.id.initialize({
        client_id: CONFIG.GOOGLE_CLIENT_ID,
        callback: handleGoogleCredentialResponse
      });

      const container = document.getElementById('google-btn-container');
      if (container) {
        google.accounts.id.renderButton(container, {
          theme: 'outline',
          size: 'large',
          type: 'standard',
          shape: 'pill',
          text: 'continue_with',
          logo_alignment: 'left',
          width: 300
        });
      }
    } else {
      setTimeout(renderBtn, 300);
    }
  };
  renderBtn();
}
async function handleGoogleCredentialResponse(response) {
  const statusBox = document.getElementById('login-status-msg');
  statusBox.textContent = 'Memverifikasi akun Google Anda...';
  statusBox.classList.remove('hidden');

  try {
    const res = await callAppsScript({
      action: 'login',
      credential: response.credential
    });

    if (res.status === 'success') {
      STATE.user = res.user;
      localStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(res.user));
      statusBox.classList.add('hidden');
      await enterAppDashboard();
    } else {
      statusBox.textContent = res.message || 'Gagal memverifikasi akun Google.';
    }
  } catch (err) {
    statusBox.textContent = 'Koneksi ke server gagal. Periksa koneksi internet atau deployment Apps Script.';
  }
}
// Mengecek apakah pengguna sudah login sebelumnya & apakah ada ujian yang belum selesaiasync function checkSavedSession() {
  const savedUser = localStorage.getItem(STORAGE_KEYS.USER);
  if (savedUser) {
    try {
      STATE.user = JSON.parse(savedUser);
      await enterAppDashboard();
    } catch (e) {
      localStorage.removeItem(STORAGE_KEYS.USER);
      switchMainView('view-landing');
    }
  } else {
    switchMainView('view-landing');
  }
}
// =========================================================================// 3. NAVIGASI UTAMA & SIDEBAR COLLAPSIBLE// =========================================================================function scrollToCbtTop() {
  const rootEl = document.getElementById('radamerta-cbt-root');
  if (rootEl) {
    const topPos = rootEl.getBoundingClientRect().top + window.scrollY - 12;
    window.scrollTo({ top: Math.max(0, topPos), behavior: 'smooth' });
  } else {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
}
function switchMainView(viewId) {
  document.querySelectorAll('#radamerta-cbt-root .app-view').forEach(el => el.classList.add('hidden'));
  const target = document.getElementById(viewId);
  if (target) target.classList.remove('hidden');
  scrollToCbtTop();
}
function switchSubPage(pageId) {
  document.querySelectorAll('#radamerta-cbt-root .app-page').forEach(el => el.classList.add('hidden'));
  const target = document.getElementById(pageId);
  if (target) target.classList.remove('hidden');

  // Tandai menu aktif di sidebar
  document.querySelectorAll('#radamerta-cbt-root .sidebar-nav .nav-item').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.target === pageId);
  });

  // Tutup drawer mobile jika terbuka
  const sidebar = document.getElementById('app-sidebar');
  if (sidebar) sidebar.classList.remove('mobile-open');

  // Muat konten spesifik saat sub-halaman dibuka
  if (pageId === 'page-informasi') {
    loadBloggerInfoArticles();
  } else if (pageId === 'page-ranking') {
    renderRankingTables();
  }

  scrollToCbtTop();
}
function bindUIEvents() {
  // Semua tombol ajakan di Landing Page menuju Halaman Login Split-Screen
  document.querySelectorAll('#radamerta-cbt-root .btn-go-login').forEach(btn => {
    btn.addEventListener('click', () => switchMainView('view-login'));
  });

  // Tombol kembali dari Login ke Landing Page
  const btnBackLanding = document.getElementById('btn-back-to-landing');
  if (btnBackLanding) {
    btnBackLanding.addEventListener('click', () => switchMainView('view-landing'));
  }

  // Accordion FAQ pada Landing Page (Pola Eduzaid)
  document.querySelectorAll('#radamerta-cbt-root [data-faq-toggle]').forEach(btn => {
    btn.addEventListener('click', () => {
      const targetId = btn.dataset.faqToggle;
      const body = document.getElementById(targetId);
      const isExpanded = btn.getAttribute('aria-expanded') === 'true';

      document.querySelectorAll('#accordionCbtFaq .accordion-button').forEach(b => {
        b.classList.add('collapsed');
        b.setAttribute('aria-expanded', 'false');
      });
      document.querySelectorAll('#accordionCbtFaq .accordion-collapse').forEach(c => {
        c.classList.remove('show');
      });

      if (!isExpanded && body) {
        btn.classList.remove('collapsed');
        btn.setAttribute('aria-expanded', 'true');
        body.classList.add('show');
      }
    });
  });

  // Toggle Hide (<<) dan Show (>>) Sidebar Desktop
  const btnToggleSidebar = document.getElementById('btn-toggle-sidebar');
  const sidebar = document.getElementById('app-sidebar');
  if (btnToggleSidebar && sidebar) {
    btnToggleSidebar.addEventListener('click', () => {
      sidebar.classList.toggle('collapsed');
      const isCollapsed = sidebar.classList.contains('collapsed');
      btnToggleSidebar.innerHTML = isCollapsed ? '&raquo;' : '&laquo;';
      btnToggleSidebar.setAttribute('aria-expanded', String(!isCollapsed));
    });
  }

  // Toggle Sidebar Mobile
  const btnMobileSidebar = document.getElementById('btn-mobile-sidebar');
  if (btnMobileSidebar && sidebar) {
    btnMobileSidebar.addEventListener('click', () => {
      sidebar.classList.toggle('mobile-open');
    });
  }

  // Navigasi Menu Sidebar
  document.querySelectorAll('#radamerta-cbt-root .sidebar-nav .nav-item[data-target]').forEach(btn => {
    btn.addEventListener('click', () => switchSubPage(btn.dataset.target));
  });

  // Dropdown Sidebar (Latihan Soal & Latihan Pilihan)
  document.querySelectorAll('#radamerta-cbt-root .nav-dropdown-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const subId = btn.dataset.dropdown;
      const submenu = document.getElementById(subId);
      if (submenu) {
        const isOpen = submenu.classList.toggle('open');
        btn.setAttribute('aria-expanded', String(isOpen));
      }
    });
  });

  // Tombol navigasi internal umum (data-nav)
  document.querySelectorAll('#radamerta-cbt-root [data-nav]').forEach(btn => {
    btn.addEventListener('click', () => switchSubPage(btn.dataset.nav));
  });

  // Tombol Mulai Latihan cepat di Dashboard
  const btnDashStart = document.getElementById('btn-dash-start');
  if (btnDashStart) {
    btnDashStart.addEventListener('click', () => {
      if (STATE.paketList.length > 0) {
        openPackageDetail(STATE.paketList[0].idPaket);
      }
    });
  }

  // Filter dropdown Ranking
  const filterRank = document.getElementById('filter-ranking-paket');
  if (filterRank) {
    filterRank.addEventListener('change', () => renderRankingTables());
  }

  // Tombol Mulai Kerjakan pada halaman Detail Paket
  const btnStartExam = document.getElementById('btn-confirm-start-exam');
  if (btnStartExam) {
    btnStartExam.addEventListener('click', () => initiateExamSession());
  }

  // Tombol Lanjutkan Ujian pada banner peringatan
  const btnResume = document.getElementById('btn-resume-exam');
  if (btnResume) {
    btnResume.addEventListener('click', () => resumeActiveExam());
  }

  // Tombol di Layar Ujian CAT (Sebelumnya, Simpan & Lanjutkan, Lewatkan, Dashboard, Selesai)
  const btnCatPrev = document.getElementById('btn-cat-prev');
  if (btnCatPrev) {
    btnCatPrev.addEventListener('click', () => handlePrevQuestion());
  }
  document.getElementById('btn-cat-save-next').addEventListener('click', () => handleSaveAndNext());
  document.getElementById('btn-cat-skip').addEventListener('click', () => handleSkipQuestion());
  document.getElementById('btn-cat-back-dash').addEventListener('click', () => confirmBackToDashboard());
  document.getElementById('btn-cat-finish').addEventListener('click', () => confirmFinishExam());

  // Tombol di Halaman Hasil & Pembahasan
  document.getElementById('btn-open-pembahasan-all').addEventListener('click', () => openPembahasanView('ALL'));
  document.querySelectorAll('#radamerta-cbt-root .pmb-filter-tabs .tab-btn').forEach(tab => {
    tab.addEventListener('click', (e) => {
      e.preventDefault();
      openPembahasanView(tab.dataset.subtest);
    });
  });
  document.getElementById('btn-pmb-prev').addEventListener('click', () => navigatePembahasan(-1));
  document.getElementById('btn-pmb-next').addEventListener('click', () => navigatePembahasan(1));

  // Logout
  document.getElementById('btn-logout').addEventListener('click', () => {
    showModal(
      'Keluar dari Akun',
      'Apakah Anda yakin ingin keluar dari sesi akun Google saat ini?',
      () => {
        localStorage.removeItem(STORAGE_KEYS.USER);
        STATE.user = null;
        switchMainView('view-landing');
      }
    );
  });
}
// =========================================================================// 4. MEMUAT DASHBOARD, PROFIL & PAKET SOAL DARI SERVER// =========================================================================async function enterAppDashboard() {
  switchMainView('view-app');
  switchSubPage('page-dashboard');
  renderUserProfile();
  checkUnfinishedExamInStorage();

  showLoader('Menyiapkan dashboard & data latihan...');
  try {
    const res = await callAppsScript({
      action: 'getDashboard',
      email: STATE.user.email
    });

    if (res.status === 'success') {
      STATE.kuota = res.kuota || { batas: 2, terpakai: 0, sisa: 2 };
      STATE.paketList = res.paket || [];
      STATE.riwayatUser = res.riwayat || [];
      STATE.allRanking = res.ranking || res.riwayat || [];

      renderQuotaAndStats();
      renderSidebarPackageMenus();
      renderDashboardPackages();
      renderRiwayatTable();
    }
  } catch (err) {
    console.error('Gagal memuat dashboard:', err);
  } finally {
    hideLoader();
  }
}
function renderUserProfile() {
  if (!STATE.user) return;
  const avatarUrl = STATE.user.foto && STATE.user.foto.trim() !== '' ? STATE.user.foto : CONFIG.DEFAULT_LOGO;
  const namaDepan = STATE.user.nama.split(' ')[0];

  const topbarImg = document.getElementById('topbar-avatar');
  topbarImg.src = avatarUrl;
  topbarImg.onerror = () => { topbarImg.src = CONFIG.DEFAULT_LOGO; };

  document.getElementById('topbar-username').textContent = namaDepan;
  document.getElementById('dash-greeting').textContent = `${getGreetingByHour()}, ${STATE.user.nama}!`;

  // Halaman Profil
  const profImg = document.getElementById('prof-avatar-img');
  profImg.src = avatarUrl;
  profImg.onerror = () => { profImg.src = CONFIG.DEFAULT_LOGO; };

  document.getElementById('prof-name').textContent = STATE.user.nama;
  document.getElementById('prof-email').textContent = STATE.user.email;
  document.getElementById('prof-joined').textContent = STATE.user.tglDaftar || '-';
  document.getElementById('prof-tier').textContent = STATE.user.tier || 'Free';
}
function renderQuotaAndStats() {
  const { batas, sisa } = STATE.kuota;
  document.getElementById('topbar-quota').textContent = `${sisa} / ${batas}`;
  document.getElementById('prof-quota').textContent = `${sisa} dari ${batas} percobaan tersisa hari ini`;

  const riwayat = STATE.riwayatUser;
  const totalDone = riwayat.length;
  let bestScore = 0;
  let sumScore = 0;
  let passedCount = 0;

  riwayat.forEach(item => {
    const skor = Number(item.total) || 0;
    if (skor > bestScore) bestScore = skor;
    sumScore += skor;
    if (item.statusPG === 'Lolos PG') passedCount++;
  });

  const avgScore = totalDone > 0 ? Math.round(sumScore / totalDone) : 0;
  const lastScore = totalDone > 0 ? riwayat[0].total : 0;
  const bestPercent = Math.round((bestScore / 550) * 100);

  document.getElementById('dash-best-score').textContent = bestScore;
  document.getElementById('dash-best-percent').textContent = `${bestPercent}% menuju skor maksimal`;
  document.getElementById('stat-total-done').textContent = totalDone;
  document.getElementById('stat-avg-score').textContent = avgScore;
  document.getElementById('stat-last-score').textContent = lastScore;
  document.getElementById('stat-pg-passed').textContent = `${passedCount}/${totalDone}`;

  // Latihan Terakhir di Dashboard (maksimal 3 terbaru)
  const recentContainer = document.getElementById('dash-recent-history');
  if (riwayat.length === 0) {
    recentContainer.innerHTML = '<p class="empty-state">Belum ada riwayat latihan.</p>';
  } else {
    recentContainer.innerHTML = riwayat.slice(0, 3).map(r => `
      <div class="modul-item">
        <div>
          <strong>${escapeHtml(r.judulPaket || r.idPaket)}</strong><br>
          <small>${escapeHtml(r.tanggal)} &bull; <span class="${r.statusPG === 'Lolos PG' ? 'badge-green' : 'badge-red'}">${r.statusPG}</span></small>
        </div>
        <div style="text-align:right;">
          <strong>${r.total}</strong><br>
          <button type="button" class="btn-link" onclick="openResultFromHistory('${r.idRiwayat}')">Rapor &raquo;</button>
        </div>
      </div>
    `).join('');
  }
}
function renderSidebarPackageMenus() {
  const menuSoal = document.getElementById('menu-latihan-soal');
  const menuPilihan = document.getElementById('menu-latihan-pilihan');
  const filterRank = document.getElementById('filter-ranking-paket');

  menuSoal.innerHTML = '';
  menuPilihan.innerHTML = '';
  filterRank.innerHTML = '<option value="ALL">Semua Paket Latihan</option>';

  STATE.paketList.forEach(pkt => {
    // Tambahkan ke dropdown filter Ranking
    const opt = document.createElement('option');
    opt.value = pkt.idPaket;
    opt.textContent = pkt.judul;
    filterRank.appendChild(opt);

    // Pisahkan ke submenu Latihan Soal vs Latihan Pilihan
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.textContent = pkt.judul;
    btn.addEventListener('click', () => openPackageDetail(pkt.idPaket));

    const jenisLower = String(pkt.jenis || '').toLowerCase();
    if (jenisLower.includes('pilihan')) {
      menuPilihan.appendChild(btn);
    } else {
      menuSoal.appendChild(btn);
    }
  });
}
function renderDashboardPackages() {
  const container = document.getElementById('dash-package-cards');
  if (STATE.paketList.length === 0) {
    container.innerHTML = '<p class="empty-state">Belum ada paket soal aktif di Spreadsheet.</p>';
    return;
  }

  container.innerHTML = STATE.paketList.slice(0, 6).map(pkt => `
    <div class="feature-card">
      <div class="detail-badges">
        <span class="badge-blue">${escapeHtml(pkt.kategori || 'CPNS')}</span>
        <span class="badge-gray">${escapeHtml(pkt.jenis || 'Try Out')}</span>
      </div>
      <h3>${escapeHtml(pkt.judul)}</h3>
      <p><small>Durasi ${pkt.durasi} menit &bull; Sistem CAT Standar BKN</small></p>
      <button type="button" class="btn btn-outline-primary btn-block" onclick="openPackageDetail('${pkt.idPaket}')">Buka Paket &raquo;</button>
    </div>
  `).join('');
}
// =========================================================================// 5. HALAMAN RANKING (10 NILAI TERTINGGI & 10 NILAI TERENDAH)// =========================================================================function renderRankingTables() {
  const selectedId = document.getElementById('filter-ranking-paket').value;
  let data = [...STATE.allRanking];

  if (selectedId !== 'ALL') {
    data = data.filter(row => String(row.idPaket) === String(selectedId));
  }

  const tbodyHigh = document.getElementById('tbody-rank-highest');
  const tbodyLow = document.getElementById('tbody-rank-lowest');

  if (data.length === 0) {
    const emptyRow = '<tr><td colspan="6" class="text-center">Belum ada data peserta pada paket ini.</td></tr>';
    tbodyHigh.innerHTML = emptyRow;
    tbodyLow.innerHTML = emptyRow;
    return;
  }

  const sortedHigh = [...data].sort((a, b) => Number(b.total) - Number(a.total)).slice(0, 10);
  const sortedLow = [...data].sort((a, b) => Number(a.total) - Number(b.total)).slice(0, 10);

  const buildRows = (list) => list.map((item, idx) => `
    <tr>
      <td><strong>${idx + 1}</strong></td>
      <td>${escapeHtml(item.nama || maskEmail(item.email))}</td>
      <td>${item.twk}</td>
      <td>${item.tiu}</td>
      <td>${item.tkp}</td>
      <td><strong>${item.total}</strong></td>
    </tr>
  `).join('');

  tbodyHigh.innerHTML = buildRows(sortedHigh);
  tbodyLow.innerHTML = buildRows(sortedLow);
}
// =========================================================================// 6. DETAIL PAKET ("Siap mengerjakan?") & VALIDASI KUOTA 2X/HARI// =========================================================================function openPackageDetail(idPaket) {
  const pkt = STATE.paketList.find(p => String(p.idPaket) === String(idPaket));
  if (!pkt) return;

  STATE.selectedPaket = pkt;
  switchSubPage('page-detail-paket');

  const pernahKerjakan = STATE.riwayatUser.some(r => String(r.idPaket) === String(idPaket));

  document.getElementById('detail-kategori').textContent = pkt.kategori || 'CPNS';
  document.getElementById('detail-jenis').textContent = pkt.jenis || 'Latihan Soal';
  document.getElementById('detail-status-kerjakan').textContent = pernahKerjakan ? 'Sudah pernah dikerjakan' : 'Belum mengerjakan';
  document.getElementById('detail-status-kerjakan').className = pernahKerjakan ? 'badge-green' : 'badge-red';
  document.getElementById('detail-judul-paket').textContent = pkt.judul;
  document.getElementById('detail-durasi').textContent = pkt.durasi;
  document.getElementById('detail-jumlah-soal').textContent = pkt.jumlahSoal || 'Sesuai Paket';

  // Identitas Peserta
  const detailAvatar = document.getElementById('detail-user-avatar');
  detailAvatar.src = STATE.user.foto && STATE.user.foto.trim() !== '' ? STATE.user.foto : CONFIG.DEFAULT_LOGO;
  detailAvatar.onerror = () => { detailAvatar.src = CONFIG.DEFAULT_LOGO; };

  document.getElementById('detail-user-name').textContent = STATE.user.nama;
  document.getElementById('detail-user-email').textContent = STATE.user.email;

  // Daftar Modul Subtes
  const modulContainer = document.getElementById('detail-modul-list');
  const isSingleSubtest = ['TWK', 'TIU', 'TKP'].includes(String(pkt.kategori).toUpperCase());

  if (isSingleSubtest) {
    modulContainer.innerHTML = `
      <div class="modul-item">
        <div><small>Materi Ujian</small><br><strong>${escapeHtml(pkt.judul)}</strong></div>
        <span class="badge-blue">Fokus Subtes</span>
      </div>`;
  } else {
    modulContainer.innerHTML = `
      <div class="modul-item"><div><small>Materi Ujian</small><br><strong>Tes Wawasan Kebangsaan (TWK)</strong></div><span class="badge-gray">PG 65</span></div>
      <div class="modul-item"><div><small>Materi Ujian</small><br><strong>Tes Intelegensia Umum (TIU)</strong></div><span class="badge-gray">PG 80</span></div>
      <div class="modul-item"><div><small>Materi Ujian</small><br><strong>Tes Karakteristik Pribadi (TKP)</strong></div><span class="badge-gray">PG 166</span></div>
    `;
  }

  // Validasi Kuota Harian (Maksimal 2x/hari)
  const btnStart = document.getElementById('btn-confirm-start-exam');
  const quotaWarn = document.getElementById('detail-quota-warning');

  if (STATE.kuota.sisa <= 0) {
    btnStart.disabled = true;
    btnStart.textContent = 'Kuota Harian Habis';
    quotaWarn.textContent = 'Kuota latihan harian (2x/hari) telah terpakai. Kembali lagi besok!';
    quotaWarn.style.color = '#dc2626';
  } else {
    btnStart.disabled = false;
    btnStart.textContent = 'Mulai Kerjakan';
    quotaWarn.textContent = `Sisa kuota hari ini: ${STATE.kuota.sisa} dari ${STATE.kuota.batas} percobaan`;
    quotaWarn.style.color = '#475569';
  }
}
// =========================================================================// 7. LAYAR UJIAN CAT (ANTI-PAUSE, ANTI-RESET, AUTO-SAVE JAWABAN)// =========================================================================async function initiateExamSession() {
  if (!STATE.selectedPaket) return;

  // Cek jika masih ada ujian lain yang aktif
  const existing = localStorage.getItem(STORAGE_KEYS.ACTIVE_EXAM);
  if (existing) {
    const parsed = JSON.parse(existing);
    if (parsed.endTime > Date.now()) {
      showModal(
        'Ujian Masih Berjalan',
        'Anda masih memiliki sesi ujian aktif yang belum selesai. Lanjutkan sesi tersebut terlebih dahulu?',
        () => resumeActiveExam()
      );
      return;
    }
  }

  showLoader('Mengunduh paket soal dari server...');
  try {
    const res = await callAppsScript({
      action: 'startExam',
      email: STATE.user.email,
      idPaket: STATE.selectedPaket.idPaket
    });

    if (res.status !== 'success') {
      hideLoader();
      showModal('Tidak Dapat Memulai', res.message || 'Kuota harian habis atau paket tidak tersedia.', null, true);
      return;
    }

    const durasiMenit = Number(STATE.selectedPaket.durasi) || 100;
    const endTime = Date.now() + durasiMenit * 60 * 1000;

    STATE.activeExam = {
      idPaket: STATE.selectedPaket.idPaket,
      judul: STATE.selectedPaket.judul,
      durasiMenit: durasiMenit,
      endTime: endTime,
      soalList: res.soal || [],
      jawaban: {},
      currentIndex: 0
    };

    saveActiveExamToStorage();
    hideLoader();
    launchCatWorkspace();
  } catch (err) {
    hideLoader();
    showModal('Kesalahan Koneksi', 'Gagal memuat soal. Periksa koneksi internet Anda.', null, true);
  }
}
function checkUnfinishedExamInStorage() {
  const saved = localStorage.getItem(STORAGE_KEYS.ACTIVE_EXAM);
  const banner = document.getElementById('active-exam-banner');
  if (!saved) {
    banner.classList.add('hidden');
    return;
  }

  try {
    const exam = JSON.parse(saved);
    STATE.activeExam = exam;

    if (Date.now() >= exam.endTime) {
      // Waktu sudah habis saat browser tertutup -> otomatis submit jawaban tersimpan
      banner.classList.add('hidden');
      submitExamToServer(true);
    } else {
      banner.classList.remove('hidden');
    }
  } catch (e) {
    localStorage.removeItem(STORAGE_KEYS.ACTIVE_EXAM);
  }
}
function resumeActiveExam() {
  if (!STATE.activeExam) return;
  if (Date.now() >= STATE.activeExam.endTime) {
    submitExamToServer(true);
    return;
  }
  launchCatWorkspace();
}
function launchCatWorkspace() {
  switchMainView('view-exam');
  document.getElementById('cat-user-name').textContent = STATE.user.nama;
  document.getElementById('cat-total-no').textContent = STATE.activeExam.soalList.length;

  renderCatNumberGrid();
  renderCatCurrentQuestion();
  startAntiResetTimer();
}
// Timer berbasis Timestamp End_Time (tidak ter-reset walau reload/kembali ke dashboard)function startAntiResetTimer() {
  if (STATE.timerInterval) clearInterval(STATE.timerInterval);

  const updateTick = () => {
    if (!STATE.activeExam) {
      clearInterval(STATE.timerInterval);
      return;
    }

    const sisaMs = STATE.activeExam.endTime - Date.now();
    if (sisaMs <= 0) {
      clearInterval(STATE.timerInterval);
      document.getElementById('cat-timer-display').textContent = '00:00:00';
      submitExamToServer(true);
      return;
    }

    const totalDetik = Math.floor(sisaMs / 1000);
    const jam = String(Math.floor(totalDetik / 3600)).padStart(2, '0');
    const menit = String(Math.floor((totalDetik % 3600) / 60)).padStart(2, '0');
    const detik = String(totalDetik % 60).padStart(2, '0');

    const timerBox = document.getElementById('cat-timer-box');
    document.getElementById('cat-timer-display').textContent = `${jam}:${menit}:${detik}`;

    // Peringatan merah jika waktu tersisa kurang dari 5 menit
    if (totalDetik <= 300) {
      timerBox.classList.add('warning');
    } else {
      timerBox.classList.remove('warning');
    }
  };

  updateTick();
  STATE.timerInterval = setInterval(updateTick, 1000);
}
function renderCatCurrentQuestion() {
  const exam = STATE.activeExam;
  const soal = exam.soalList[exam.currentIndex];
  if (!soal) return;

  const totalSoal = exam.soalList.length;
  const terjawabCount = Object.keys(exam.jawaban).length;

  document.getElementById('cat-current-no').textContent = soal.no;
  document.getElementById('cat-answered-count').textContent = `${terjawabCount} / ${totalSoal}`;
  document.getElementById('cat-progress-fill').style.width = `${Math.round((terjawabCount / totalSoal) * 100)}%`;

  // Atur status tombol Sebelumnya (disabled jika di nomor pertama)
  const btnPrev = document.getElementById('btn-cat-prev');
  if (btnPrev) {
    btnPrev.disabled = exam.currentIndex === 0;
  }

  const subtestNames = {
    TWK: 'Tes Wawasan Kebangsaan (TWK)',
    TIU: 'Tes Intelegensia Umum (TIU)',
    TKP: 'Tes Karakteristik Pribadi (TKP)'
  };
  document.getElementById('cat-subtest-badge').textContent = subtestNames[soal.subtes] || soal.subtes;
  document.getElementById('cat-q-text').textContent = soal.pertanyaan;

  const imgBox = document.getElementById('cat-q-image');
  if (soal.gambar && String(soal.gambar).trim() !== '') {
    imgBox.innerHTML = `<img src="${escapeHtml(soal.gambar)}" alt="Gambar Soal">`;
    imgBox.classList.remove('hidden');
  } else {
    imgBox.innerHTML = '';
    imgBox.classList.add('hidden');
  }

  // Render Opsi A - E
  const opsiContainer = document.getElementById('cat-options-container');
  const jawabanTersimpan = exam.jawaban[soal.no] || '';
  const hurufList = ['A', 'B', 'C', 'D', 'E'];

  opsiContainer.innerHTML = hurufList.map(huruf => {
    const teksOpsi = soal.opsi[huruf];
    if (!teksOpsi && teksOpsi !== 0) return '';
    const isSelected = jawabanTersimpan === huruf;
    return `
      <div class="option-card ${isSelected ? 'selected' : ''}" onclick="selectCatOption('${huruf}')">
        <div class="option-letter">${huruf}</div>
        <div class="option-text">${escapeHtml(String(teksOpsi))}</div>
      </div>
    `;
  }).join('');

  // Perbarui sorotan kotak aktif di Grid Navigasi Nomor
  document.querySelectorAll('#cat-number-grid .num-btn').forEach((btn, idx) => {
    const noSoal = exam.soalList[idx].no;
    btn.classList.toggle('active', idx === exam.currentIndex);
    btn.classList.toggle('answered', Boolean(exam.jawaban[noSoal]));
  });
}
function selectCatOption(huruf) {
  const exam = STATE.activeExam;
  const soal = exam.soalList[exam.currentIndex];
  exam.jawaban[soal.no] = huruf;
  saveActiveExamToStorage();
  renderCatCurrentQuestion();
}
function handlePrevQuestion() {
  const exam = STATE.activeExam;
  if (exam.currentIndex > 0) {
    exam.currentIndex--;
    saveActiveExamToStorage();
    renderCatCurrentQuestion();
  }
}
function handleSaveAndNext() {
  const exam = STATE.activeExam;
  saveActiveExamToStorage();
  if (exam.currentIndex < exam.soalList.length - 1) {
    exam.currentIndex++;
    renderCatCurrentQuestion();
  } else {
    confirmFinishExam();
  }
}
function handleSkipQuestion() {
  const exam = STATE.activeExam;
  if (exam.currentIndex < exam.soalList.length - 1) {
    exam.currentIndex++;
  } else {
    exam.currentIndex = 0;
  }
  saveActiveExamToStorage();
  renderCatCurrentQuestion();
}
function renderCatNumberGrid() {
  const exam = STATE.activeExam;
  const grid = document.getElementById('cat-number-grid');
  grid.innerHTML = exam.soalList.map((s, idx) => `
    <button type="button" class="num-btn" onclick="jumpToQuestion(${idx})">${s.no}</button>
  `).join('');
}
function jumpToQuestion(index) {
  STATE.activeExam.currentIndex = index;
  saveActiveExamToStorage();
  renderCatCurrentQuestion();
}
function saveActiveExamToStorage() {
  if (STATE.activeExam) {
    localStorage.setItem(STORAGE_KEYS.ACTIVE_EXAM, JSON.stringify(STATE.activeExam));
  }
}
// Konfirmasi kembali ke Dashboard dengan peringatan waktu tetap berjalanfunction confirmBackToDashboard() {
  showModal(
    'Kembali ke Dashboard?',
    'Perhatian: Waktu ujian tetap berjalan di latar belakang dan tidak akan ter-reset. Anda tetap dapat melanjutkan pengerjaan selama waktu belum habis.',
    () => {
      if (STATE.timerInterval) clearInterval(STATE.timerInterval);
      switchMainView('view-app');
      switchSubPage('page-dashboard');
      checkUnfinishedExamInStorage();
    }
  );
}
function confirmFinishExam() {
  const total = STATE.activeExam.soalList.length;
  const terjawab = Object.keys(STATE.activeExam.jawaban).length;
  const kosong = total - terjawab;

  showModal(
    'Selesaikan Ujian Sekarang?',
    `Anda telah menjawab ${terjawab} dari ${total} soal (${kosong} soal belum dijawab). Setelah diakhiri, jawaban akan dikunci dan skor langsung dihitung.`,
    () => submitExamToServer(false)
  );
}
// Kirim jawaban ke Apps Script untuk dinilai & simpan ke Spreadsheetasync function submitExamToServer(isAutoTimeout) {
  if (!STATE.activeExam) return;
  if (STATE.timerInterval) clearInterval(STATE.timerInterval);

  const exam = STATE.activeExam;
  const totalDurasiDetik = exam.durasiMenit * 60;
  const sisaDetik = Math.max(0, Math.floor((exam.endTime - Date.now()) / 1000));
  const terpakaiDetik = isAutoTimeout ? totalDurasiDetik : Math.max(1, totalDurasiDetik - sisaDetik);

  showLoader(isAutoTimeout ? 'Waktu habis! Mengirim jawaban tersimpan...' : 'Menghitung skor & menyusun rapor...');

  try {
    const res = await callAppsScript({
      action: 'submitExam',
      email: STATE.user.email,
      idPaket: exam.idPaket,
      jawaban: exam.jawaban,
      durasiDetik: terpakaiDetik
    });

    localStorage.removeItem(STORAGE_KEYS.ACTIVE_EXAM);
    STATE.activeExam = null;
    document.getElementById('active-exam-banner').classList.add('hidden');

    if (res.status === 'success') {
      STATE.pembahasanData = res.pembahasan || [];
      // Perbarui kuota & riwayat terbaru di latar belakang
      await refreshDashboardSilent();
      renderResultEvaluationPage(res.ringkasan, exam.judul, exam.idPaket);
      switchMainView('view-app');
      switchSubPage('page-hasil');
    } else {
      showModal('Gagal Menyimpan', res.message || 'Terjadi kendala saat menyimpan hasil ujian.', null, true);
    }
  } catch (err) {
    showModal('Koneksi Terputus', 'Gagal mengirim jawaban ke server. Silakan periksa koneksi internet dan coba lagi.', null, true);
  } finally {
    hideLoader();
  }
}
async function refreshDashboardSilent() {
  try {
    const res = await callAppsScript({ action: 'getDashboard', email: STATE.user.email });
    if (res.status === 'success') {
      STATE.kuota = res.kuota;
      STATE.riwayatUser = res.riwayat || [];
      STATE.allRanking = res.ranking || res.riwayat || [];
      renderQuotaAndStats();
      renderRiwayatTable();
    }
  } catch (e) { /* silent */ }
}
// =========================================================================// 8. RIWAYAT, EVALUASI HASIL, POSISI PESERTA, PRIORITAS BELAJAR & PEMBAHASAN// =========================================================================function renderRiwayatTable() {
  const tbody = document.getElementById('tbody-riwayat-user');
  if (STATE.riwayatUser.length === 0) {
    tbody.innerHTML = '<tr><td colspan="8" class="text-center">Belum ada riwayat pengerjaan.</td></tr>';
    return;
  }

  tbody.innerHTML = STATE.riwayatUser.map(r => `
    <tr>
      <td><small>${escapeHtml(r.tanggal)}</small></td>
      <td><strong>${escapeHtml(r.judulPaket || r.idPaket)}</strong></td>
      <td>${r.twk}</td>
      <td>${r.tiu}</td>
      <td>${r.tkp}</td>
      <td><strong>${r.total}</strong></td>
      <td><span class="${r.statusPG === 'Lolos PG' ? 'badge-green' : 'badge-red'}">${r.statusPG}</span></td>
      <td>
        <button type="button" class="btn btn-outline-primary" style="padding:0.35rem 0.75rem; min-height:auto; font-size:0.8rem;" onclick="openResultFromHistory('${r.idRiwayat}')">Detail &amp; Pembahasan</button>
      </td>
    </tr>
  `).join('');
}
async function openResultFromHistory(idRiwayat) {
  const targetRiwayat = STATE.riwayatUser.find(r => String(r.idRiwayat) === String(idRiwayat));
  if (!targetRiwayat) return;

  showLoader('Memuat rapor & pembahasan soal...');
  try {
    const res = await callAppsScript({
      action: 'getPembahasan',
      email: STATE.user.email,
      idRiwayat: idRiwayat
    });

    if (res.status === 'success') {
      STATE.pembahasanData = res.pembahasan || [];
      renderResultEvaluationPage(res.ringkasan, targetRiwayat.judulPaket || targetRiwayat.idPaket, targetRiwayat.idPaket, targetRiwayat.tanggal);
      switchSubPage('page-hasil');
    }
  } catch (err) {
    showModal('Gagal Memuat', 'Tidak dapat mengambil detail pembahasan.', null, true);
  } finally {
    hideLoader();
  }
}
function renderResultEvaluationPage(ringkasan, judulPaket, idPaket, tanggalText) {
  document.getElementById('res-total-score').textContent = ringkasan.total;
  document.getElementById('res-paket-badge').textContent = idPaket;
  document.getElementById('res-paket-title').textContent = judulPaket;
  document.getElementById('res-timestamp').textContent = `Dikerjakan pada ${tanggalText || 'Hari Ini'}`;

  const lolosAll = ringkasan.statusPG === 'Lolos PG';
  const pgBanner = document.getElementById('res-pg-banner');
  pgBanner.style.borderColor = lolosAll ? '#86efac' : '#fca5a5';
  pgBanner.style.background = lolosAll ? '#dcfce7' : '#fee2e2';
  document.getElementById('res-pg-title').textContent = lolosAll ? '✓ Lulus Passing Grade' : '✕ Belum Memenuhi Passing Grade';
  document.getElementById('res-pg-desc').textContent = lolosAll
    ? 'Seluruh subtes melampaui ambang batas kelulusan.'
    : 'Tingkatkan subtes yang masih berada di bawah ambang batas.';

  // Render 3 Kartu Subtes (TWK, TIU, TKP)
  const subtests = [
    { kode: 'TWK', nama: 'Tes Wawasan Kebangsaan', skor: Number(ringkasan.twk), pg: 65, maks: 150 },
    { kode: 'TIU', nama: 'Tes Intelegensia Umum', skor: Number(ringkasan.tiu), pg: 80, maks: 175 },
    { kode: 'TKP', nama: 'Tes Karakteristik Pribadi', skor: Number(ringkasan.tkp), pg: 166, maks: 225 }
  ];

  document.getElementById('res-subtest-cards').innerHTML = subtests.map(st => {
    const lulus = st.skor >= st.pg;
    const selisih = st.skor - st.pg;
    return `
      <div class="pg-mini-card">
        <div class="pg-mini-head">
          <span class="badge-subtest">${st.kode}</span>
          <span class="${lulus ? 'badge-green' : 'badge-red'}">${lulus ? 'Lulus' : 'Belum Lulus'}</span>
        </div>
        <div class="pg-mini-score"><strong>${st.skor}</strong> <small>/ PG ${st.pg}</small></div>
        <p><small>${st.nama}</small></p>
        <p><small style="color:${lulus ? '#16a34a' : '#dc2626'}; font-weight:600;">
          ${selisih >= 0 ? `+${selisih} poin di atas passing grade` : `${selisih} poin di bawah passing grade`}
        </small></p>
        <button type="button" class="btn btn-outline-primary btn-block" onclick="openPembahasanView('${st.kode}')">Lihat Pembahasan ${st.kode}</button>
      </div>
    `;
  }).join('');

  // Render Blok "Posisimu di antara peserta" (Top 5)
  const pesertaPaket = STATE.allRanking.filter(r => String(r.idPaket) === String(idPaket));
  const sorted = [...pesertaPaket].sort((a, b) => Number(b.total) - Number(a.total));
  const myIndex = sorted.findIndex(r => String(r.email).toLowerCase() === STATE.user.email.toLowerCase());
  const myRank = myIndex >= 0 ? myIndex + 1 : 1;
  const topScore = sorted.length > 0 ? Number(sorted[0].total) : Number(ringkasan.total);
  const diffFromTop = Math.max(0, topScore - Number(ringkasan.total));

  document.getElementById('res-my-rank').textContent = myRank;
  document.getElementById('res-rank-percentile').textContent = `Peringkat ${myRank} dari ${Math.max(1, sorted.length)} peserta`;
  document.getElementById('res-rank-diff').textContent = diffFromTop === 0 ? 'Kamu berada di peringkat tertinggi!' : `${diffFromTop} poin di bawah peringkat 1`;

  document.getElementById('tbody-res-top5').innerHTML = sorted.slice(0, 5).map((p, i) => `
    <tr>
      <td><strong>${i + 1}</strong></td>
      <td>${escapeHtml(p.nama || maskEmail(p.email))}</td>
      <td>${p.twk}</td>
      <td>${p.tiu}</td>
      <td>${p.tkp}</td>
      <td><strong>${p.total}</strong></td>
    </tr>
  `).join('');

  // Render Blok "Prioritas belajar" (diurutkan dari jarak terjauh di bawah PG)
  const prioritasSorted = [...subtests].sort((a, b) => (a.skor - a.pg) - (b.skor - b.pg));
  document.getElementById('res-priority-list').innerHTML = prioritasSorted.map((st, idx) => {
    const aman = st.skor >= st.pg;
    return `
      <div class="priority-item">
        <div class="detail-badges">
          <span class="badge-blue">#${idx + 1} ${st.kode}</span>
          <span class="${aman ? 'badge-green' : 'badge-amber'}">${aman ? 'Sudah aman, pertahankan' : `Kurang ${st.pg - st.skor} poin dari PG`}</span>
        </div>
        <div style="display:flex; gap:0.5rem; margin-top:0.5rem;">
          <button type="button" class="btn-link" onclick="openPembahasanView('${st.kode}')">Pembahasan</button>
          <button type="button" class="btn-link" onclick="switchSubPage('page-informasi')">Materi</button>
        </div>
      </div>
    `;
  }).join('');

  // Render Blok "Waktu Pengerjaanmu"
  const durDetik = Number(ringkasan.durasiDetik) || 0;
  const mnt = Math.floor(durDetik / 60);
  const dtk = durDetik % 60;
  document.getElementById('res-duration-text').textContent = `${mnt} mnt ${dtk} dtk`;

  const avgDetik = sorted.length > 0
    ? Math.round(sorted.reduce((acc, cur) => acc + (Number(cur.durasiDetik) || durDetik), 0) / sorted.length)
    : durDetik;
  const avgMnt = Math.floor(avgDetik / 60);
  const avgDtk = avgDetik % 60;
  document.getElementById('res-duration-compare').textContent = `Rata-rata peserta ${avgMnt} mnt ${avgDtk} dtk`;
}
// =========================================================================// 9. LAYAR PEMBAHASAN SOAL & KUNCI JAWABAN// =========================================================================function openPembahasanView(subtestFilter) {
  STATE.pembahasanFilter = subtestFilter || 'ALL';
  STATE.pembahasanIndex = 0;

  document.querySelectorAll('#radamerta-cbt-root .pmb-filter-tabs .tab-btn').forEach(tab => {
    const isActive = tab.dataset.subtest === STATE.pembahasanFilter;
    tab.classList.toggle('active', isActive);
    tab.setAttribute('aria-selected', String(isActive));
  });

  switchSubPage('page-pembahasan');
  renderPembahasanContent();
}
function getFilteredPembahasan() {
  if (STATE.pembahasanFilter === 'ALL') return STATE.pembahasanData;
  return STATE.pembahasanData.filter(item => item.subtes === STATE.pembahasanFilter);
}
function renderPembahasanContent() {
  const list = getFilteredPembahasan();
  const strip = document.getElementById('pmb-number-strip');

  if (list.length === 0) {
    strip.innerHTML = '<p>Tidak ada soal untuk kategori subtes ini.</p>';
    return;
  }

  // Strip nomor berwarna
  strip.innerHTML = list.map((item, idx) => {
    let cls = '';
    if (item.jawabanUser) {
      cls = item.poinDiperoleh > 0 ? 'correct' : 'wrong';
    }
    return `<button type="button" class="pmb-num-btn ${cls} ${idx === STATE.pembahasanIndex ? 'active' : ''}" onclick="selectPembahasanIndex(${idx})">${item.no}</button>`;
  }).join('');

  const activeItem = list[STATE.pembahasanIndex];
  document.getElementById('pmb-q-number').textContent = `Soal Nomor ${activeItem.no}`;
  document.getElementById('pmb-q-subtest').textContent = activeItem.subtes;
  document.getElementById('pmb-q-text').textContent = activeItem.pertanyaan;

  const imgBox = document.getElementById('pmb-q-image');
  if (activeItem.gambar && String(activeItem.gambar).trim() !== '') {
    imgBox.innerHTML = `<img src="${escapeHtml(activeItem.gambar)}" alt="Gambar Soal">`;
    imgBox.classList.remove('hidden');
  } else {
    imgBox.classList.add('hidden');
  }

  // Banner Status Jawaban Peserta
  const statusBanner = document.getElementById('pmb-q-status-banner');
  if (!activeItem.jawabanUser) {
    statusBanner.textContent = 'Tidak Dijawab (0 Poin)';
    statusBanner.style.background = '#f1f5f9';
    statusBanner.style.color = '#475569';
  } else if (activeItem.subtes === 'TKP') {
    statusBanner.textContent = `Jawaban Kamu: ${activeItem.jawabanUser} (+${activeItem.poinDiperoleh} Poin)`;
    statusBanner.style.background = '#eef5ff';
    statusBanner.style.color = '#1d7dfa';
  } else if (activeItem.jawabanUser === activeItem.kunci) {
    statusBanner.textContent = `✓ Jawaban Kamu Benar (${activeItem.jawabanUser}) — +5 Poin`;
    statusBanner.style.background = '#dcfce7';
    statusBanner.style.color = '#16a34a';
  } else {
    statusBanner.textContent = `✕ Jawaban Kamu: ${activeItem.jawabanUser} | Kunci Jawaban: ${activeItem.kunci}`;
    statusBanner.style.background = '#fee2e2';
    statusBanner.style.color = '#dc2626';
  }

  // Render Opsi A-E
  const hurufList = ['A', 'B', 'C', 'D', 'E'];
  document.getElementById('pmb-options-list').innerHTML = hurufList.map(h => {
    const teks = activeItem.opsi[h];
    if (!teks && teks !== 0) return '';

    let cardClass = 'option-card';
    let badgeTag = '';

    if (activeItem.subtes === 'TKP') {
      const bobotNilai = activeItem.bobot ? activeItem.bobot[h] : 0;
      badgeTag = `<span class="badge-blue" style="margin-left:auto;">Poin ${bobotNilai}</span>`;
      if (activeItem.jawabanUser === h) cardClass += ' selected';
    } else {
      if (h === activeItem.kunci) {
        cardClass += ' correct-answer';
        badgeTag = `<span class="badge-green" style="margin-left:auto;">Kunci</span>`;
      } else if (h === activeItem.jawabanUser) {
        cardClass += ' wrong-answer';
        badgeTag = `<span class="badge-red" style="margin-left:auto;">Jawabanmu</span>`;
      }
    }

    return `
      <div class="${cardClass}">
        <div class="option-letter">${h}</div>
        <div class="option-text">${escapeHtml(String(teks))}</div>
        ${badgeTag}
      </div>
    `;
  }).join('');

  document.getElementById('pmb-explanation-body').textContent = activeItem.pembahasan || 'Pembahasan belum tersedia untuk soal ini.';
}
function selectPembahasanIndex(idx) {
  STATE.pembahasanIndex = idx;
  renderPembahasanContent();
}
function navigatePembahasan(step) {
  const list = getFilteredPembahasan();
  const next = STATE.pembahasanIndex + step;
  if (next >= 0 && next < list.length) {
    STATE.pembahasanIndex = next;
    renderPembahasanContent();
  }
}
// =========================================================================// 10. FEED ARTIKEL BLOG RADAMERTA (LABEL: cbtcpns)// =========================================================================let bloggerFeedLoaded = false;
function loadBloggerInfoArticles() {
  if (bloggerFeedLoaded) return;
  const grid = document.getElementById('info-articles-grid');

  // Gunakan JSONP bawaan Blogger Feed agar bebas CORS
  window.handleBloggerFeedCallback = function (data) {
    bloggerFeedLoaded = true;
    const entries = (data.feed && data.feed.entry) ? data.feed.entry : [];
    if (entries.length === 0) {
      grid.innerHTML = `<p class="empty-state">Belum ada artikel berlabel <strong>${CONFIG.BLOG_LABEL}</strong> di Radamerta.id.</p>`;
      return;
    }

    grid.innerHTML = entries.map(entry => {
      const title = entry.title.$t;
      const linkObj = entry.link.find(l => l.rel === 'alternate');
      const url = linkObj ? linkObj.href : CONFIG.BLOG_URL;
      const published = new Date(entry.published.$t).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
      const rawSummary = entry.summary ? entry.summary.$t : (entry.content ? entry.content.$t : '');
      const cleanSnippet = rawSummary.replace(/<[^>]*>?/gm, '').substring(0, 120) + '...';

      return `
        <article class="feature-card">
          <small class="badge-blue">${published}</small>
          <h3 style="margin-top:0.5rem;">${escapeHtml(title)}</h3>
          <p><small>${escapeHtml(cleanSnippet)}</small></p>
          <a href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer" class="btn btn-outline-primary btn-block">Baca Artikel &nearr;</a>
        </article>
      `;
    }).join('');
  };

  const script = document.createElement('script');
  script.src = `${CONFIG.BLOG_URL}/feeds/posts/default/-/${CONFIG.BLOG_LABEL}?alt=json-in-script&max-results=12&callback=handleBloggerFeedCallback`;
  script.onerror = () => {
    grid.innerHTML = '<p class="empty-state">Gagal memuat daftar artikel dari Radamerta.id.</p>';
  };
  document.body.appendChild(script);
}
// =========================================================================// 11. HELPER KOMUNIKASI APPS SCRIPT, MODAL & LOADER// =========================================================================async function callAppsScript(payload) {
  const response = await fetch(CONFIG.APPS_SCRIPT_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify(payload)
  });
  return await response.json();
}
function showModal(title, message, onConfirm, singleButton = false) {
  const modal = document.getElementById('app-modal');
  const btnCancel = document.getElementById('btn-modal-cancel');
  const btnConfirm = document.getElementById('btn-modal-confirm');

  document.getElementById('modal-title').textContent = title;
  document.getElementById('modal-message').textContent = message;
  btnCancel.classList.toggle('hidden', singleButton);
  modal.classList.remove('hidden');

  btnCancel.onclick = () => modal.classList.add('hidden');
  btnConfirm.onclick = () => {
    modal.classList.add('hidden');
    if (typeof onConfirm === 'function') onConfirm();
  };
}
function showLoader(text) {
  document.getElementById('loader-text').textContent = text || 'Memproses...';
  document.getElementById('global-loader').classList.remove('hidden');
}
function hideLoader() {
  document.getElementById('global-loader').classList.add('hidden');
}
function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}
function maskEmail(email) {
  if (!email || !email.includes('@')) return 'Peserta';
  const [user, domain] = email.split('@');
  return user.slice(0, 3) + '***@' + domain;
}
