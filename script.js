let currentLang = "ar", allUsers = [], rawPosts = [], rawComments = [];
let favs = JSON.parse(localStorage.getItem("dashboard_favs") || "[]");

const heroHeader = document.getElementById("heroHeader");
const dashboardCore = document.getElementById("dashboardCore");
const startExploreBtn = document.getElementById("startExploreBtn");
const backBtn = document.getElementById("backBtn");
const langToggleBtn = document.getElementById("langToggleBtn");
const usersContainer = document.getElementById("usersContainer");
const loadingEl = document.getElementById("loading");
const errorEl = document.getElementById("errorMessage");
const searchInput = document.getElementById("searchInput");
const sortSelect = document.getElementById("sortSelect");
const refreshBtn = document.getElementById("refreshBtn");
const modal = document.getElementById("detailsModal");
const modalBody = document.getElementById("modalBody");
const closeModal = document.getElementById("closeModal");

const statsSection = document.getElementById("statsSection");
const totalUsersEl = document.getElementById("totalUsers");
const totalPostsEl = document.getElementById("totalPosts");
const totalCommentsEl = document.getElementById("totalComments");
const mostActiveUserEl = document.getElementById("mostActiveUser");

const instaPostIconSVG = `<svg class="insta-icon" viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="5" ry="5"></rect><line x1="3" y1="9" x2="21" y2="9"></line><line x1="3" y1="15" x2="21" y2="15"></line><line x1="9" y1="3" x2="9" y2="21"></line><line x1="15" y1="3" x2="15" y2="21"></line></svg>`;
const instaCommentIconSVG = `<svg class="insta-icon" viewBox="0 0 24 24"><path d="M20.656 17.008a9.993 9.993 0 1 0-3.59 3.615l4.228.827a.8.8 0 0 0 .937-.937l-.827-4.228z"></path></svg>`;

async function fetchData(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error("Fetch Error");
  return await res.json();
}

function showLoading() { loadingEl.classList.remove("hidden"); errorEl.classList.add("hidden"); usersContainer.innerHTML = ""; statsSection.classList.add("hidden"); }
function hideLoading() { loadingEl.classList.add("hidden"); }
function showError() { hideLoading(); errorEl.classList.remove("hidden"); }

function createUserStatistics(users, posts, comments) {
  return users.map((user) => {
    const uPosts = posts.filter(p => p.userId === user.id);
    const uPostIds = new Set(uPosts.map(p => p.id));
    const uComments = comments.filter(c => uPostIds.has(c.postId));
    return {
      ...user,
      avatar: `https://i.pravatar.cc/150?img=${(user.id % 70) + 10}`,
      postsCount: uPosts.length,
      commentsCount: uComments.length
    };
  });
}

function renderUsers(usersList) {
  usersContainer.innerHTML = "";
  if (usersList.length === 0) {
    const msg = currentLang === "ar" ? "لم يتم العثور على نتائج." : "No users found.";
    usersContainer.innerHTML = `<div class="status-box"><p>${msg}</p></div>`;
    return;
  }

  const postsLabel = currentLang === "ar" ? "المنشورات" : "Posts";
  const commentsLabel = currentLang === "ar" ? "التعليقات" : "Comments";
  const btnLabel = currentLang === "ar" ? "عرض التفاصيل" : "View Details";

  usersList.forEach(user => {
    const isFav = favs.includes(user.id);
    const card = document.createElement("div");
    card.className = "user-card";
    const activityRatio = Math.min(100, (user.postsCount / 15) * 100);
    const badgeText = user.postsCount > 9 ? (currentLang === "ar" ? "عضو نشط جداً" : "Top Creator") : (currentLang === "ar" ? "عضو جديد" : "Rising Member");

    card.innerHTML = `
      <button class="bookmark-btn ${isFav ? 'active' : ''}" data-fav="${user.id}">★</button>
      <div class="card-header-profile">
        <div class="user-identity">
          <h3>${user.name}</h3>
          <p>${user.email}</p>
        </div>
        <div class="avatar-wrapper">
          <img src="${user.avatar}" alt="${user.name}" class="avatar-img">
          <span class="online-dot"></span>
        </div>
      </div>
      <div class="badge-tag">${badgeText}</div>
      <div class="stats-rail">
        <div class="rail-item">${instaPostIconSVG}<span class="val">${user.postsCount}</span><span class="lbl">${postsLabel}</span></div>
        <div class="rail-item">${instaCommentIconSVG}<span class="val">${user.commentsCount}</span><span class="lbl">${commentsLabel}</span></div>
      </div>
      <div class="progress-bar"><div class="progress-fill" style="width: ${activityRatio}%;"></div></div>
      <button class="details-trigger" data-id="${user.id}">${btnLabel}</button>
    `;
    usersContainer.appendChild(card);
  });
}

function renderUserDetails(user) {
  const company = user.company ? user.company.name : "N/A";
  const city = user.address ? `${user.address.city}, ${user.address.street}` : "N/A";
  const isAr = currentLang === "ar";

  modalBody.innerHTML = `
    <div style="text-align: center; margin-bottom: 15px;">
      <img src="${user.avatar}" style="width: 70px; height: 70px; border-radius: 16px; border: 3px solid #2e4a3b;">
      <h3 style="color: #2e4a3b; margin-top: 8px;">${user.name}</h3>
    </div>
    <p><strong>${isAr ? "البريد الإلكتروني" : "Email"}:</strong> ${user.email}</p>
    <p><strong>${isAr ? "الهاتف" : "Phone"}:</strong> ${user.phone}</p>
    <p><strong>${isAr ? "الموقع" : "Website"}:</strong> ${user.website}</p>
    <p><strong>${isAr ? "الشركة" : "Company"}:</strong> ${company}</p>
    <p><strong>${isAr ? "العنوان" : "Address"}:</strong> ${city}</p>
    <hr style="margin: 12px 0; border: 0; border-top: 1px solid #d7ccc8;">
    <p><strong>${isAr ? "إجمالي المنشورات" : "Total Posts"}:</strong> ${user.postsCount}</p>
    <p><strong>${isAr ? "إجمالي التعليقات" : "Total Comments"}:</strong> ${user.commentsCount}</p>
  `;
  modal.classList.remove("hidden");
}

function updateUI() {
  let result = allUsers.filter(u => u.name.toLowerCase().includes(searchInput.value.toLowerCase().trim()) || u.email.toLowerCase().includes(searchInput.value.toLowerCase().trim()));
  const opt = sortSelect.value;
  if (opt === "name-asc") result.sort((a, b) => a.name.localeCompare(b.name));
  else if (opt === "posts-desc") result.sort((a, b) => b.postsCount - a.postsCount);
  else if (opt === "comments-desc") result.sort((a, b) => b.commentsCount - a.commentsCount);
  else if (opt === "fav-only") result = result.filter(u => favs.includes(u.id));
  renderUsers(result);
}

async function loadDashboard() {
  showLoading();
  try {
    const [u, p, c] = await Promise.all([
      fetchData("https://jsonplaceholder.typicode.com/users"),
      fetchData("https://jsonplaceholder.typicode.com/posts"),
      fetchData("https://jsonplaceholder.typicode.com/comments")
    ]);
    rawPosts = p; rawComments = c;
    allUsers = createUserStatistics(u, p, c);
    hideLoading();
    totalUsersEl.textContent = allUsers.length;
    totalPostsEl.textContent = rawPosts.length;
    totalCommentsEl.textContent = rawComments.length;
    if (allUsers.length > 0) {
      const top = allUsers.reduce((prev, curr) => (curr.postsCount > prev.postsCount) ? curr : prev, allUsers[0]);
      mostActiveUserEl.textContent = `${top.name} (${top.postsCount})`;
    }
    statsSection.classList.remove("hidden");
    updateUI();
  } catch (err) { showError(); }
}

function switchLanguage() {
  currentLang = currentLang === "ar" ? "en" : "ar";
  document.documentElement.dir = currentLang === "ar" ? "rtl" : "ltr";
  document.documentElement.lang = currentLang;
  langToggleBtn.textContent = currentLang === "ar" ? "English" : "العربية";
  document.querySelectorAll("[data-ar]").forEach(el => el.textContent = el.getAttribute(`data-${currentLang}`));
  searchInput.placeholder = searchInput.getAttribute(`data-${currentLang}-holder`);
  document.querySelectorAll("#sortSelect option").forEach(opt => opt.textContent = opt.getAttribute(`data-${currentLang}`));
  updateUI();
}

startExploreBtn.addEventListener("click", () => {
  heroHeader.classList.add("fade-out");
  setTimeout(() => {
    heroHeader.classList.add("hidden");
    dashboardCore.classList.remove("hidden");
    backBtn.classList.remove("hidden");
    setTimeout(() => dashboardCore.classList.add("fade-in"), 50);
  }, 300);
  if (allUsers.length === 0) loadDashboard();
});

backBtn.addEventListener("click", () => {
  dashboardCore.classList.remove("fade-in");
  setTimeout(() => {
    dashboardCore.classList.add("hidden");
    backBtn.classList.add("hidden");
    heroHeader.classList.remove("hidden");
    setTimeout(() => heroHeader.classList.remove("fade-out"), 50);
  }, 300);
});

langToggleBtn.addEventListener("click", switchLanguage);
searchInput.addEventListener("input", updateUI);
sortSelect.addEventListener("change", updateUI);
refreshBtn.addEventListener("click", loadDashboard);

usersContainer.addEventListener("click", (e) => {
  const btn = e.target.closest(".details-trigger");
  const favBtn = e.target.closest(".bookmark-btn");
  if (btn) {
    const targetUser = allUsers.find(item => item.id === Number(btn.dataset.id));
    if (targetUser) renderUserDetails(targetUser);
  }
  if (favBtn) {
    const id = Number(favBtn.dataset.fav);
    if (favs.includes(id)) favs = favs.filter(fId => fId !== id);
    else favs.push(id);
    localStorage.setItem("dashboard_favs", JSON.stringify(favs));
    updateUI();
  }
});

closeModal.addEventListener("click", () => modal.classList.add("hidden"));
window.addEventListener("click", (e) => { if (e.target === modal) modal.classList.add("hidden"); });