(function () {
  "use strict";

  const cfg = window.APP_CONFIG || {};
  const localData = window.LOCAL_COURSE_DATA || { profile: {}, courses: [] };
  const STYLE_STORAGE_KEY = "lecturerCourseHubStyle";
  const STYLE_PRESETS = {
    classic: { label: "Xanh chuyên nghiệp" },
    midnight: { label: "Tối hiện đại" },
    editorial: { label: "Học thuật tối giản" }
  };
  const state = {
    data: localData,
    query: "",
    activeCourseId: "",
    activeTab: "overview",
    activeProfileTab: "profile-overview",
    visualStyle: "classic"
  };
  const $ = (id) => document.getElementById(id);

  function esc(value) {
    return String(value == null ? "" : value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");
  }

  function safeUrl(url) {
    const value = String(url || "").trim();
    if (!value || value === "#" || /REPLACE_/i.test(value)) return "#";
    if (/^(https?:|mailto:|tel:)/i.test(value)) return value;
    if (/^[a-z0-9_./%\-]+$/i.test(value)) return value;
    return "#";
  }

  function driveFileId(url) {
    const value = String(url || "").trim();
    if (!value || value === "#") return "";
    const filePathMatch = value.match(/drive\.google\.com\/file\/d\/([^/?#]+)/i);
    const queryIdMatch = value.match(/[?&]id=([^&#]+)/i);
    const rawId = filePathMatch ? filePathMatch[1] : (queryIdMatch ? queryIdMatch[1] : "");
    if (!rawId) return "";
    try {
      return decodeURIComponent(rawId).replace(/\s+/g, "");
    } catch (_) {
      return rawId.replace(/\s+/g, "");
    }
  }

  function driveImageCandidates(url) {
    const value = String(url || "").trim();
    if (!value || value === "#") return [];
    const fileId = driveFileId(value);
    if (!fileId) {
      const direct = safeUrl(value);
      return direct === "#" ? [] : [direct];
    }
    const id = encodeURIComponent(fileId);
    const cache = Date.now();
    return [
      "https://drive.google.com/thumbnail?id=" + id + "&sz=w1200&_cb=" + cache,
      "https://lh3.googleusercontent.com/d/" + id + "=w1200?cb=" + cache,
      "https://drive.google.com/uc?export=view&id=" + id + "&_cb=" + cache
    ];
  }

  function setImageWithFallback(img, url, fallback) {
    if (!img) return;
    const candidates = driveImageCandidates(url);
    let index = 0;
    img.onerror = function () {
      index += 1;
      if (index < candidates.length) {
        this.src = candidates[index];
        return;
      }
      this.onerror = null;
      this.src = fallback;
    };
    img.src = candidates.length ? candidates[0] : fallback;
  }

  function link(label, url, cls) {
    const href = safeUrl(url);
    if (href === "#") return "";
    return `<a class="${cls || "mini-link"}" href="${esc(href)}" target="_blank" rel="noopener">${esc(label)}</a>`;
  }

  function formatTime(value) {
    const d = value ? new Date(value) : new Date();
    return isNaN(d.getTime()) ? String(value || "") : d.toLocaleString("vi-VN");
  }

  function showToast(message) {
    const el = $("toast");
    el.textContent = message;
    el.classList.add("show");
    clearTimeout(showToast.timer);
    showToast.timer = setTimeout(() => el.classList.remove("show"), 3200);
  }


  function closeStyleMenu() {
    const menu = $("styleMenu");
    const button = $("styleMenuBtn");
    if (!menu || !button) return;
    menu.hidden = true;
    button.setAttribute("aria-expanded", "false");
  }

  function toggleStyleMenu(forceOpen) {
    const menu = $("styleMenu");
    const button = $("styleMenuBtn");
    if (!menu || !button) return;
    const shouldOpen = typeof forceOpen === "boolean" ? forceOpen : menu.hidden;
    menu.hidden = !shouldOpen;
    button.setAttribute("aria-expanded", String(shouldOpen));
    if (shouldOpen) {
      const active = menu.querySelector('[data-style-option="' + state.visualStyle + '"]');
      if (active) requestAnimationFrame(() => active.focus());
    }
  }

  function applyVisualStyle(styleName, options) {
    const style = Object.prototype.hasOwnProperty.call(STYLE_PRESETS, styleName)
      ? styleName
      : "classic";
    state.visualStyle = style;
    document.documentElement.setAttribute("data-style", style);
    const label = $("styleMenuLabel");
    if (label) label.textContent = STYLE_PRESETS[style].label;
    document.querySelectorAll("[data-style-option]").forEach((button) => {
      const active = button.getAttribute("data-style-option") === style;
      button.setAttribute("aria-checked", String(active));
    });
    try {
      localStorage.setItem(STYLE_STORAGE_KEY, style);
    } catch (_) {
      // The website still works when browser storage is blocked.
    }
    if (options && options.notify) {
      showToast("Đã chuyển sang giao diện: " + STYLE_PRESETS[style].label + ".");
    }
  }

  function initStyleSwitcher() {
    let savedStyle = "classic";
    try {
      savedStyle = localStorage.getItem(STYLE_STORAGE_KEY) || "classic";
    } catch (_) {
      savedStyle = "classic";
    }
    applyVisualStyle(savedStyle);

    $("styleMenuBtn").addEventListener("click", (event) => {
      event.stopPropagation();
      toggleStyleMenu();
    });
    $("styleMenu").addEventListener("click", (event) => {
      const target = event.target instanceof Element ? event.target : null;
      const option = target ? target.closest("[data-style-option]") : null;
      if (!option) return;
      applyVisualStyle(option.getAttribute("data-style-option"), { notify: true });
      closeStyleMenu();
      $("styleMenuBtn").focus();
    });
    document.addEventListener("click", (event) => {
      const switcher = $("styleSwitcher");
      if (switcher && !switcher.contains(event.target)) closeStyleMenu();
    });
  }

  function setStatus(source, message, time) {
    $("dataSource").textContent = source;
    $("statusMessage").textContent = message;
    $("lastUpdated").textContent = "Cập nhật: " + formatTime(time || new Date());
  }

  function renderProfile(profile) {
    const publications = (state.data.publications || []).filter((item) => item.is_published !== false);
    $("brandTitle").textContent = profile.website_title || "Lecturer Course Hub";
    document.title = profile.website_title || "Lecturer Course Hub";
    $("profileName").textContent = profile.full_name || "Lecturer";
    $("profileTitle").textContent = profile.professional_title || "";
    $("profileBio").textContent = profile.bio || "";
    $("profileLocationQuick").textContent = profile.location || "Chưa khai báo địa điểm";
    $("profilePublicationCount").textContent = publications.length + " publications";
    setImageWithFallback($("profileImage"), profile.profile_image_url, "assets/profile.svg");

    const quickCv = $("profileCvQuick");
    const cvHref = safeUrl(profile.cv_docx_url);
    quickCv.hidden = cvHref === "#";
    quickCv.href = cvHref;
  }

  function listValues(value) {
    if (Array.isArray(value)) return value.filter(Boolean);
    return String(value || "")
      .split(/\r?\n|\|/)
      .map((item) => item.trim())
      .filter(Boolean);
  }

  function profileOverviewHtml(profile) {
    const interests = listValues(profile.research_interests || profile.expertise);
    const interestHtml = interests.length
      ? `<div class="tag-list">${interests.map((item) => `<span>${esc(item)}</span>`).join("")}</div>`
      : '<p class="muted">Chưa khai báo lĩnh vực nghiên cứu.</p>';

    return `<div class="profile-overview-grid">
      <section class="content-panel">
        <p class="panel-label">GIỚI THIỆU</p>
        <p class="course-description">${esc(profile.bio || "Chưa có mô tả hồ sơ.")}</p>
        <div class="profile-facts">
          <div><span>Địa điểm</span><strong>${esc(profile.location || "Chưa khai báo")}</strong></div>
          <div><span>Kinh nghiệm</span><strong>${esc(profile.experience_summary || "Chưa khai báo")}</strong></div>
          <div><span>Học vấn</span><strong>${esc(profile.education || "Chưa khai báo")}</strong></div>
        </div>
      </section>
      <section class="content-panel">
        <p class="panel-label">RESEARCH & TEACHING INTERESTS</p>
        ${interestHtml}
        ${profile.current_focus ? `<div class="profile-focus"><span>Trọng tâm hiện tại</span><p>${esc(profile.current_focus)}</p></div>` : ""}
      </section>
    </div>`;
  }

  function contactItem(label, value, href, actionLabel) {
    if (!value && !href) return "";
    const action = href ? link(actionLabel || "Mở", href, "file-link") : "";
    return `<article class="contact-card">
      <span>${esc(label)}</span>
      <strong>${esc(value || "")}</strong>
      ${action}
    </article>`;
  }

  function profileContactHtml(profile) {
    const cards = [
      contactItem("Email", profile.email, profile.email ? "mailto:" + profile.email : "", "Gửi email"),
      contactItem("Điện thoại", profile.phone, profile.phone ? "tel:" + String(profile.phone).replace(/\s+/g, "") : "", "Gọi"),
      contactItem("Địa điểm", profile.location, "", ""),
      contactItem("LinkedIn", profile.linkedin_url ? "LinkedIn profile" : "", profile.linkedin_url, "Mở LinkedIn"),
      contactItem("Google Scholar", profile.google_scholar_url ? "Scholar profile" : "", profile.google_scholar_url, "Mở Scholar"),
      contactItem("ORCID", profile.orcid_url ? "ORCID record" : "", profile.orcid_url, "Mở ORCID"),
      contactItem("Website", profile.website_url ? "Personal website" : "", profile.website_url, "Mở website"),
      contactItem("CV", profile.cv_docx_url ? "Curriculum Vitae" : "", profile.cv_docx_url, "Mở CV DOCX")
    ].filter(Boolean).join("");

    return cards
      ? `<div class="contact-grid">${cards}</div>`
      : '<div class="modal-empty">Chưa khai báo thông tin liên hệ.</div>';
  }

  function publicationLinks(item) {
    return [
      link("PDF", item.paper_url, "file-link pdf"),
      link("DOI", item.doi_url || (item.doi ? "https://doi.org/" + item.doi : ""), "file-link"),
      link("Publisher", item.publisher_url, "file-link"),
      link("Scholar", item.scholar_url, "file-link")
    ].filter(Boolean).join("");
  }

  function publicationsHtml() {
    const publications = (state.data.publications || [])
      .filter((item) => item.is_published !== false)
      .slice()
      .sort((a, b) => Number(a.sort_order || 0) - Number(b.sort_order || 0));

    if (!publications.length) {
      return '<div class="modal-empty">Chưa khai báo bài báo đã công bố.</div>';
    }

    return `<div class="publication-list">${publications.map((item, index) => {
      const keywords = listValues(item.keywords);
      const actions = publicationLinks(item);
      return `<article class="publication-row">
        <div class="publication-meta">
          <span class="publication-year">${esc(item.year || "—")}</span>
          <span class="publication-type">${esc(item.publication_type || "Publication")}</span>
          ${item.is_featured ? '<span class="featured-badge">FEATURED</span>' : ""}
          ${item.is_demo ? '<span class="demo-badge">DỮ LIỆU MẪU</span>' : ""}
        </div>
        <div class="publication-main">
          <p class="publication-index">PUBLICATION ${String(index + 1).padStart(2, "0")}</p>
          <h3>${esc(item.title || "Untitled publication")}</h3>
          <p class="publication-authors">${esc(item.authors || "")}</p>
          <p class="publication-venue">${esc(item.venue || "")}${item.volume_issue_pages ? " • " + esc(item.volume_issue_pages) : ""}</p>
          ${item.abstract ? `<p class="publication-abstract">${esc(item.abstract)}</p>` : ""}
          ${keywords.length ? `<div class="tag-list compact">${keywords.map((keyword) => `<span>${esc(keyword)}</span>`).join("")}</div>` : ""}
          ${item.note ? `<p class="publication-note">${esc(item.note)}</p>` : ""}
        </div>
        <div class="publication-actions">
          ${actions || '<span class="muted">Chưa có link công khai.</span>'}
        </div>
      </article>`;
    }).join("")}</div>`;
  }

  function renderProfileModal(options) {
    const profile = state.data.profile || {};
    $("profileModalName").textContent = profile.full_name || "Lecturer";
    $("profileModalTitle").textContent = profile.professional_title || "";
    $("profileModalLocation").textContent = profile.location || "";
    setImageWithFallback($("profileModalImage"), profile.profile_image_url, "assets/profile.svg");

    const cv = $("profileModalCv");
    const cvHref = safeUrl(profile.cv_docx_url);
    cv.hidden = cvHref === "#";
    cv.href = cvHref;

    const tabs = [
      { id: "profile-overview", label: "Tổng quan" },
      { id: "profile-contact", label: "Liên hệ" },
      { id: "profile-publications", label: `Publications (${(state.data.publications || []).filter((item) => item.is_published !== false).length})` }
    ];

    $("profileModalTabs").innerHTML = tabs.map((tab) => `
      <button class="modal-tab${state.activeProfileTab === tab.id ? " active" : ""}" type="button" role="tab" aria-selected="${state.activeProfileTab === tab.id}" data-profile-tab="${tab.id}">${esc(tab.label)}</button>`).join("");

    if (state.activeProfileTab === "profile-contact") {
      $("profileModalContent").innerHTML = profileContactHtml(profile);
    } else if (state.activeProfileTab === "profile-publications") {
      $("profileModalContent").innerHTML = publicationsHtml();
    } else {
      $("profileModalContent").innerHTML = profileOverviewHtml(profile);
    }

    $("profileModalTabs").querySelectorAll("[data-profile-tab]").forEach((button) => {
      button.addEventListener("click", () => {
        state.activeProfileTab = button.getAttribute("data-profile-tab") || "profile-overview";
        renderProfileModal({ keepFocus: true });
      });
    });

    const modal = $("profileModal");
    modal.hidden = false;
    modal.setAttribute("aria-hidden", "false");
    document.body.classList.add("modal-open");
    if (!options || !options.keepFocus) {
      requestAnimationFrame(() => $("profileModalCloseBtn").focus());
    }
  }

  function openProfileModal() {
    state.activeProfileTab = "profile-overview";
    renderProfileModal();
  }

  function closeProfileModal() {
    const modal = $("profileModal");
    modal.hidden = true;
    modal.setAttribute("aria-hidden", "true");
    if ($("courseModal").hidden) document.body.classList.remove("modal-open");
  }

  function countLabel(count, singular) {
    return `${Number(count || 0)} ${singular}`;
  }

  function courseHtml(course) {
    const sessions = (course.sessions || []).length;
    const assessments = (course.assessments || []).length;
    const references = (course.references || []).length;

    return `<article class="course-card">
      <img class="course-cover" src="assets/course-placeholder.svg" data-drive-src="${esc(course.cover_image_url || "")}" alt="Ảnh bìa ${esc(course.course_name)}" loading="lazy">
      <div class="course-body">
        <div class="course-meta">
          <span class="course-code">${esc(course.course_code)}</span>
          <span class="level">${esc(course.level)}${course.duration ? " • " + esc(course.duration) : ""}</span>
        </div>
        <h3>${esc(course.course_name)}</h3>
        <p class="short-desc">${esc(course.short_description)}</p>
        <div class="course-stats" aria-label="Thống kê nội dung môn học">
          <span>${countLabel(sessions, "buổi")}</span>
          <span>${countLabel(assessments, "bài kiểm tra")}</span>
          <span>${countLabel(references, "tài liệu")}</span>
        </div>
        <div class="course-actions">
          ${link("Đề cương DOCX", course.course_outline_docx_url, "button secondary")}
          <button class="button detail-button" type="button" data-course-id="${esc(course.course_id)}">Xem chi tiết <span aria-hidden="true">→</span></button>
        </div>
      </div>
    </article>`;
  }

  function overviewHtml(course) {
    const outcomes = (course.learning_outcomes || []).map((item, index) => `
      <li><span class="lo-number">LO${index + 1}</span><span>${esc(item)}</span></li>`).join("");

    return `<div class="overview-layout">
      <section class="content-panel">
        <p class="panel-label">MÔ TẢ MÔN HỌC</p>
        <p class="course-description">${esc(course.description || course.short_description || "Chưa có mô tả.")}</p>
        <div class="overview-facts">
          <div><span>Cấp độ</span><strong>${esc(course.level || "Chưa khai báo")}</strong></div>
          <div><span>Thời lượng</span><strong>${esc(course.duration || "Chưa khai báo")}</strong></div>
          <div><span>Số buổi</span><strong>${(course.sessions || []).length}</strong></div>
        </div>
      </section>
      <section class="content-panel">
        <p class="panel-label">LEARNING OUTCOMES</p>
        ${outcomes ? `<ol class="modal-lo-list">${outcomes}</ol>` : '<p class="muted">Chưa khai báo Learning Outcomes.</p>'}
      </section>
    </div>`;
  }

  function sessionsHtml(course) {
    const sessions = course.sessions || [];
    if (!sessions.length) return '<div class="modal-empty">Chưa khai báo buổi học.</div>';

    const rows = sessions.map((session) => {
      const resourceLinks = [
        link("Slide PPTX", session.slide_pptx_url || session.slide_url, "file-link pptx"),
        link("Lab DOCX", session.lab_docx_url || session.lab_url, "file-link docx"),
        link("Homework DOCX", session.homework_docx_url || session.homework_url, "file-link docx")
      ].filter(Boolean).join("");

      return `<article class="session-row">
        <div class="session-title-cell">
          <span class="session-number">BUỔI ${esc(session.session_no)}</span>
          <h4>${esc(session.session_title)}</h4>
        </div>
        <div class="session-description-cell">
          <p>${esc(session.session_description || "Chưa có mô tả.")}</p>
          ${session.homework_title ? `<p class="homework-line"><strong>Homework:</strong> ${esc(session.homework_title)}${session.homework_due_note ? " • " + esc(session.homework_due_note) : ""}</p>` : ""}
        </div>
        <div class="session-files-cell">
          <div class="file-links">${resourceLinks || '<span class="muted">Chưa có học liệu.</span>'}</div>
        </div>
      </article>`;
    }).join("");

    return `<div class="horizontal-table session-table">
      <div class="table-head"><span>Buổi học</span><span>Nội dung & bài tập</span><span>Học liệu</span></div>
      ${rows}
    </div>`;
  }

  function assessmentsHtml(course) {
    const assessments = course.assessments || [];
    if (!assessments.length) return '<div class="modal-empty">Chưa khai báo bài kiểm tra.</div>';

    return `<div class="assessment-grid">${assessments.map((item) => `
      <article class="assessment-card">
        <div class="assessment-topline">
          <span class="assessment-type">${esc(item.assessment_type || "Assessment")}</span>
          <span class="weight-badge">${esc(item.weight_percent || 0)}%</span>
        </div>
        <h4>${esc(item.title)}</h4>
        <p>${esc(item.description || "")}</p>
        ${item.due_note ? `<p class="due-note"><strong>Hạn nộp:</strong> ${esc(item.due_note)}</p>` : ""}
        <div class="file-links">
          ${link("Đề bài DOCX", item.instructions_docx_url || item.instructions_url, "file-link docx")}
          ${link("Nộp bài", item.submission_url, "file-link")}
        </div>
      </article>`).join("")}</div>`;
  }

  function referencesHtml(course) {
    const references = course.references || [];
    if (!references.length) return '<div class="modal-empty">Chưa khai báo tài liệu tham khảo.</div>';

    return `<div class="reference-list">${references.map((item, index) => `
      <article class="reference-row">
        <span class="reference-index">${String(index + 1).padStart(2, "0")}</span>
        <div class="reference-main">
          <h4>${esc(item.title)}</h4>
          <p>${esc(item.reference_type || "Tài liệu")}${item.author ? " • " + esc(item.author) : ""}${item.year ? " • " + esc(item.year) : ""}</p>
        </div>
        <div>${link("Mở tài liệu", item.url, "file-link")}</div>
      </article>`).join("")}</div>`;
  }

  function activeCourse() {
    return (state.data.courses || []).find((course) => String(course.course_id) === String(state.activeCourseId));
  }

  function tabContentHtml(course) {
    if (state.activeTab === "sessions") return sessionsHtml(course);
    if (state.activeTab === "assessments") return assessmentsHtml(course);
    if (state.activeTab === "references") return referencesHtml(course);
    return overviewHtml(course);
  }

  function renderModal(options) {
    const course = activeCourse();
    if (!course) return;

    $("modalCourseCode").textContent = course.course_code || "COURSE";
    $("modalCourseName").textContent = course.course_name || "Môn học";
    $("modalCourseMeta").textContent = [course.level, course.duration].filter(Boolean).join(" • ");
    $("modalCourseShortDescription").textContent = course.short_description || "";
    setImageWithFallback($("modalCourseCover"), course.cover_image_url, "assets/course-placeholder.svg");

    const outline = $("modalOutlineLink");
    const outlineHref = safeUrl(course.course_outline_docx_url);
    outline.hidden = outlineHref === "#";
    outline.href = outlineHref;

    const tabs = [
      { id: "overview", label: "Tổng quan" },
      { id: "sessions", label: `Buổi học (${(course.sessions || []).length})` },
      { id: "assessments", label: `Kiểm tra (${(course.assessments || []).length})` },
      { id: "references", label: `Tài liệu (${(course.references || []).length})` }
    ];

    $("modalTabs").innerHTML = tabs.map((tab) => `
      <button class="modal-tab${state.activeTab === tab.id ? " active" : ""}" type="button" role="tab" aria-selected="${state.activeTab === tab.id}" data-tab="${tab.id}">${esc(tab.label)}</button>`).join("");
    $("modalContent").innerHTML = tabContentHtml(course);

    $("modalTabs").querySelectorAll("[data-tab]").forEach((button) => {
      button.addEventListener("click", () => {
        state.activeTab = button.getAttribute("data-tab") || "overview";
        renderModal({ keepFocus: true });
      });
    });

    const modal = $("courseModal");
    modal.hidden = false;
    modal.setAttribute("aria-hidden", "false");
    document.body.classList.add("modal-open");
    if (!options || !options.keepFocus) {
      requestAnimationFrame(() => $("modalCloseBtn").focus());
    }
  }

  function openCourseModal(courseId) {
    state.activeCourseId = String(courseId || "");
    state.activeTab = "overview";
    renderModal();
  }

  function closeCourseModal() {
    const modal = $("courseModal");
    modal.hidden = true;
    modal.setAttribute("aria-hidden", "true");
    document.body.classList.remove("modal-open");
    state.activeCourseId = "";
  }

  function renderCourses() {
    const query = state.query.trim().toLowerCase();
    const courses = (state.data.courses || []).filter((course) => {
      const searchable = [
        course.course_code,
        course.course_name,
        course.short_description,
        course.description
      ].join(" ").toLowerCase();
      return !query || searchable.includes(query);
    });

    $("courseGrid").innerHTML = courses.map(courseHtml).join("");
    $("courseGrid").querySelectorAll("img[data-drive-src]").forEach((img) => {
      setImageWithFallback(img, img.getAttribute("data-drive-src"), "assets/course-placeholder.svg");
    });
    $("courseGrid").querySelectorAll(".detail-button").forEach((button) => {
      button.addEventListener("click", () => openCourseModal(button.getAttribute("data-course-id")));
    });

    $("courseCount").textContent = courses.length + " môn";
    $("emptyState").hidden = courses.length !== 0;
  }

  function render(data, sourceLabel, message) {
    state.data = data && data.courses ? data : localData;
    renderProfile(state.data.profile || {});
    renderCourses();
    if (!$("profileModal").hidden) renderProfileModal({ keepFocus: true });
    if (state.activeCourseId && activeCourse()) renderModal({ keepFocus: true });
    else if (state.activeCourseId) closeCourseModal();
    setStatus(
      sourceLabel || "Dữ liệu mẫu cục bộ",
      message || "Website đang dùng dữ liệu có sẵn.",
      state.data.generatedAt
    );
  }

  function jsonp(url) {
    return new Promise((resolve, reject) => {
      const callback = "__courseHubCallback_" + Date.now() + "_" + Math.floor(Math.random() * 10000);
      const script = document.createElement("script");
      const timeout = setTimeout(
        () => cleanup(new Error("Quá thời gian kết nối Apps Script.")),
        cfg.refreshTimeoutMs || 15000
      );

      function cleanup(error, data) {
        clearTimeout(timeout);
        delete window[callback];
        if (script.parentNode) script.parentNode.removeChild(script);
        error ? reject(error) : resolve(data);
      }

      window[callback] = (data) => cleanup(null, data);
      const separator = url.includes("?") ? "&" : "?";
      script.src = url + separator + "callback=" + encodeURIComponent(callback) + "&_=" + Date.now();
      script.onerror = () => cleanup(new Error("Không tải được dữ liệu từ Apps Script."));
      document.head.appendChild(script);
    });
  }

  async function refreshData() {
    const button = $("refreshBtn");
    const icon = button.querySelector(".refresh-icon");
    button.disabled = true;
    icon.classList.add("spin");

    try {
      const url = String(cfg.googleAppsScriptUrl || "").trim();
      if (!url) {
        render(localData, "Dữ liệu mẫu cục bộ", "Chưa cấu hình URL Apps Script trong js/config.js.");
        showToast("Đã tải lại dữ liệu mẫu. Dán URL Apps Script vào js/config.js để đồng bộ Google Sheet.");
        return;
      }

      const data = await jsonp(url);
      if (!data || data.error) {
        throw new Error(data && data.message ? data.message : "Dữ liệu không hợp lệ.");
      }
      if (cfg.useCachedLiveData !== false) {
        localStorage.setItem("lecturerCourseHubData", JSON.stringify(data));
      }
      render(data, "Google Sheet trực tiếp", "Đã đồng bộ thành công bằng nút Refresh.");
      showToast("Đã cập nhật nội dung từ Google Sheet.");
    } catch (error) {
      const cached = localStorage.getItem("lecturerCourseHubData");
      if (cached) {
        try {
          render(JSON.parse(cached), "Bản lưu gần nhất", "Không kết nối được; đang hiển thị dữ liệu đã lưu trong trình duyệt.");
        } catch (_) {
          render(localData, "Dữ liệu mẫu cục bộ", error.message);
        }
      } else {
        render(localData, "Dữ liệu mẫu cục bộ", error.message);
      }
      showToast("Refresh chưa thành công: " + error.message);
    } finally {
      button.disabled = false;
      icon.classList.remove("spin");
    }
  }

  $("searchInput").addEventListener("input", (event) => {
    state.query = event.target.value;
    renderCourses();
  });
  $("refreshBtn").addEventListener("click", refreshData);
  $("openProfileBtn").addEventListener("click", openProfileModal);
  $("profileModalCloseBtn").addEventListener("click", closeProfileModal);
  $("profileModal").addEventListener("click", (event) => {
    if (event.target && event.target.hasAttribute("data-close-profile-modal")) closeProfileModal();
  });
  $("modalCloseBtn").addEventListener("click", closeCourseModal);
  $("courseModal").addEventListener("click", (event) => {
    if (event.target && event.target.hasAttribute("data-close-modal")) closeCourseModal();
  });
  document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") return;
    if (!$("styleMenu").hidden) {
      closeStyleMenu();
      $("styleMenuBtn").focus();
    } else if (!$("profileModal").hidden) closeProfileModal();
    else if (!$("courseModal").hidden) closeCourseModal();
  });

  initStyleSwitcher();

  const cached = cfg.useCachedLiveData !== false
    ? localStorage.getItem("lecturerCourseHubData")
    : null;

  if (cached && String(cfg.googleAppsScriptUrl || "").trim()) {
    try {
      render(JSON.parse(cached), "Bản lưu gần nhất", "Bấm Refresh để kiểm tra dữ liệu Google Sheet mới nhất.");
    } catch (_) {
      render(localData);
    }
  } else {
    render(localData, "Dữ liệu mẫu cục bộ", "Mở offline trực tiếp; bấm Refresh để tải lại dữ liệu mẫu.");
  }
})();
