/*
 * Frontend 1 preview.
 * Accounts and example records stay in memory until the page reloads.
 */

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

    this.accounts = [
      {
        id: "user-1",
        name: "سارة",
        email: "sarah@example.com",
        password: "findme123"
      }
    ];

    /*
     * Frontend 2 adds these pages.
     * Update these filenames together when joining both parts.
     */
    this.pages = {
      lostReport: "/pages/report-lost.html",
      foundReport: "/pages/report-found.html",
      reportDetails: "/pages/item-details.html",
      chat: "chat.html"
    };

    this.pageNames = [
      "login",
      "register",
      "dashboard",
      "search",
      "reports",
      "requests"
    ];

    this.reports = [
      {
        id: "lost-1",
        userId: "user-1",
        type: "lost",
        title: "سماعات بيضاء",
        category: "سماعات",
        location: "المكتبة",
        eventTime: "2026-12-10T10:00:00+03:00",
        status: "جارٍ البحث",
        custody: "",
        currentLocation: "",
        updatedAt: ""
      },
      {
        id: "lost-2",
        userId: "user-1",
        type: "lost",
        title: "قارورة وردية",
        category: "قارورة",
        location: "الكافتيريا",
        eventTime: "2026-12-09T12:00:00+03:00",
        status: "جارٍ البحث",
        custody: "",
        currentLocation: "",
        updatedAt: ""
      },
      {
        id: "found-1",
        userId: "user-2",
        type: "found",
        title: "سماعات بيضاء",
        category: "سماعات",
        location: "المكتبة",
        eventTime: "2026-12-10T10:30:00+03:00",
        status: "متاح",
        custody: "held",
        currentLocation: "مع الطالبة التي عثرت عليها",
        updatedAt: "2026-12-10T11:00:00+03:00"
      },
      {
        id: "found-2",
        userId: "user-3",
        type: "found",
        title: "قارورة وردية",
        category: "قارورة",
        location: "الكافتيريا",
        eventTime: "2026-12-09T12:30:00+03:00",
        status: "متاح",
        custody: "security",
        currentLocation: "مكتب الأمن في كلية الحاسب",
        updatedAt: "2026-12-09T13:00:00+03:00"
      },
      {
        id: "found-3",
        userId: "user-4",
        type: "found",
        title: "حقيبة سوداء",
        category: "حقيبة",
        location: "مبنى كلية الحاسب",
        eventTime: "2026-12-10T09:00:00+03:00",
        status: "متاح",
        custody: "left",
        currentLocation: "على المقعد بجانب المدخل",
        updatedAt: "2026-12-10T09:15:00+03:00"
      },
      {
        id: "found-4",
        userId: "user-1",
        type: "found",
        title: "دفتر أزرق",
        category: "قرطاسية",
        location: "قاعة ٢١٠",
        eventTime: "2026-12-08T11:00:00+03:00",
        status: "متاح",
        custody: "security",
        currentLocation: "مكتب الأمن في كلية الحاسب",
        updatedAt: "2026-12-08T11:30:00+03:00"
      }
    ];

    /*
     * These are example matching results.
     * Backend 4 will supply the actual matches and reasons later.
     */
    this.matches = [
      {
        userId: "user-1",
        lostReportId: "lost-1",
        foundReportId: "found-1",
        reasons: [
          "نفس نوع الغرض",
          "نفس موقع الفقد",
          "وقت العثور قريب من وقت الفقد"
        ]
      },
      {
        userId: "user-1",
        lostReportId: "lost-2",
        foundReportId: "found-2",
        reasons: [
          "نفس نوع الغرض",
          "نفس الموقع",
          "العثور في اليوم نفسه"
        ]
      }
    ];

    this.requests = [
      {
        id: "request-1",
        userId: "user-1",
        reportId: "found-1",
        status: "accepted",
        submittedAt: "2026-12-10T11:15:00+03:00",
        pickupLocation: "مكتب الأمن في كلية الحاسب",
        pickupTime: "2026-12-13T12:00:00+03:00"
      },
      {
        id: "request-2",
        userId: "user-1",
        reportId: "found-2",
        status: "pending",
        submittedAt: "2026-12-10T12:00:00+03:00",
        pickupLocation: "",
        pickupTime: ""
      },
      {
        id: "request-3",
        userId: "user-1",
        reportId: "found-3",
        status: "rejected",
        submittedAt: "2026-12-09T10:00:00+03:00",
        pickupLocation: "",
        pickupTime: ""
      }
    ];

    this.bindEvents();
this.connectFrontendLinks();
this.restoreSession();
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
  var token = sessionStorage.getItem("findmeToken");

  if (!token) {
    this.showCurrentPage();
    return;
  }

  try {
    var response = await fetch("/api/auth/me", {
      headers: {
        "Authorization": "Bearer " + token
      }
    });

    if (!response.ok) {
      sessionStorage.removeItem("findmeToken");
      this.showCurrentPage();
      return;
    }

    var data = await response.json();

    this.currentUser = data.user;
    this.renderAll();
    this.showCurrentPage();

  } catch (error) {
    this.showCurrentPage();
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

    this.renderAll();
    window.location.hash = "dashboard";
    this.showCurrentPage();
  }

  logout() {
    sessionStorage.removeItem("findmeToken");
    this.currentUser = null;
    this.searchQuery = "";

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

    // The last records in the example array are the newest submissions.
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
        "ما عندك بلاغات حاليًا. أضيفي بلاغًا من الأزرار بالأعلى."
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
        "تظهر هنا التطابقات المحتملة لبلاغاتك المفقودة."
      );
    }
  }

  search(query) {
    this.searchQuery = query;

    document.getElementById("searchInput").value = query;
    document.getElementById("dashboardSearchInput").value = query;

    this.renderSearchResults();
    window.location.hash = "search";
  }

  renderSearchResults() {
    var container = document.getElementById("searchResults");
    var summary = document.getElementById("searchSummary");
    var query = this.searchQuery.toLowerCase();
    var count = 0;

    this.clearContainer(container);

    for (var i = 0; i < this.reports.length; i++) {
      var report = this.reports[i];

      if (report.type !== "found") {
        continue;
      }

      var title = report.title.toLowerCase();

      if (query === "" || title.indexOf(query) !== -1) {
        var match = this.findMatch(report.id);

        container.appendChild(this.createFoundCard(report, match));
        count++;
      }
    }

    if (query === "") {
      summary.textContent = "عدد بلاغات الموجودات المعروضة " + count;
    } else {
      summary.textContent =
        "نتائج البحث عن «" + this.searchQuery + "» — " + count;
    }

    if (count === 0) {
      this.showEmptyState(
        container,
        "ما لقينا بلاغًا بهذا الاسم. جرّبي كلمة ثانية أو اسمًا أقصر."
      );
    }
  }

  renderReports() {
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
        "ما عندك بلاغات معروضة لهذا النوع."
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
        "تظهر هنا طلبات الاستلام التي ترسلينها من صفحة تفاصيل البلاغ."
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

    this.addDetail(details, "الحالة", report.status);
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
        "قد يطابق بلاغك «" + lostReport.title + "»."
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

    if (request.status === "accepted") {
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
      this.formatDate(report.updatedAt)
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

      default:
        return "بانتظار التحديث";
    }
  }

  formatDate(value) {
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