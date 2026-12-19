class ItemDetails {
    constructor(item, currentUser) {
        this.item = item;
        this.currentUser = currentUser;
        this.displayDetails();
        this.setupEvents();
    }

    get isOwner() {
        return String(this.item.userId) === this.currentUser.id;
    }

    displayDetails() {
        const item = this.item;
        document.getElementById("itemTitle").textContent = item.title;
        document.getElementById("itemKind").textContent = item.type === "found" ? "غرض موجود" : "غرض مفقود";
        document.getElementById("itemCategory").textContent = item.category;
        document.getElementById("itemLocation").textContent = item.location;
        document.getElementById("itemAt").textContent = FindMeAPI.formatDate(item.eventTime);
        document.getElementById("itemDescription").textContent = item.description || "لا يوجد وصف";
        document.getElementById("reportState").textContent =
            item.status === "delivered" ? "تم التسليم" : item.status === "closed" ? "مغلق" : item.type === "lost" ? "جارٍ البحث" : "متاح";
        const photo = document.getElementById("itemPhoto");
        if (item.image && /^data:image\/(jpeg|png|webp);base64,/.test(item.image)) {
            photo.src = item.image;
            photo.hidden = false;
        }
        if (item.type === "found") this.displayCustody();
        document.getElementById("updateBtn").hidden = !(this.isOwner && item.type === "found" && item.status === "open");
        document.getElementById("reviewBtn").hidden = !(this.isOwner && item.type === "found");
        document.getElementById("closeReportBtn").hidden = !(this.isOwner && item.type === "lost" && item.status === "open");
        document.getElementById("claimBtn").hidden =
            this.isOwner || item.type !== "found" || item.status !== "open" ||
            item.custody !== "held" || !item.verificationQuestion;
    }

    displayCustody() {
        document.getElementById("custodyDetails").hidden = false;
        const statusNames = { held: "مع الطالبة", security: "عند الأمن", left: "آخر مشاهدة" };
        document.getElementById("itemStatus").textContent = statusNames[this.item.custody] || "غير محدد";
        document.getElementById("itemCurrent").textContent = this.item.currentLocation || "غير محدد";
        document.getElementById("itemUpdated").textContent =
            FindMeAPI.formatDate(this.item.custodyUpdatedAt || this.item.updatedAt);
    }

    setupEvents() {
        document.getElementById("claimBtn").addEventListener("click", () => {
            window.location.href = "claim-item.html?id=" + encodeURIComponent(this.item.id);
        });
        document.getElementById("reviewBtn").addEventListener("click", () => {
            window.location.href = "review-requests.html?id=" + encodeURIComponent(this.item.id);
        });
        document.getElementById("closeReportBtn").addEventListener("click", async () => {
            if (!window.confirm("هل تم العثور على غرضك وتريدين إغلاق البلاغ؟")) return;
            try {
                const data = await FindMeAPI.request("/api/reports/" + this.item.id + "/status", "PATCH", { status: "closed" });
                this.item = data.report;
                this.displayDetails();
                document.getElementById("msg").textContent = "تم إغلاق البلاغ.";
            } catch (error) { FindMeAPI.showError(error); }
        });
        document.getElementById("updateBtn").addEventListener("click", () => this.openUpdateForm());
        document.getElementById("cancelBtn").addEventListener("click", () => {
            document.getElementById("updateSection").hidden = true;
        });
        document.getElementById("newStatus").addEventListener("change", () => this.toggleQuestion());
        document.getElementById("updateForm").addEventListener("submit", event => this.updateItem(event));
    }

    openUpdateForm() {
        document.getElementById("updateSection").hidden = false;
        document.getElementById("newStatus").value = this.item.custody || "held";
        document.getElementById("newCurrent").value = this.item.currentLocation;
        document.getElementById("newUpdated").value = FindMeAPI.localInput();
        document.getElementById("newQuestion").value = this.item.verificationQuestion || "";
        this.toggleQuestion();
    }

    toggleQuestion() {
        const held = document.getElementById("newStatus").value === "held";
        const question = document.getElementById("newQuestion");
        document.getElementById("updateVerify").hidden = !held;
        question.required = held;
        if (!held) question.value = "";
    }

    async updateItem(event) {
        event.preventDefault();
        if (!this.isOwner || this.item.type !== "found") return;
        const button = event.target.querySelector("button[type=submit]");
        button.disabled = true;
        try {
            const data = await FindMeAPI.request("/api/reports/" + this.item.id + "/status", "PATCH", {
                custody: document.getElementById("newStatus").value,
                currentLocation: document.getElementById("newCurrent").value.trim(),
                custodyUpdatedAt: new Date(document.getElementById("newUpdated").value).toISOString(),
                verificationQuestion: document.getElementById("newQuestion").value.trim()
            });
            this.item = data.report;
            this.displayDetails();
            document.getElementById("updateSection").hidden = true;
            document.getElementById("msg").textContent = "تم تحديث بيانات الغرض.";
        } catch (error) {
            FindMeAPI.showError(error);
        } finally {
            button.disabled = false;
        }
    }
}

async function openDetails() {
    const user = await FindMeAPI.requireUser();
    if (!user) return;
    const id = FindMeAPI.reportId();
    const data = await FindMeAPI.request("/api/reports/" + encodeURIComponent(id));
    new ItemDetails(data.report, user);
}
openDetails().catch(error => FindMeAPI.showError(error));
