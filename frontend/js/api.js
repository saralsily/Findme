// Shared API and session helpers for both frontend sections.
const FindMeAPI = {
  token() {
    return sessionStorage.getItem("findmeToken");
  },

  async request(path, method = "GET", body) {
    const headers = {};
    if (this.token()) headers.Authorization = "Bearer " + this.token();
    if (body !== undefined) headers["Content-Type"] = "application/json";

    let response;
    try {
      response = await fetch(path, {
        method,
        headers,
        body: body === undefined ? undefined : JSON.stringify(body)
      });
    } catch (_) {
      throw new Error("تعذر الاتصال بالخادم. تأكدي من تشغيله.");
    }

    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      const error = new Error(data.message || "تعذر تنفيذ العملية.");
      error.status = response.status;
      throw error;
    }
    return data;
  },

  async requireUser() {
    try {
      if (!this.token()) throw Object.assign(new Error("يجب تسجيل الدخول أولاً."), { status: 401 });
      return (await this.request("/api/auth/me")).user;
    } catch (error) {
      if (error.status === 401 || error.status === 404) {
        sessionStorage.removeItem("findmeToken");
        window.location.replace("/#login");
        return null;
      }
      throw error;
    }
  },

  reportId() {
    const id = new URLSearchParams(window.location.search).get("id");
    if (!id) throw new Error("لم يتم تحديد البلاغ.");
    return id;
  },

  formatDate(value) {
    if (!value || Number.isNaN(new Date(value).getTime())) return "غير محدد";
    return new Date(value).toLocaleString("ar-SA", {
      calendar: "gregory", timeZone: "Asia/Riyadh",
      dateStyle: "medium", timeStyle: "short"
    });
  },

  localInput(value = new Date()) {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "";
    return new Date(date.getTime() - date.getTimezoneOffset() * 60000)
      .toISOString().slice(0, 16);
  },

  showError(error) {
    const msg = document.getElementById("msg");
    if (msg) msg.textContent = error.message || "حدث خطأ.";
    if (error.status === 401) {
      sessionStorage.removeItem("findmeToken");
      window.location.replace("/#login");
    }
  },

  detailLink(id) {
    return "/pages/item-details.html?id=" + encodeURIComponent(id);
  }
};
