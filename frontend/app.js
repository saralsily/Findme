// Frontend 1: account management, dashboard, search and requests.
class ItemSearch {
  constructor(form, input, onSearch) {
    this.form = form;
    this.input = input;
    this.onSearch = onSearch;

    this.form.addEventListener("submit", this.submit.bind(this));
  }

  submit(event) {
    event.preventDefault();

    var query = this.input.value.trim();

    // Send the search text back to FindMeApp through a callback.
    this.onSearch(query);
  }
}

class FindMeApp {
  constructor() {
    this.currentUser = null;
    this.searchQuery = "";


    this.pages = {
      lostReport: "/pages/report-lost.html",
      foundReport: "/pages/report-found.html",
      reportDetails: "/pages/item-details.html",
      chat: "/pages/chat.html"
    };

    this.pageNames = [
      "login",
      "register",
      "dashboard",
      "search",
      "reports",
      "requests"
    ];

    this.reports = [];
    this.matches = [];
    this.requests = [];
    this.searchResults = [];
    this.searchLoading = false;
    this.searchError = "";
    this.loadErrors = {};
    this.loading = true;
    this.bindEvents();
    this.connectFrontendLinks();
    this.restoreSession();
    window.addEventListener("pageshow", event => {
      if (event.persisted) this.restoreSession();
    });
    // Refresh the request list while it is open so decisions appear without a reload.
    setInterval(() => {
      if (this.currentUser && !this.loading && !document.hidden &&
          window.location.hash === "#requests") this.loadData();
    }, 15000);
    document.addEventListener("visibilitychange", () => {
      if (!document.hidden && this.currentUser && !this.loading &&
          ["#dashboard", "#reports", "#requests"].includes(window.location.hash)) {
        this.loadData();
      }
    });
  }

  bindEvents() {
    document.getElementById("loginForm").addEventListener(
      "submit",
      this.login.bind(this)
    );

    document.getElementById("registerForm").addEventListener(
      "submit",
      this.register.bind(this)
    );

    document.getElementById("logoutButton").addEventListener(
      "click",
      this.logout.bind(this)
    );

    document.getElementById("reportFilter").addEventListener(
      "change",
      this.renderReports.bind(this)
    );

    window.addEventListener(
      "hashchange",
      this.showCurrentPage.bind(this)
    );

    this.dashboardSearch = new ItemSearch(
      document.getElementById("dashboardSearchForm"),
      document.getElementById("dashboardSearchInput"),
      this.search.bind(this)
    );

    this.mainSearch = new ItemSearch(
      document.getElementById("searchForm"),
      document.getElementById("searchInput"),
      this.search.bind(this)
    );
  }

  connectFrontendLinks() {
    document.getElementById("refreshData").addEventListener("click", () => {
      if (this.currentUser) this.loadData();
    });
    document.getElementById("requestsLink").addEventListener("click", () => {
      if (this.currentUser && !this.loading) this.loadData();
    });
    document.getElementById("lostReportLink").setAttribute(
      "href",
      this.pages.lostReport
    );

    document.getElementById("foundReportLink").setAttribute(
      "href",
      this.pages.foundReport
    );
  }


  async restoreSession() {
    const token = FindMeAPI.token();
    if (!token) {
      this.currentUser = null;
      this.showCurrentPage();
      return;
    }
    try {
      const data = await FindMeAPI.request("/api/auth/me");
      if (token !== FindMeAPI.token()) return;
      this.currentUser = data.user;
      this.showCurrentPage();
      this.loadData();
    } catch (error) {
      this.currentUser = null;
      if (error.status === 401 || error.status === 404) {
        sessionStorage.removeItem("findmeToken");
      }
      this.showCurrentPage();
      document.getElementById("loginMessage").textContent = error.message;
    }
  }

  async login(event) {
  event.preventDefault();

  var emailInput = document.getElementById("loginEmail");
  var passwordInput = document.getElementById("loginPassword");
  var message = document.getElementById("loginMessage");

  var email = emailInput.value.trim().toLowerCase();
  var password = passwordInput.value;

  message.textContent = "";

  try {
    var response = await fetch("/api/auth/login", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        email: email,
        password: password
      })
    });

    var data = await response.json();

    if (!response.ok) {
      message.textContent = data.message;
      return;
    }

    sessionStorage.setItem("findmeToken", data.token);

    passwordInput.value = "";
    this.startSession(data.user);

  } catch (error) {
    message.textContent = "تعذر الاتصال بالخادم.";
  }
}

  async register(event) {
  event.preventDefault();

  var nameInput = document.getElementById("registerName");
  var emailInput = document.getElementById("registerEmail");
  var passwordInput = document.getElementById("registerPassword");
  var message = document.getElementById("registerMessage");

  var name = nameInput.value.trim();
  var email = emailInput.value.trim().toLowerCase();
  var password = passwordInput.value;

  message.textContent = "";

  if (name.length === 0) {
    message.textContent = "أدخلي اسمك.";
    nameInput.focus();
    return;
  }

  if (password.length < 8) {
    message.textContent = "كلمة المرور يجب أن تحتوي على 8 أحرف على الأقل.";
    return;
  }

  try {
    var response = await fetch("/api/auth/register", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        name: name,
        email: email,
        password: password
      })
    });

    var data = await response.json();

    if (!response.ok) {
      message.textContent = data.message;
      return;
    }

    sessionStorage.setItem("findmeToken", data.token);

    document.getElementById("registerForm").reset();

    this.startSession(data.user);

  } catch (error) {
    message.textContent = "تعذر الاتصال بالخادم.";
  }
}

  startSession(account) {
    this.currentUser = {
      id: account.id,
      name: account.name,
      email: account.email
    };

    this.searchQuery = "";

    document.getElementById("dashboardSearchInput").value = "";
    document.getElementById("searchInput").value = "";
    document.getElementById("reportFilter").value = "all";

    this.loadData();
    window.location.hash = "dashboard";
    this.showCurrentPage();
  }

  logout() {
    sessionStorage.removeItem("findmeToken");
    this.currentUser = null;
    this.searchQuery = "";
    this.reports = [];
    this.matches = [];
    this.requests = [];
    this.searchResults = [];

    document.getElementById("loginForm").reset();
    document.getElementById("registerForm").reset();
    document.getElementById("loginMessage").textContent = "";
    document.getElementById("registerMessage").textContent = "";

    window.location.hash = "login";
    this.showCurrentPage();
  }

  showCurrentPage() {
    var pageName = window.location.hash.substring(1);

    if (this.pageNames.indexOf(pageName) === -1) {
      if (this.currentUser) {
        pageName = "dashboard";
      } else {
        pageName = "login";
      }
    }

    var isAuthPage = pageName === "login" || pageName === "register";

    if (!this.currentUser && !isAuthPage) {
      window.location.hash = "login";
      return;
    }

    if (this.currentUser && isAuthPage) {
      window.location.hash = "dashboard";
      return;
    }

    for (var i = 0; i < this.pageNames.length; i++) {
      var section = document.getElementById(this.pageNames[i] + "Page");
      section.hidden = this.pageNames[i] !== pageName;
    }

    var signedIn = this.currentUser !== null;

    document.getElementById("mainNavigation").hidden = !signedIn;
    document.getElementById("logoutButton").hidden = !signedIn;
    document.getElementById("refreshData").hidden = !signedIn;

    this.updateNavigation(pageName);

    var currentPage = document.getElementById(pageName + "Page");
    var heading = currentPage.getElementsByTagName("h1")[0];

    heading.focus();
  }

  updateNavigation(pageName) {
    var navigationPages = ["dashboard", "search", "reports", "requests"];

    for (var i = 0; i < navigationPages.length; i++) {
      var name = navigationPages[i];
      var link = document.getElementById(name + "Link");

      link.removeAttribute("aria-current");

      if (name === pageName) {
        link.setAttribute("aria-current", "page");
      }
    }
  }

  async loadData() {
    const token = FindMeAPI.token();
    if (!this.currentUser || !token) return;
    const version = (this.loadVersion || 0) + 1;
    this.loadVersion = version;
    const userId = this.currentUser.id;
    const active = () => this.currentUser && FindMeAPI.token() === token &&
      this.loadVersion === version;
    this.loading = true;
    this.loadErrors = {};
    this.reports = [];
    this.matches = [];
    this.requests = [];
    this.searchResults = [];
    this.searchLoading = false;
    this.searchError = "";
    this.renderAll();

    const reportsById = new Map();
    let ownReports = [];
    const errors = {};
    try {
      const data = await FindMeAPI.request("/api/reports/my");
      ownReports = data.reports.slice().reverse();
      ownReports.forEach(report => reportsById.set(report.id, report));
    } catch (error) {
      errors.reports = error.message;
      if (error.status === 401 && active()) { this.logout(); return; }
    }
    if (!active()) return;

    const matches = [];
    const reasons = {
      "Same category": "نفس نوع الغرض",
      "Same location": "نفس الموقع",
      "Within 7 days": "فرق الوقت لا يتجاوز ٧ أيام"
    };
    try {
      for (const lost of ownReports.filter(report => report.type === "lost" && report.status === "open")) {
        const data = await FindMeAPI.request("/api/matching/" + encodeURIComponent(lost.id));
        for (const match of data.matches) {
          if (!active()) return;
          const id = String(match.reportId);
          if (!reportsById.has(id)) {
            const detail = await FindMeAPI.request("/api/reports/" + encodeURIComponent(id));
            reportsById.set(id, detail.report);
          }
          matches.push({
            userId,
            lostReportId: lost.id,
            foundReportId: id,
            score: match.score,
            reasons: match.reasons.map(reason => reasons[reason] || reason)
          });
        }
      }
    } catch (error) {
      errors.matches = error.message;
    }
    if (!active()) return;

    const requests = [];
    try {
      const data = await FindMeAPI.request("/api/claims/my");
      for (const claim of data.claims.slice().reverse()) {
        const found = claim.foundReportId;
        if (!found) continue;
        const id = String(found.id || found._id || found);
        if (!reportsById.has(id)) {
          // The API populates the report title; no extra user data is needed here.
          reportsById.set(id, { id, title: found.title || "بلاغ الغرض", userId: null });
        }
        requests.push({
          id: String(claim._id),
          userId,
          reportId: id,
          status: claim.status,
          submittedAt: claim.createdAt,
          pickupLocation: claim.pickupLocation,
          pickupTime: claim.pickupDate,
          decisionNote: claim.decisionNote || ""
        });
      }
    } catch (error) {
      errors.requests = error.message;
    }
    if (!active()) return;
    this.reports = [...reportsById.values()];
    this.matches = matches.sort((a, b) => b.score - a.score);
    this.requests = requests;
    this.loadErrors = errors;
    this.loading = false;
    this.renderAll();
    if (this.searchQuery && !this.searchLoading) this.search(this.searchQuery, false);
  }

  renderAll() {
    this.renderDashboard();
    this.renderReports();
    this.renderSearchResults();
    this.renderRequests();
  }

  renderDashboard() {
    document.getElementById("userName").textContent = this.currentUser.name;

    var reportsContainer = document.getElementById("recentReports");
    var matchesContainer = document.getElementById("dashboardMatches");

    this.clearContainer(reportsContainer);
    this.clearContainer(matchesContainer);

    var reportCount = 0;

    for (var i = this.reports.length - 1; i >= 0; i--) {
      var report = this.reports[i];

      if (report.userId === this.currentUser.id && reportCount < 3) {
        reportsContainer.appendChild(this.createReportCard(report));
        reportCount++;
      }
    }

    if (reportCount === 0) {
      this.showEmptyState(
        reportsContainer,
        this.loading ? "جارٍ تحميل البلاغات..." : (this.loadErrors.reports || "ما عندك بلاغات حاليًا. أضيفي بلاغًا من الأزرار بالأعلى.")
      );
    }

    var matchCount = 0;

    for (var j = 0; j < this.matches.length; j++) {
      var match = this.matches[j];

      if (match.userId === this.currentUser.id) {
        var foundReport = this.findReport(match.foundReportId);
        var lostReport = this.findReport(match.lostReportId);

        if (foundReport && lostReport) {
          matchesContainer.appendChild(
            this.createFoundCard(foundReport, match)
          );

          matchCount++;
        }
      }
    }

    if (matchCount === 0) {
      this.showEmptyState(
        matchesContainer,
        this.loading ? "جارٍ تحميل التطابقات..." : (this.loadErrors.matches || this.loadErrors.reports || "تظهر هنا التطابقات المحتملة لبلاغاتك المفقودة.")
      );
    }
  }

  async search(query, navigate = true) {
    this.searchQuery = query.trim();
    document.getElementById("searchInput").value = this.searchQuery;
    document.getElementById("dashboardSearchInput").value = this.searchQuery;
    if (navigate) window.location.hash = "search";
    const token = FindMeAPI.token();
    const version = (this.searchVersion || 0) + 1;
    this.searchVersion = version;
    this.searchResults = [];
    this.searchError = "";
    this.searchLoading = !!this.searchQuery;
    this.renderSearchResults();
    if (!this.searchQuery) return;
    try {
      const data = await FindMeAPI.request("/api/search?type=found&q=" + encodeURIComponent(this.searchQuery));
      if (token !== FindMeAPI.token() || version !== this.searchVersion) return;
      this.searchResults = data.reports.filter(report => report.type === "found");
    } catch (error) {
      if (token !== FindMeAPI.token() || version !== this.searchVersion) return;
      this.searchError = error.message;
      if (error.status === 401) { this.logout(); return; }
    }
    this.searchLoading = false;
    this.renderSearchResults();
  }

  renderSearchResults() {
    var container = document.getElementById("searchResults");
    var summary = document.getElementById("searchSummary");
    this.clearContainer(container);
    if (this.searchLoading) {
      summary.textContent = "جارٍ البحث...";
      return;
    }
    if (this.searchError) {
      summary.textContent = this.searchError;
      return;
    }
    if (!this.searchQuery) {
      summary.textContent = "اكتبي اسم الغرض للبحث.";
      return;
    }
    for (const report of this.searchResults) {
      container.appendChild(this.createFoundCard(report, this.findMatch(report.id)));
    }
    summary.textContent = "نتائج البحث عن «" + this.searchQuery + "» — " + this.searchResults.length;
    if (this.searchResults.length === 0) {
      this.showEmptyState(container, "ما لقينا بلاغًا بهذا الاسم. جرّبي كلمة ثانية.");
    }
  }

  renderReports() {
    if (!this.currentUser) return;
    var container = document.getElementById("myReports");
    var filter = document.getElementById("reportFilter").value;
    var count = 0;

    this.clearContainer(container);

    for (var i = this.reports.length - 1; i >= 0; i--) {
      var report = this.reports[i];
      var belongsToUser = report.userId === this.currentUser.id;
      var matchesFilter = filter === "all" || report.type === filter;

      if (belongsToUser && matchesFilter) {
        container.appendChild(this.createReportCard(report));
        count++;
      }
    }

    if (count === 0) {
      this.showEmptyState(
        container,
        this.loading ? "جارٍ تحميل البلاغات..." : (this.loadErrors.reports || "ما عندك بلاغات معروضة لهذا النوع.")
      );
    }
  }

  renderRequests() {
    var container = document.getElementById("myRequests");
    var count = 0;

    this.clearContainer(container);

    for (var i = this.requests.length - 1; i >= 0; i--) {
      var request = this.requests[i];

      if (request.userId !== this.currentUser.id) {
        continue;
      }

      var report = this.findReport(request.reportId);

      if (report) {
        container.appendChild(this.createRequestCard(request, report));
        count++;
      }
    }

    if (count === 0) {
      this.showEmptyState(
        container,
        this.loading ? "جارٍ تحميل الطلبات..." : (this.loadErrors.requests || "تظهر هنا طلبات الاستلام التي ترسلينها من صفحة تفاصيل البلاغ.")
      );
    }
  }

  createReportCard(report) {
    var card = this.createElement("article", "", "card");
    var header = this.createElement("div", "", "card-header");

    header.appendChild(
      this.createElement("h3", report.title, "card-title")
    );

    if (report.type === "lost") {
      header.appendChild(
        this.createElement("span", "مفقود", "badge badge-lost")
      );
    } else {
      header.appendChild(
        this.createElement("span", "موجود", "badge badge-found")
      );
    }

    card.appendChild(header);

    var details = this.createElement("dl", "", "details-list");

    this.addDetail(details, "الحالة", report.status === "open" ? (report.type === "lost" ? "جارٍ البحث" : "متاح") : report.status === "delivered" ? "تم التسليم" : report.status === "closed" ? "مغلق" : report.status);
    this.addDetail(details, "الموقع", report.location);
    this.addDetail(details, "وقت الفقد أو العثور", this.formatDate(report.eventTime));

    if (report.type === "found") {
      this.addCustodyDetails(details, report);
    }

    card.appendChild(details);

    card.appendChild(
      this.createLink(
        "عرض البلاغ",
        this.pages.reportDetails,
        "id",
        report.id
      )
    );

    return card;
  }

  createFoundCard(report, match) {
    var card = this.createElement("article", "", "card");
    var header = this.createElement("div", "", "card-header");

    header.appendChild(
      this.createElement("h3", report.title, "card-title")
    );

    header.appendChild(
      this.createElement(
        "span",
        this.custodyLabel(report.custody),
        "badge badge-" + report.custody
      )
    );

    card.appendChild(header);

    var details = this.createElement("dl", "", "details-list");

    this.addDetail(details, "موقع العثور", report.location);
    this.addDetail(details, "وقت العثور", this.formatDate(report.eventTime));
    this.addCustodyDetails(details, report);

    card.appendChild(details);

    if (match) {
      card.appendChild(this.createMatchNote(match));
    }

    card.appendChild(
      this.createLink(
        "عرض التفاصيل",
        this.pages.reportDetails,
        "id",
        report.id
      )
    );

    return card;
  }

  createMatchNote(match) {
    var note = this.createElement("div", "", "match-note");
    var lostReport = this.findReport(match.lostReportId);

    note.appendChild(
      this.createElement(
        "p",
        "قد يطابق بلاغك «" + lostReport.title + "» — درجة التطابق " + match.score + "/100."
      )
    );

    var reasons = this.createElement("ul", "", "reason-list");

    for (var i = 0; i < match.reasons.length; i++) {
      reasons.appendChild(
        this.createElement("li", match.reasons[i])
      );
    }

    note.appendChild(reasons);

    return note;
  }

  createRequestCard(request, report) {
    var card = this.createElement("article", "", "card");
    var header = this.createElement("div", "", "card-header");

    header.appendChild(
      this.createElement("h3", report.title, "card-title")
    );

    header.appendChild(
      this.createElement(
        "span",
        this.requestStatusLabel(request.status),
        "badge badge-" + request.status
      )
    );

    card.appendChild(header);

    var details = this.createElement("dl", "", "details-list");

    this.addDetail(
      details,
      "تاريخ إرسال الطلب",
      this.formatDate(request.submittedAt)
    );

    card.appendChild(details);

    var actions = this.createElement("div", "", "actions");

    actions.appendChild(
      this.createLink(
        "عرض البلاغ",
        this.pages.reportDetails,
        "id",
        report.id
      )
    );

    if (request.status === "accepted" || request.status === "completed") {
      var pickupPanel = this.createElement("div", "", "pickup-panel");

      pickupPanel.appendChild(
        this.createElement("h3", "تفاصيل الاستلام")
      );

      var pickupDetails = this.createElement("dl", "", "details-list");
      var pickupLocation = request.pickupLocation || "بانتظار تحديد المكان";
      var pickupTime = "بانتظار تحديد الموعد";

      if (request.pickupTime) {
        pickupTime = this.formatDate(request.pickupTime);
      }

      this.addDetail(pickupDetails, "مكان الاستلام", pickupLocation);
      this.addDetail(pickupDetails, "موعد الاستلام", pickupTime);

      pickupPanel.appendChild(pickupDetails);
      card.appendChild(pickupPanel);

      actions.appendChild(
        this.createLink(
          "تواصلي مع صاحبة البلاغ",
          this.pages.chat,
          "requestId",
          request.id
        )
      );
    }

    if (request.status === "pending") {
      card.appendChild(
        this.createElement(
          "p",
          "طلبك بانتظار مراجعة صاحبة البلاغ.",
          "request-note"
        )
      );
    }

    if (request.decisionNote) card.appendChild(this.createElement("p", request.decisionNote, "request-note"));

    if (request.status === "rejected") {
      card.appendChild(
        this.createElement(
          "p",
          "لم تتم الموافقة على هذا الطلب.",
          "request-note"
        )
      );
    }

    card.appendChild(actions);

    return card;
  }

  addCustodyDetails(details, report) {
    var locationLabel = "مكان الغرض الحالي";

    if (report.custody === "left") {
      locationLabel = "آخر موقع تمت مشاهدته فيه";
    }

    this.addDetail(
      details,
      "وضع الغرض",
      this.custodyLabel(report.custody)
    );

    this.addDetail(details, locationLabel, report.currentLocation);

    this.addDetail(
      details,
      "آخر تحديث للمكان",
      this.formatDate(report.custodyUpdatedAt || report.updatedAt)
    );
  }

  findReport(reportId) {
    for (var i = 0; i < this.reports.length; i++) {
      if (this.reports[i].id === reportId) {
        return this.reports[i];
      }
    }

    return null;
  }

  findMatch(foundReportId) {
    for (var i = 0; i < this.matches.length; i++) {
      var match = this.matches[i];

      if (
        match.userId === this.currentUser.id &&
        match.foundReportId === foundReportId &&
        this.findReport(match.lostReportId)
      ) {
        return match;
      }
    }

    return null;
  }

  custodyLabel(custody) {
    switch (custody) {
      case "held":
        return "مع الطالبة";

      case "security":
        return "عند الأمن";

      case "left":
        return "بمكانه حسب آخر مشاهدة";

      default:
        return "بانتظار التحديث";
    }
  }

  requestStatusLabel(status) {
    switch (status) {
      case "accepted":
        return "تمت الموافقة";

      case "pending":
        return "بانتظار المراجعة";

      case "rejected":
        return "مرفوض";
      case "completed":
        return "تم الاستلام";

      default:
        return "بانتظار التحديث";
    }
  }

  formatDate(value) {
    if (!value) return "غير محدد";
    var date = new Date(value);

    if (isNaN(date.getTime())) {
      return "غير محدد";
    }

    return date.toLocaleString("ar-SA", {
      calendar: "gregory",
      timeZone: "Asia/Riyadh",
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit"
    });
  }

  createElement(tagName, text, className) {
    var element = document.createElement(tagName);

    if (text) {
      element.appendChild(document.createTextNode(text));
    }

    if (className) {
      element.setAttribute("class", className);
    }

    return element;
  }

  addDetail(list, label, value) {
    var term = this.createElement("dt", label);
    var description = this.createElement("dd", value);

    list.appendChild(term);
    list.appendChild(description);
  }

  createLink(label, page, parameterName, parameterValue) {
    var link = this.createElement("a", label, "button button-light");

    var address =
      page +
      "?" +
      parameterName +
      "=" +
      encodeURIComponent(parameterValue);

    link.setAttribute("href", address);

    return link;
  }

  clearContainer(container) {
    while (container.firstChild) {
      container.removeChild(container.firstChild);
    }
  }

  showEmptyState(container, message) {
    var emptyState = this.createElement("div", "", "empty-state");

    emptyState.appendChild(
      this.createElement("p", message)
    );

    container.appendChild(emptyState);
  }
}

new FindMeApp();