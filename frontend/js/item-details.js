
class ItemDetails {

    constructor() {

        this.item = null;
        this.currentUser = null;

        this.token = localStorage.getItem("token");

        const params = new URLSearchParams(window.location.search);

        this.itemId = params.get("id");

        this.msg = document.getElementById("msg");

        this.setupEvents();
        this.loadItem();
    }

    async loadItem() {

        if (!this.token) {

            this.msg.textContent = "الرجاء تسجيل الدخول أولاً.";
            return;
        }

        if (!this.itemId) {

            this.msg.textContent = "لم يتم تحديد الغرض.";
            return;
        }

        try {

            const response = await fetch(
                "/api/reports/" + encodeURIComponent(this.itemId), {

                method: "GET",

                headers: {
                    "Authorization": "Bearer " + this.token
                }
            });

            const data = await response.json();

            if (!response.ok) {

                this.msg.textContent =
                    data.message || "تعذر جلب تفاصيل الغرض.";

                return;
            }

            this.item = data.report;

            await this.checkOwner();

            this.displayDetails();

        } catch (error) {

            this.msg.textContent = "حدث خطأ في الاتصال بالسيرفر.";
        }
    }

    async checkOwner() {

        const response = await fetch("/api/reports/my", {

            method: "GET",

            headers: {
                "Authorization": "Bearer " + this.token
            }
        });

        if (!response.ok) {
            throw new Error("Unable to check ownership");
        }

        const data = await response.json();

        this.currentUser = data.reports.some(
            (report) => report._id === this.item._id
        ) ? this.item.userId : null;
    }

    displayDetails() {

        document.getElementById("itemTitle").textContent =
            this.item.title;

        document.getElementById("itemKind").textContent =
            this.item.type === "found"
                ? "غرض موجود" : "غرض مفقود";

        document.getElementById("itemCategory").textContent =
            this.item.category;

        document.getElementById("itemLocation").textContent =
            this.item.location;

        document.getElementById("itemAt").textContent =
            this.formatDate(this.item.eventTime);

        document.getElementById("itemDescription").textContent =
            this.item.description || "لا يوجد وصف";

        const photo = document.getElementById("itemPhoto");

        if (this.item.image) {

            photo.src = this.item.image;
            photo.hidden = false;

        } else {

            photo.hidden = true;
        }

        document.getElementById("updateBtn").hidden = true;
        document.getElementById("claimBtn").hidden = true;
        document.getElementById("custodyDetails").hidden = true;

        if (this.item.type === "found") {

            this.displayCustody();
        }
    }

    formatDate(value) {

        if (!value) {
            return "غير محدد";
        }

        return new Date(value).toLocaleString("ar-SA", {
            calendar: "gregory"
        });
    }

    displayCustody() {

        document.getElementById("custodyDetails").hidden = false;

        const statusNames = {
            held: "مع الطالبة",
            security: "عند الأمن",
            left: "آخر مشاهدة"
        };

        document.getElementById("itemStatus").textContent =
            statusNames[this.item.custody] || "غير محدد";

        document.getElementById("itemCurrent").textContent =
            this.item.currentLocation || "غير محدد";

        document.getElementById("itemUpdated").textContent =
            this.formatDate(this.item.updatedAt);

        if (this.item.userId === this.currentUser) {

            document.getElementById("updateBtn").hidden = false;

        } else if (this.item.custody === "held" &&
                   this.item.status === "open") {

            document.getElementById("claimBtn").hidden = false;
        }
    }

    setupEvents() {

        document.getElementById("claimBtn")
            .addEventListener("click", () => {

                window.location.href =
                    "claim-item.html?id=" +
                    encodeURIComponent(this.itemId);
            });

        document.getElementById("updateBtn")
            .addEventListener("click", () => {
                this.openUpdateForm();
            });

        document.getElementById("cancelBtn")
            .addEventListener("click", () => {

                document.getElementById("updateSection")
                    .hidden = true;
            });

        document.getElementById("newStatus")
            .addEventListener("change", () => {
                this.toggleQuestion();
            });

        document.getElementById("updateForm")
            .addEventListener("submit", (event) => {
                this.updateItem(event);
            });
    }

    openUpdateForm() {

        document.getElementById("updateSection").hidden = false;

        document.getElementById("newStatus").value =
            this.item.custody;

        document.getElementById("newCurrent").value =
            this.item.currentLocation || "";

        const date = new Date();

        date.setMinutes(
            date.getMinutes() - date.getTimezoneOffset()
        );

        document.getElementById("newUpdated").value =
            date.toISOString().slice(0, 16);

        document.getElementById("newUpdated").readOnly = true;

        document.getElementById("newQuestion").value =
            this.item.verificationQuestion || "";

        document.getElementById("newQuestion").readOnly = true;

        this.toggleQuestion();
    }

    toggleQuestion() {

        const status = document.getElementById("newStatus").value;

        const question = document.getElementById("newQuestion");

        if (status === "held") {

            document.getElementById("updateVerify").hidden = false;

        } else {

            document.getElementById("updateVerify").hidden = true;
        }

        question.required = false;
    }

    async updateItem(event) {

        event.preventDefault();

        if (!this.item ||
            this.item.userId !== this.currentUser ||
            this.item.type !== "found") {

            return;
        }

        const update = {

            custody:
                document.getElementById("newStatus").value,

            currentLocation:
                document.getElementById("newCurrent").value.trim()
        };

        if (update.currentLocation === "") {

            this.msg.textContent = "الرجاء إدخال الموقع الحالي.";
            return;
        }

        if (update.custody === "held" &&
            !this.item.verificationQuestion) {

            this.msg.textContent =
                "لا يمكن اختيار هذه الحالة قبل إضافة سؤال تحقق.";

            return;
        }

        const submitButton =
            event.target.querySelector("button[type='submit']");

        submitButton.disabled = true;

        try {

            const response = await fetch(
                "/api/reports/" +
                encodeURIComponent(this.itemId) +
                "/status", {

                method: "PATCH",

                headers: {
                    "Content-Type": "application/json",
                    "Authorization": "Bearer " + this.token
                },

                body: JSON.stringify(update)
            });

            const data = await response.json();

            if (response.ok) {

                this.item = data.report;

                this.displayDetails();

                document.getElementById("updateSection")
                    .hidden = true;

                this.msg.textContent =
                    "تم تحديث موقع الغرض بنجاح.";

            } else {

                this.msg.textContent =
                    data.message || "تعذر تحديث الغرض.";
            }

        } catch (error) {

            this.msg.textContent =
                "حدث خطأ في الاتصال بالسيرفر.";

        } finally {

            submitButton.disabled = false;
        }
    }
}

new ItemDetails();
