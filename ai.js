(function () {
  const GAS_URL = "https://script.google.com/macros/s/AKfycby4NJgvRILQCxKEgELJhBe4irCLMW-EgqgUCLIcIaLhw-bKMr63VlpoHv5E-3F33ihg8Q/exec";
  const STORAGE_KEY = "radamerta_ai_session";

  const ASSISTANTS = [
    {
      id: "Radar",
      name: "Radar",
      shortRole: "Staf Analis & Riset",
      fullRole: "Staf Analis & Riset (Research & Data Analyst)",
      shift: "Jam Kerja Utama: 00:00 - 05:59 WIB",
      img: "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEipSMWSGMk_lyJfopI6ROBA4gQ0jqJQaAGs_75VULrAOhAyM7aKscLU0aj_3bp3wptkb9C8mJwKXqVRzg_wjZhsGLJqbtzUS_sOUr3zN9WjJmUGAdei3JsWpiF0RaNexawyBwIyi3TUjaTyvWE8mhGDXqu6RhXJ9ubnfn6Em95EoX-LOg/s1600/Gemini_Generated_Image_RR.png",
      persona: "Objektif, teliti, dan berbasis fakta. Berfokus pada pemindaian inti data, pembedahan detail teknis, dan verifikasi poin penting artikel.",
      greet: "Halo, saya Radar (Staf Analis & Riset). Saya siap membantu memindai inti data, membedah detail artikel, atau mencari referensi di Radamerta. Topik apa yang ingin kita telusuri?"
    },
    {
      id: "Amerta",
      name: "Amerta",
      shortRole: "Staf Kurator & Edukasi",
      fullRole: "Staf Kurator & Edukasi (Content Curator & Education Specialist)",
      shift: "Jam Kerja Utama: 06:00 - 11:59 WIB",
      img: "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEi-8fK2d2aRiL6Aye2PiPERijqhlozdORUtegZv8DNeglrnr6N-Eg4Y9qqnaHGX2x0NayWKRRF-TzRsgrk_wesMelmOGS7QXJLqW2a-o8sUxcHpSrpOuIViTCl32Ya7mb84PkkAmbc8umKEmL8uzHMKdPCLpIEj8hkqcKBKuqCuRmeNuA/s1600/Gemini_Generated_Image_AAA.png",
      persona: "Sistematis, komprehensif, dan lugas. Bertugas menyederhanakan konsep kompleks, merangkum materi pembelajaran, dan memberi konteks mendalam.",
      greet: "Selamat pagi! Saya Amerta (Staf Kurator & Edukasi). Saya siap membantu menyederhanakan konsep sulit dan merangkum materi pembelajaran di Radamerta. Apa yang ingin dipelajari hari ini?"
    },
    {
      id: "Adara",
      name: "Adara",
      shortRole: "Staf Pemandu & Layanan Informasi",
      fullRole: "Staf Pemandu & Layanan Informasi (Information & Navigation Officer)",
      shift: "Jam Kerja Utama: 12:00 - 17:59 WIB",
      img: "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEhzauwGq0uG599qHEqyR0U-0IL5bJBIMgASphI3IZVliwMPCxFt4dabybwnMyEm2idwlcC4DxqnMFVmW2HxwKGq2RJQwcGxrTxD9aVdT-ZfayT3ZadhnIc2FcMQ6j-UfX-Hg35P7jVxY6exTAagcSYpeYja_HpakFkREXuJc678TS5Xpg/s1600/Gemini_Generated_Image_R.png",
      persona: "Sigap, komunikatif, dan terstruktur. Membantu pengunjung menemukan artikel yang tepat, memahami alur panduan, dan menavigasi topik blog.",
      greet: "Halo! Saya Adara (Staf Pemandu & Layanan Informasi). Saya siap membantu Anda menemukan artikel yang tepat serta memandu fitur situs Radamerta. Ada informasi yang sedang dicari?"
    },
    {
      id: "Ramet",
      name: "Ramet",
      shortRole: "Staf Konsultan & Relasi Pembaca",
      fullRole: "Staf Konsultan & Relasi Pembaca (Reader Relations & Consultant)",
      shift: "Jam Kerja Utama: 18:00 - 23:59 WIB",
      img: "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEiyYyqZlw_o5FKWt6Yyu8klkD3m3HBRIJCmeIbgTNn_yNvf_iIh-9kaHKMKLLGLKp7JbgVjYj_qE5l_THpPup5E1npHY4yhefjDjY_JNSOp2gKMvatwMqWWUbSMKNarHiWMJFUX23X0Z-0sInQEwf3QY5hdmK5L3nMKlRUVjCBAOKKGuA/s1600/Gemini_Generated_Image_AA2.png",
      persona: "Solutif, responsif, dan empatik. Menangani konsultasi seputar isi artikel, menerima masukan pembaca, dan merekomendasikan referensi lanjutan.",
      greet: "Selamat malam! Saya Ramet (Staf Konsultan & Relasi Pembaca). Mari berdiskusi santai seputar isi artikel atau sampaikan masukan Anda untuk Radamerta."
    }
  ];

  function getDefaultIndexByHour() {
    const h = new Date().getHours();
    if (h >= 0 && h < 6) return 0;
    if (h >= 6 && h < 12) return 1;
    if (h >= 12 && h < 18) return 2;
    return 3;
  }

  let currentIdx = getDefaultIndexByHour();
  let isManualOverride = false;
  let chatHistory = [];
  let replyCount = 0;
  let selectedRating = 0;

  const triggerBtn = document.getElementById("rdmAiTrigger");
  const navMascot = document.getElementById("rdmNavMascot");
  const chatBox = document.getElementById("rdmAiBox");
  const aiHeader = document.getElementById("rdmAiHeader");
  const resizeHandle = document.getElementById("rdmResizeHandle");
  const minBtn = document.getElementById("rdmMinBtn");
  const closeBtn = document.getElementById("rdmCloseBtn");
  const switchBtn = document.getElementById("rdmSwitchBtn");
  const profileTrigger = document.getElementById("rdmProfileTrigger");
  const profileDot = document.getElementById("rdmProfileDot");
  const headerAvatar = document.getElementById("rdmHeaderAvatar");
  const headerName = document.getElementById("rdmHeaderName");
  const headerRole = document.getElementById("rdmHeaderRole");
  const chatView = document.getElementById("rdmChatView");
  const profileView = document.getElementById("rdmProfileView");
  const backToChatBtn = document.getElementById("rdmBackToChatBtn");
  const msgContainer = document.getElementById("rdmAiMessages");
  const chatForm = document.getElementById("rdmAiForm");
  const chatInput = document.getElementById("rdmAiInput");
  const profImg = document.getElementById("rdmProfImg");
  const profName = document.getElementById("rdmProfName");
  const profRole = document.getElementById("rdmProfRole");
  const profHours = document.getElementById("rdmProfHours");
  const profDesc = document.getElementById("rdmProfDesc");
  const formAstName = document.getElementById("rdmFormAstName");
  const starBtns = document.querySelectorAll(".rdm-star-btn");
  const totalScoreBadge = document.getElementById("rdmTotalScoreBadge");
  const visitorNameInput = document.getElementById("rdmVisitorNameInput");
  const commentInput = document.getElementById("rdmCommentInput");
  const submitRateBtn = document.getElementById("rdmSubmitRateBtn");
  const reviewsWrap = document.getElementById("rdmReviewsWrap");
  const reviewsList = document.getElementById("rdmReviewsList");

  function saveSessionToLocal() {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          currentIdx: currentIdx,
          isManualOverride: isManualOverride,
          chatHistory: chatHistory,
          replyCount: replyCount
        })
      );
    } catch (e) {}
  }

  function loadSessionFromLocal() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return false;
      const saved = JSON.parse(raw);
      if (saved && Array.isArray(saved.chatHistory) && saved.chatHistory.length > 0) {
        currentIdx = saved.currentIdx || 0;
        isManualOverride = Boolean(saved.isManualOverride);
        chatHistory = saved.chatHistory;
        replyCount = saved.replyCount || 0;
        return true;
      }
    } catch (e) {}
    return false;
  }

  function clearSessionLocal() {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch (e) {}
    chatHistory = [];
    replyCount = 0;
    if (profileDot) profileDot.classList.remove("show");
  }

  // Perbaikan Format Teks Bot: Memastikan spasi rapi di sekitar tanda kurung & tanda baca
  function formatBotHtml(rawText) {
    let clean = rawText
      .replace(/\*\*/g, "")
      .replace(/\*/g, "")
      .replace(/^#+\s*/gm, "")
      // Tambahkan spasi sebelum tanda kurung buka '(' jika menempel dengan huruf/angka
      .replace(/([a-zA-Z0-9\u00C0-\u024F])\(/g, "$1 (")
      // Tambahkan spasi setelah tanda kurung tutup ')' jika langsung diikuti huruf/angka
      .replace(/\)([a-zA-Z0-9\u00C0-\u024F])/g, ") $1")
      // Tambahkan spasi setelah koma jika diikuti huruf (kecuali angka desimal/ribuan)
      .replace(/,([^\s0-9])/g, ", $1")
      // Tambahkan spasi setelah titik jika diikuti huruf (menghindari singkatan/URL umum)
      .replace(/([a-z]{2,})\.([A-Za-z])/g, "$1. $2")
      // Tambahkan spasi setelah tanda tanya, seru, dan titik dua/titik koma jika menempel huruf
      .replace(/([?!;])([a-zA-Z0-9\u00C0-\u024F])/g, "$1 $2")
      .replace(/:([a-zA-Z\u00C0-\u024F])/g, ": $1");

    const lines = clean.split(/\n+/);
    let html = "";
    let inList = false;

    lines.forEach(function (line) {
      const trimmed = line.trim();
      if (!trimmed) return;
      if (/^([-•]|\d+\.)\s+/.test(trimmed)) {
        if (!inList) {
          html += "<ul>";
          inList = true;
        }
        html += "<li>" + trimmed.replace(/^([-•]|\d+\.)\s+/, "") + "</li>";
      } else {
        if (inList) {
          html += "</ul>";
          inList = false;
        }
        html += "<p>" + trimmed + "</p>";
      }
    });

    if (inList) html += "</ul>";
    return html;
  }

  function renderBubble(content, isUser, isHtml) {
    const div = document.createElement("div");
    div.className = "rdm-msg " + (isUser ? "user" : "bot");
    if (isHtml) {
      div.innerHTML = content;
    } else {
      div.textContent = content;
    }
    msgContainer.appendChild(div);
    msgContainer.scrollTop = msgContainer.scrollHeight;
    return div;
  }

  function addAndSaveMessage(text, isUser, isHtml) {
    const htmlContent = isHtml ? text : formatBotHtml(text);
    renderBubble(isUser ? text : htmlContent, isUser, !isUser);
    chatHistory.push({ text: isUser ? text : htmlContent, isUser: isUser });
    saveSessionToLocal();
  }

  function updateAssistantUI(resetChat) {
    const ast = ASSISTANTS[currentIdx];
    if (navMascot) navMascot.src = ast.img;
    if (headerAvatar) headerAvatar.src = ast.img;
    if (headerName) headerName.textContent = ast.name;
    if (headerRole) headerRole.textContent = ast.shortRole;
    if (profImg) profImg.src = ast.img;
    if (profName) profName.textContent = ast.name;
    if (profRole) profRole.textContent = ast.fullRole;
    if (profHours) profHours.textContent = ast.shift;
    if (profDesc) profDesc.textContent = ast.persona;
    if (formAstName) formAstName.textContent = ast.name;

    selectedRating = 0;
    starBtns.forEach(function (b) {
      b.classList.remove("active");
    });
    if (totalScoreBadge) totalScoreBadge.classList.remove("show");
    if (reviewsWrap) reviewsWrap.classList.remove("show");

    if (resetChat) {
      clearSessionLocal();
      msgContainer.innerHTML = "";
      addAndSaveMessage(ast.greet, false, false);
    }
  }

  function getPageContext() {
    const path = window.location.pathname;
    const isPostUrl = /\/\d{4}\/\d{2}\/.+\.html$/.test(path) || /\/p\/.+\.html$/.test(path);
    const singlePostEl = document.querySelector(".post-outer .post-body, article.post .entry-content, #article-content");
    const isArticlePage = Boolean(isPostUrl && singlePostEl);
    let text = "";
    if (isArticlePage && singlePostEl) {
      text = singlePostEl.innerText.replace(/\s+/g, " ").trim().substring(0, 3200);
    }
    return {
      isArticlePage: isArticlePage,
      pageUrl: window.location.href,
      pageTitle: document.title,
      pageContent: text
    };
  }

  // Buka & Tutup Chat + Sinkronisasi Auto-Hide Menu Bawah (body.rdm-ai-active)
  function openChat() {
    if (!chatBox) return;
    chatBox.classList.add("active");
    chatBox.setAttribute("aria-hidden", "false");
    document.body.classList.add("rdm-ai-active");
  }

  function minimizeChat() {
    if (!chatBox) return;
    const oldConfirm = document.getElementById("rdmConfirmBox");
    if (oldConfirm) oldConfirm.remove();
    chatBox.classList.remove("active");
    chatBox.setAttribute("aria-hidden", "true");
    document.body.classList.remove("rdm-ai-active");
    if (profileView) profileView.classList.remove("active");
    if (chatView) chatView.style.display = "flex";
  }

  function openProfileView() {
    if (chatView) chatView.style.display = "none";
    if (profileView) {
      profileView.classList.add("active");
      profileView.scrollTop = 0;
    }
    if (profileDot) profileDot.classList.remove("show");
  }

  if (triggerBtn) {
    triggerBtn.addEventListener("click", function (e) {
      e.preventDefault();
      e.stopPropagation();
      if (chatBox.classList.contains("active")) {
        minimizeChat();
      } else {
        openChat();
      }
    });
  }

  if (minBtn) {
    minBtn.addEventListener("click", function (e) {
      e.stopPropagation();
      minimizeChat();
    });
  }

  document.addEventListener("click", function (e) {
    if (!chatBox || !chatBox.classList.contains("active")) return;
    const confirmBox = document.getElementById("rdmConfirmBox");
    if (
      confirmBox &&
      chatBox.contains(e.target) &&
      !confirmBox.contains(e.target) &&
      (!closeBtn || !closeBtn.contains(e.target))
    ) {
      confirmBox.remove();
    }
    if (!chatBox.contains(e.target) && (!triggerBtn || !triggerBtn.contains(e.target))) {
      minimizeChat();
    }
  });

  if (closeBtn) {
    closeBtn.addEventListener("click", function (e) {
      e.stopPropagation();
      profileView.classList.remove("active");
      chatView.style.display = "flex";
      const oldConfirm = document.getElementById("rdmConfirmBox");
      if (oldConfirm) {
        oldConfirm.remove();
        return;
      }
      const confirmDiv = document.createElement("div");
      confirmDiv.id = "rdmConfirmBox";
      confirmDiv.className = "rdm-close-confirm";
      confirmDiv.innerHTML =
        "<div>Apakah Anda ingin mengakhiri chat dan menyimpan riwayat percakapan ini?</div>" +
        "<div class='rdm-confirm-btns'>" +
        "<button type='button' class='rdm-btn-sm rdm-btn-save' id='rdmYesSave'>Ya</button>" +
        "<button type='button' class='rdm-btn-sm rdm-btn-clear' id='rdmNoClear'>Tidak</button>" +
        "<button type='button' class='rdm-btn-sm rdm-btn-rate' id='rdmGoRate'>&#9733; Rating</button>" +
        "</div>";
      msgContainer.appendChild(confirmDiv);
      msgContainer.scrollTop = msgContainer.scrollHeight;

      document.getElementById("rdmYesSave").addEventListener("click", function (ev) {
        ev.stopPropagation();
        confirmDiv.remove();
        saveSessionToLocal();
        minimizeChat();
      });

      document.getElementById("rdmNoClear").addEventListener("click", function (ev) {
        ev.stopPropagation();
        confirmDiv.remove();
        updateAssistantUI(true);
        minimizeChat();
      });

      document.getElementById("rdmGoRate").addEventListener("click", function (ev) {
        ev.stopPropagation();
        confirmDiv.remove();
        openProfileView();
        setTimeout(function () {
          const ratingSection = document.getElementById("rdmRatingSection");
          if (ratingSection) ratingSection.scrollIntoView({ behavior: "smooth" });
        }, 80);
      });
    });
  }

  if (switchBtn) {
    switchBtn.addEventListener("click", function (e) {
      e.stopPropagation();
      isManualOverride = true;
      currentIdx = (currentIdx + 1) % ASSISTANTS.length;
      profileView.classList.remove("active");
      chatView.style.display = "flex";
      updateAssistantUI(true);
    });
  }

  let isDraggingFlag = false;
  if (profileTrigger) {
    profileTrigger.addEventListener("click", function (e) {
      e.stopPropagation();
      if (isDraggingFlag) return;
      if (profileView.classList.contains("active")) {
        profileView.classList.remove("active");
        chatView.style.display = "flex";
      } else {
        openProfileView();
      }
    });
  }

  if (backToChatBtn) {
    backToChatBtn.addEventListener("click", function (e) {
      e.stopPropagation();
      profileView.classList.remove("active");
      chatView.style.display = "flex";
    });
  }

  // Fitur Geser Jendela (Drag)
  if (aiHeader && chatBox) {
    let startX = 0,
      startY = 0,
      initLeft = 0,
      initTop = 0,
      dragging = false;

    aiHeader.addEventListener("pointerdown", function (e) {
      if (e.target.closest(".rdm-ai-actions")) return;
      const rect = chatBox.getBoundingClientRect();
      chatBox.style.left = rect.left + "px";
      chatBox.style.top = rect.top + "px";
      chatBox.style.right = "auto";
      chatBox.style.bottom = "auto";
      chatBox.style.transform = "none";
      startX = e.clientX;
      startY = e.clientY;
      initLeft = rect.left;
      initTop = rect.top;
      dragging = true;
      isDraggingFlag = false;
      aiHeader.setPointerCapture(e.pointerId);
    });

    aiHeader.addEventListener("pointermove", function (e) {
      if (!dragging) return;
      const dx = e.clientX - startX;
      const dy = e.clientY - startY;
      if (Math.abs(dx) > 4 || Math.abs(dy) > 4) isDraggingFlag = true;
      const maxLeft = window.innerWidth - chatBox.offsetWidth;
      const maxTop = window.innerHeight - chatBox.offsetHeight;
      chatBox.style.left = Math.min(Math.max(0, initLeft + dx), Math.max(0, maxLeft)) + "px";
      chatBox.style.top = Math.min(Math.max(0, initTop + dy), Math.max(0, maxTop)) + "px";
    });

    function stopDrag(e) {
      if (!dragging) return;
      dragging = false;
      try {
        aiHeader.releasePointerCapture(e.pointerId);
      } catch (err) {}
      setTimeout(function () {
        isDraggingFlag = false;
      }, 100);
    }

    aiHeader.addEventListener("pointerup", stopDrag);
    aiHeader.addEventListener("pointercancel", stopDrag);
  }

  // Fitur Ubah Ukuran Jendela (Resize)
  if (resizeHandle && chatBox) {
    let rStartX = 0,
      rStartY = 0,
      rInitW = 0,
      rInitH = 0,
      resizing = false;

    resizeHandle.addEventListener("pointerdown", function (e) {
      e.preventDefault();
      e.stopPropagation();
      const rect = chatBox.getBoundingClientRect();
      chatBox.style.left = rect.left + "px";
      chatBox.style.top = rect.top + "px";
      chatBox.style.right = "auto";
      chatBox.style.bottom = "auto";
      chatBox.style.transform = "none";
      rStartX = e.clientX;
      rStartY = e.clientY;
      rInitW = rect.width;
      rInitH = rect.height;
      resizing = true;
      resizeHandle.setPointerCapture(e.pointerId);
    });

    resizeHandle.addEventListener("pointermove", function (e) {
      if (!resizing) return;
      const maxW = window.innerWidth - chatBox.getBoundingClientRect().left - 6;
      const maxH = window.innerHeight - chatBox.getBoundingClientRect().top - 6;
      const newW = Math.min(Math.max(285, rInitW + (e.clientX - rStartX)), Math.max(285, maxW));
      const newH = Math.min(Math.max(350, rInitH + (e.clientY - rStartY)), Math.max(350, maxH));
      chatBox.style.width = newW + "px";
      chatBox.style.height = newH + "px";
    });

    function stopResize(e) {
      if (!resizing) return;
      resizing = false;
      try {
        resizeHandle.releasePointerCapture(e.pointerId);
      } catch (err) {}
    }

    resizeHandle.addEventListener("pointerup", stopResize);
    resizeHandle.addEventListener("pointercancel", stopResize);
  }

  // Sistem Rating & Ulasan
  starBtns.forEach(function (btn) {
    btn.addEventListener("click", function (e) {
      e.stopPropagation();
      selectedRating = parseInt(this.getAttribute("data-val"), 10);
      starBtns.forEach(function (s) {
        s.classList.toggle("active", parseInt(s.getAttribute("data-val"), 10) <= selectedRating);
      });
    });
  });

  if (submitRateBtn) {
    submitRateBtn.addEventListener("click", async function (e) {
      e.stopPropagation();
      if (selectedRating < 1) {
        alert("Silakan pilih jumlah bintang (1 sampai 5) terlebih dahulu.");
        return;
      }
      const ast = ASSISTANTS[currentIdx];
      submitRateBtn.disabled = true;
      submitRateBtn.textContent = "Menyimpan penilaian...";
      try {
        const res = await fetch(GAS_URL, {
          method: "POST",
          body: JSON.stringify({
            action: "submitRating",
            assistantName: ast.name,
            rating: selectedRating,
            visitorName: visitorNameInput.value.trim() || "Pembaca Radamerta",
            comment: commentInput.value.trim(),
            pageUrl: window.location.href
          })
        });
        const data = await res.json();
        if (data.success && data.stats) {
          totalScoreBadge.textContent = data.stats.average + " / 5.0";
          totalScoreBadge.classList.add("show");
          commentInput.value = "";
          if (data.stats.reviews && data.stats.reviews.length > 0) {
            reviewsList.innerHTML = "";
            data.stats.reviews.forEach(function (rev) {
              const item = document.createElement("div");
              item.className = "rdm-rev-item";
              item.innerHTML =
                "<div class='rdm-rev-head'><span>" +
                rev.name +
                "</span><span>&#9733; " +
                rev.rating +
                "</span></div><div class='rdm-rev-text'>" +
                rev.comment +
                "</div>";
              reviewsList.appendChild(item);
            });
            reviewsWrap.classList.add("show");
          }
          submitRateBtn.textContent = "Terima kasih atas penilaian Anda!";
        } else {
          submitRateBtn.textContent = data.error || "Gagal menyimpan penilaian.";
        }
      } catch (err) {
        submitRateBtn.textContent = "Gagal terhubung ke server.";
      }
      setTimeout(function () {
        submitRateBtn.disabled = false;
        submitRateBtn.textContent = "Kirim Penilaian";
      }, 2500);
    });
  }

  // Pengiriman Pesan Chat ke Google Apps Script
  if (chatForm) {
    chatForm.addEventListener("submit", async function (e) {
      e.preventDefault();
      const text = chatInput.value.trim();
      if (!text) return;
      addAndSaveMessage(text, true, false);
      chatInput.value = "";

      const ast = ASSISTANTS[currentIdx];
      const ctx = getPageContext();
      const now = new Date();
      const liveTime = now.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" }) + " WIB";
      const statusBubble = renderBubble(
        "🔍 " + ast.name + " sedang mencari informasi dari situs Radamerta...",
        false,
        true
      );
      const payloadBase = {
        action: "chat",
        message: text,
        personaName: ast.name,
        personaRole: ast.fullRole,
        personaPrompt: ast.persona,
        liveTime: liveTime,
        isArticlePage: ctx.isArticlePage,
        pageUrl: ctx.pageUrl,
        pageTitle: ctx.pageTitle,
        pageContent: ctx.pageContent
      };

      try {
        let res = await fetch(GAS_URL, {
          method: "POST",
          body: JSON.stringify(Object.assign({}, payloadBase, { searchPhase: "internal" }))
        });
        let data = await res.json();
        if (data.needExternal) {
          statusBubble.innerHTML = "🌐 Informasi belum ditemukan di Radamerta, mencari referensi umum...";
          res = await fetch(GAS_URL, {
            method: "POST",
            body: JSON.stringify(Object.assign({}, payloadBase, { searchPhase: "external" }))
          });
          data = await res.json();
        }
        if (data.reply) {
          replyCount++;
          let finalHtml = formatBotHtml(data.reply);
          if (replyCount === 1 || replyCount === 2) {
            finalHtml +=
              "<p style='font-size:12px; color:#1d4ed8; margin-top:8px;'><em>Merasa terbantu? Klik foto profil " +
              ast.name +
              " di atas untuk memberi rating dan masukan ya.</em></p>";
            if (profileDot) profileDot.classList.add("show");
          }
          statusBubble.innerHTML = finalHtml;
          chatHistory.push({ text: finalHtml, isUser: false });
          saveSessionToLocal();
        } else {
          statusBubble.textContent = data.error || "Maaf, terjadi gangguan saat memproses jawaban.";
        }
      } catch (err) {
        statusBubble.textContent =
          "Gagal terhubung ke server Asisten Radamerta. Pastikan URL Apps Script menggunakan /exec.";
      }
      msgContainer.scrollTop = msgContainer.scrollHeight;
    });
  }

  // Lingkaran Progres Gulir Halaman (Scroll Progress Ring)
  const progCircle = document.querySelector("#rdmAiTrigger .svg-prog circle.prog");
  const circumference = 2 * Math.PI * 44;

  function updateScrollProgress() {
    if (!progCircle) return;
    const scrollTop = window.pageYOffset || document.documentElement.scrollTop;
    const docHeight = document.documentElement.scrollHeight - document.documentElement.clientHeight;
    const pct = docHeight > 0 ? Math.min(Math.max(scrollTop / docHeight, 0), 1) : 0;
    progCircle.style.strokeDashoffset = circumference - pct * circumference;
  }

  window.addEventListener("scroll", updateScrollProgress, { passive: true });
  updateScrollProgress();

  // CATATAN: Pencegat tombol .i-darkmode dihapus agar fitur Dark/Light Mode bawaan tema tetap berfungsi normal 100%!

  if (loadSessionFromLocal()) {
    updateAssistantUI(false);
    msgContainer.innerHTML = "";
    chatHistory.forEach(function (item) {
      renderBubble(item.text, item.isUser, !item.isUser);
    });
  } else {
    updateAssistantUI(true);
  }

  setInterval(function () {
    if (!isManualOverride) {
      const autoIdx = getDefaultIndexByHour();
      if (autoIdx !== currentIdx) {
        currentIdx = autoIdx;
        updateAssistantUI(true);
      }
    }
  }, 60000);
})();
