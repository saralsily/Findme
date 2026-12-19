class ClaimForm {
    constructor(item) {
        this.item = item;
        this.form = document.getElementById("claimForm");
        document.getElementById("itemTitle").textContent = item.title;
        document.getElementById("question").textContent = item.verificationQuestion;
        this.form.hidden = false;
        this.form.addEventListener("submit", event => this.submitClaim(event));
    }

    async submitClaim(event) {
        event.preventDefault();
        const answer = document.getElementById("answer").value.trim();
        if (!answer) return;
        const button = this.form.querySelector("button[type=submit]");
        button.disabled = true;
        try {
            await FindMeAPI.request("/api/claims", "POST", {
                foundReportId: this.item.id,
                verificationAnswer: answer
            });
            document.getElementById("msg").textContent = "تم إرسال طلب الاستلام، بانتظار الموافقة.";
            this.form.hidden = true;
            document.getElementById("myRequestsLink").hidden = false;
        } catch (error) {
            FindMeAPI.showError(error);
            button.disabled = false;
        }
    }
}

class ReviewRequests {
    constructor(item) {
        this.item = item;
        this.requests = [];
        this.selectedRequest = null;
        this.setupEvents();
        this.loadRequests();
    }

    async loadRequests() {
        document.getElementById("itemTitle").textContent = this.item.title;
        document.getElementById("question").textContent = this.item.verificationQuestion || "لا يوجد سؤال";
        try {
            const data = await FindMeAPI.request("/api/claims/received");
            this.requests = data.claims.filter(request => request.foundReportId &&
                String(request.foundReportId._id || request.foundReportId.id) === this.item.id);
            this.displayRequests();
        } catch (error) { FindMeAPI.showError(error); }
    }

    displayRequests() {
        const list = document.getElementById("requestsList");
        list.textContent = "";
        const statusNames = {
            pending: "بانتظار المراجعة", accepted: "مقبول",
            rejected: "مرفوض", completed: "تم الاستلام"
        };
        const hasAccepted = this.requests.some(request => ["accepted", "completed"].includes(request.status));
        for (const request of this.requests) {
            const card = document.createElement("section");
            card.className = "card";
            const student = document.createElement("h3");
            student.textContent = request.requesterId?.name || "طالبة";
            const answer = document.createElement("p");
            answer.textContent = "الإجابة: " + (request.verificationAnswer || "");
            const status = document.createElement("p");
            status.textContent = "حالة الطلب: " + statusNames[request.status];
            card.append(student, answer, status);
            const actions = document.createElement("div");
            actions.className = "actions";
            if (request.status === "pending" && this.item.status === "open") {
                if (!hasAccepted) this.addButton(actions, "قبول الطلب", "button button-green", () => this.openPickupForm(request));
                this.addButton(actions, "رفض الطلب", "button button-primary", () => this.rejectRequest(request));
            }
            if (["accepted", "completed"].includes(request.status)) {
                const pickup = document.createElement("p");
                pickup.textContent = request.pickupLocation && request.pickupDate
                    ? "مكان الاستلام: " + request.pickupLocation + " | الموعد: " + FindMeAPI.formatDate(request.pickupDate)
                    : "بانتظار تحديد موعد الاستلام.";
                card.appendChild(pickup);
                const chat = document.createElement("a");
                chat.className = "button button-light";
                chat.href = "/pages/chat.html?requestId=" + encodeURIComponent(request._id);
                chat.textContent = "تواصلي مع صاحبة الطلب";
                actions.appendChild(chat);
                if (request.status === "accepted") {
                    this.addButton(actions, "تحديد أو تعديل الموعد", "button button-light", () => this.openPickupForm(request));
                    if (request.pickupDate && request.pickupLocation) {
                        this.addButton(actions, "تأكيد تسليم الغرض", "button button-green", () => this.completeRequest(request));
                    }
                }
            }
            card.appendChild(actions);
            list.appendChild(card);
        }
        if (this.requests.length === 0) list.textContent = "لا توجد طلبات استلام.";
    }

    addButton(parent, text, style, handler) {
        const button = document.createElement("button");
        button.type = "button";
        button.textContent = text;
        button.className = style;
        button.addEventListener("click", async () => {
            button.disabled = true;
            try { await handler(); } finally { button.disabled = false; }
        });
        parent.appendChild(button);
    }

    setupEvents() {
        document.getElementById("pickupForm").addEventListener("submit", event => this.acceptRequest(event));
        document.getElementById("cancelPickup").addEventListener("click", () => this.closePickupForm());
    }

    openPickupForm(request) {
        this.selectedRequest = request;
        document.getElementById("pickupForm").reset();
        document.getElementById("place").value = request.pickupLocation || "";
        document.getElementById("time").value = request.pickupDate
            ? FindMeAPI.localInput(request.pickupDate)
            : FindMeAPI.localInput(new Date(Date.now() + 3600000));
        document.getElementById("pickupSection").hidden = false;
        document.getElementById("place").focus();
    }

    closePickupForm() {
        this.selectedRequest = null;
        document.getElementById("pickupSection").hidden = true;
    }

    async acceptRequest(event) {
        event.preventDefault();
        const request = this.selectedRequest;
        if (!request || !["pending", "accepted"].includes(request.status)) return;
        const place = document.getElementById("place").value.trim();
        const time = new Date(document.getElementById("time").value);
        if (!place || Number.isNaN(time.getTime()) || time.getTime() <= Date.now()) {
            document.getElementById("msg").textContent = "حددي مكانًا وموعدًا مستقبليًا للاستلام.";
            return;
        }
        const button = event.target.querySelector("button[type=submit]");
        button.disabled = true;
        try {
            if (request.status === "pending") {
                await FindMeAPI.request("/api/claims/" + request._id + "/decision", "PATCH", { status: "accepted" });
                request.status = "accepted";
            }
            await FindMeAPI.request("/api/claims/" + request._id + "/pickup", "PATCH", {
                pickupLocation: place, pickupDate: time.toISOString()
            });
            this.closePickupForm();
            await this.loadRequests();
            document.getElementById("msg").textContent = "تمت الموافقة وتحديد موعد الاستلام.";
        } catch (error) {
            FindMeAPI.showError(error);
            await this.loadRequests();
        } finally { button.disabled = false; }
    }

    async rejectRequest(request) {
        try {
            await FindMeAPI.request("/api/claims/" + request._id + "/decision", "PATCH", { status: "rejected" });
            if (this.selectedRequest === request) this.closePickupForm();
            await this.loadRequests();
            document.getElementById("msg").textContent = "تم رفض الطلب.";
        } catch (error) { FindMeAPI.showError(error); }
    }

    async completeRequest(request) {
        if (!window.confirm("هل تم تسليم الغرض لصاحبته؟")) return;
        try {
            await FindMeAPI.request("/api/claims/" + request._id + "/complete", "PATCH");
            this.item.status = "delivered";
            await this.loadRequests();
            document.getElementById("msg").textContent = "تم تأكيد الاستلام.";
        } catch (error) { FindMeAPI.showError(error); }
    }
}

async function openClaimsPage() {
    const user = await FindMeAPI.requireUser();
    if (!user) return;
    const id = FindMeAPI.reportId();
    const data = await FindMeAPI.request("/api/reports/" + encodeURIComponent(id));
    const item = data.report;
    const owner = String(item.userId) === user.id;
    document.getElementById("detailBack").href = FindMeAPI.detailLink(id);
    if (item.type !== "found") throw new Error("هذا البلاغ ليس بلاغ موجودات.");
    if (document.getElementById("claimForm")) {
        if (owner || item.status !== "open" || item.custody !== "held" || !item.verificationQuestion) {
            throw new Error("طلب الاستلام غير متاح لهذا البلاغ.");
        }
        new ClaimForm(item);
    } else {
        if (!owner) throw new Error("مراجعة الطلبات متاحة لصاحبة البلاغ فقط.");
        new ReviewRequests(item);
    }
}

openClaimsPage().catch(error => FindMeAPI.showError(error));
