
class ClaimForm {

    constructor() {

        this.form = document.getElementById("claimForm");
        this.msg = document.getElementById("msg");

        this.token = localStorage.getItem("token");

        const params = new URLSearchParams(window.location.search);

        this.itemId = params.get("id");

        this.item = null;

        this.form.hidden = true;

        this.form.addEventListener("submit", (event) => {
            this.submitClaim(event);
        });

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
                    data.message || "تعذر جلب بيانات الغرض.";

                return;
            }

            this.item = data.report;

            if (this.item.type !== "found" ||
                this.item.custody !== "held" ||
                this.item.status !== "open" ||
                !this.item.verificationQuestion) {

                this.msg.textContent =
                    "هذا الغرض غير متاح لطلب الاستلام.";

                return;
            }

            this.displayQuestion();

            this.form.hidden = false;

        } catch (error) {

            this.msg.textContent = "حدث خطأ في الاتصال بالسيرفر.";
        }
    }

    displayQuestion() {

        document.getElementById("itemTitle").textContent =
            this.item.title;

        document.getElementById("question").textContent =
            this.item.verificationQuestion;
    }

    async submitClaim(event) {

        event.preventDefault();

        const answer =
            document.getElementById("answer").value.trim();

        if (answer === "" || answer.length > 1000) {

            this.msg.textContent = "الرجاء كتابة إجابة صالحة.";
            return;
        }

        const claim = {

            foundReportId: this.itemId,

            verificationAnswer: answer
        };

        const submitButton =
            this.form.querySelector("button[type='submit']");

        submitButton.disabled = true;

        try {

            const response = await fetch("/api/claims", {

                method: "POST",

                headers: {
                    "Content-Type": "application/json",
                    "Authorization": "Bearer " + this.token
                },

                body: JSON.stringify(claim)
            });

            const data = await response.json();

            if (response.ok) {

                this.msg.textContent =
                    "تم إرسال الطلب بنجاح، بانتظار الموافقة.";

                this.form.hidden = true;

            } else {

                this.msg.textContent =
                    data.message || "تعذر إرسال الطلب.";
            }

        } catch (error) {

            this.msg.textContent = "حدث خطأ في الاتصال بالسيرفر.";

        } finally {

            submitButton.disabled = false;
        }
    }
}


class ReviewRequests {

    constructor() {

        this.item = null;
        this.requests = [];
        this.selectedRequest = null;
        this.busy = false;

        this.msg = document.getElementById("msg");

        this.token = localStorage.getItem("token");

        const params = new URLSearchParams(window.location.search);

        this.itemId = params.get("id");

        this.setupEvents();
        this.loadRequests();
    }

    async sendRequest(url, method = "GET", body = null) {

        const options = {

            method: method,

            headers: {
                "Content-Type": "application/json",
                "Authorization": "Bearer " + this.token
            }
        };

        if (body !== null) {

            options.body = JSON.stringify(body);
        }

        const response = await fetch(url, options);

        const data = await response.json();

        if (!response.ok) {

            throw new Error(
                data.message || "تعذر تنفيذ العملية."
            );
        }

        return data;
    }

    async loadRequests() {

        if (!this.token) {

            this.msg.textContent = "الرجاء تسجيل الدخول أولاً.";
            return;
        }

        if (!this.itemId) {

            this.msg.textContent = "لم يتم تحديد الغرض.";
            return;
        }

        try {

            const itemData = await this.sendRequest(
                "/api/reports/" + encodeURIComponent(this.itemId)
            );

            const data = await this.sendRequest(
                "/api/claims/received"
            );

            this.item = itemData.report;

            this.requests = data.claims.filter((request) => {

                const reportId = request.foundReportId
                    ? request.foundReportId._id
                    : null;

                return reportId === this.itemId;
            });

            this.displayRequests();

        } catch (error) {

            this.msg.textContent = error.message;
        }
    }

    displayRequests() {

        document.getElementById("itemTitle").textContent =
            this.item.title;

        document.getElementById("question").textContent =
            this.item.verificationQuestion || "";

        const list = document.getElementById("requestsList");

        list.textContent = "";

        const statusNames = {

            pending: "بانتظار المراجعة",
            accepted: "مقبول",
            rejected: "مرفوض",
            completed: "تم التسليم"
        };

        const hasAccepted = this.requests.some(
            request => request.status === "accepted" ||
                       request.status === "completed"
        );

        for (const request of this.requests) {

            const card = document.createElement("section");
            card.className = "card";

            const student = document.createElement("h3");

            student.textContent = request.requesterId
                ? request.requesterId.name
                : "طالبة";

            const answer = document.createElement("p");

            answer.textContent =
                "الإجابة: " + (request.verificationAnswer || "");

            const status = document.createElement("p");

            status.textContent =
                "حالة الطلب: " +
                (statusNames[request.status] || request.status);

            card.appendChild(student);
            card.appendChild(answer);
            card.appendChild(status);

            if (request.status === "pending" &&
                !hasAccepted &&
                this.item.status === "open") {

                const acceptBtn = document.createElement("button");

                acceptBtn.textContent = "قبول الطلب";

                acceptBtn.className = "button button-green";

                acceptBtn.addEventListener("click", () => {
                    this.openPickupForm(request);
                });

                card.appendChild(acceptBtn);
            }

            if (request.status === "pending" &&
                this.item.status === "open") {

                const rejectBtn = document.createElement("button");

                rejectBtn.textContent = "رفض الطلب";

                rejectBtn.className = "button button-primary";

                rejectBtn.addEventListener("click", () => {
                    this.rejectRequest(request);
                });

                card.appendChild(rejectBtn);
            }

            if (request.status === "accepted" ||
                request.status === "completed") {

                const pickup = document.createElement("p");

                if (request.pickupDate && request.pickupLocation) {

                    const date = new Date(
                        request.pickupDate
                    ).toLocaleString("ar-SA", {
                        calendar: "gregory"
                    });

                    pickup.textContent =
                        "مكان الاستلام: " + request.pickupLocation +
                        " | الموعد: " + date;

                } else {

                    pickup.textContent =
                        "لم يتم تحديد موعد الاستلام بعد.";
                }

                card.appendChild(pickup);
            }

            if (request.status === "accepted") {

                const scheduleBtn = document.createElement("button");

                scheduleBtn.textContent = "تحديد موعد الاستلام";

                scheduleBtn.className = "button button-green";

                scheduleBtn.addEventListener("click", () => {
                    this.openPickupForm(request);
                });

                card.appendChild(scheduleBtn);

                if (request.pickupDate && request.pickupLocation) {

                    const completeBtn =
                        document.createElement("button");

                    completeBtn.textContent = "تأكيد تسليم الغرض";

                    completeBtn.className = "button button-primary";

                    completeBtn.addEventListener("click", () => {
                        this.completeRequest(request);
                    });

                    card.appendChild(completeBtn);
                }
            }

            list.appendChild(card);
        }

        if (this.requests.length === 0) {

            list.textContent = "لا توجد طلبات استلام.";
        }
    }

    setupEvents() {

        document.getElementById("pickupForm")
            .addEventListener("submit", (event) => {
                this.acceptRequest(event);
            });

        document.getElementById("cancelPickup")
            .addEventListener("click", () => {
                this.closePickupForm();
            });
    }

    openPickupForm(request) {

        if (this.busy) {
            return;
        }

        this.selectedRequest = request;

        document.getElementById("pickupForm").reset();

        document.getElementById("place").value =
            request.pickupLocation || "";

        document.getElementById("pickupSection").hidden = false;
    }

    closePickupForm() {

        if (this.busy) {
            return;
        }

        this.selectedRequest = null;

        document.getElementById("pickupSection").hidden = true;
    }

    async acceptRequest(event) {

        event.preventDefault();

        if (this.busy || !this.selectedRequest) {
            return;
        }

        const request = this.selectedRequest;

        if (request.status !== "pending" &&
            request.status !== "accepted") {
            return;
        }

        const place =
            document.getElementById("place").value.trim();

        const time =
            document.getElementById("time").value;

        const date = new Date(time);

        if (place === "" ||
            place.length > 300 ||
            !time ||
            Number.isNaN(date.getTime()) ||
            date.getTime() <= Date.now()) {

            this.msg.textContent =
                "الرجاء تحديد مكان صالح وموعد مستقبلي للاستلام.";

            return;
        }

        this.busy = true;

        try {

            if (request.status === "pending") {

                await this.sendRequest(

                    "/api/claims/" + request._id + "/decision",

                    "PATCH",

                    { status: "accepted" }
                );

                request.status = "accepted";
            }

            await this.sendRequest(

                "/api/claims/" + request._id + "/pickup",

                "PATCH",

                {
                    pickupLocation: place,
                    pickupDate: date.toISOString()
                }
            );

            this.selectedRequest = null;

            document.getElementById("pickupSection").hidden = true;

            this.msg.textContent =
                "تم قبول الطلب وتحديد موعد الاستلام بنجاح.";

            await this.loadRequests();

        } catch (error) {

            this.selectedRequest = null;

            document.getElementById("pickupSection").hidden = true;

            this.msg.textContent = error.message;

            await this.loadRequests();

        } finally {

            this.busy = false;
        }
    }

    async rejectRequest(request) {

        if (this.busy) {
            return;
        }

        this.busy = true;

        try {

            await this.sendRequest(

                "/api/claims/" + request._id + "/decision",

                "PATCH",

                { status: "rejected" }
            );

            if (this.selectedRequest === request) {

                this.selectedRequest = null;

                document.getElementById("pickupSection").hidden = true;
            }

            this.msg.textContent = "تم رفض الطلب بنجاح.";

            await this.loadRequests();

        } catch (error) {

            this.msg.textContent = error.message;

        } finally {

            this.busy = false;
        }
    }

    async completeRequest(request) {

        if (this.busy) {
            return;
        }

        const confirmed = window.confirm(
            "هل تم تسليم الغرض لصاحبته بالفعل؟"
        );

        if (!confirmed) {
            return;
        }

        this.busy = true;

        try {

            await this.sendRequest(

                "/api/claims/" + request._id + "/complete",

                "PATCH"
            );

            this.msg.textContent = "تم تأكيد تسليم الغرض بنجاح.";

            await this.loadRequests();

        } catch (error) {

            this.msg.textContent = error.message;

        } finally {

            this.busy = false;
        }
    }
}


if (document.getElementById("claimForm")) {

    new ClaimForm();
}

if (document.getElementById("requestsList")) {

    new ReviewRequests();
}
