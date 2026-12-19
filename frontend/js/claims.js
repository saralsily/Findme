class ClaimForm {

    constructor(item) {
        this.item = item;
        this.form = document.getElementById("claimForm");

        this.displayQuestion();

        this.form.addEventListener("submit", (event) => { this.submitClaim(event); });
    }

    displayQuestion() {

        document.getElementById("itemTitle").textContent =
            this.item.title;

        document.getElementById("question").textContent =
            this.item.question;
    }

    submitClaim(event) {

        event.preventDefault();

        const answer =
            document.getElementById("answer").value.trim();

        if (answer === "") {
            document.getElementById("msg").textContent =
                "الرجاء كتابة الإجابة.";
            return;
        }

        this.claim = {
            itemId: this.item.id,
            answer: answer,
            status: "pending"
        };

        document.getElementById("msg").textContent =
            "تم إرسال الطلب تجريبيًا، بانتظار الموافقة.";

        this.form.hidden = true;
    }
}

// Temporary mock data
if (document.getElementById("claimForm")) {

    new ClaimForm({
        id: 1,
        title: "سماعات بيضاء",
        question: "وش العلامة الموجودة داخل علبة السماعات؟"
    });
}
class ReviewRequests {

    constructor(item, requests) {
        this.item = item;
        this.requests = requests;
        this.selectedRequest = null;

        this.displayRequests();
        this.setupEvents();
    }

    displayRequests() {

        document.getElementById("itemTitle").textContent =
            this.item.title;

        document.getElementById("question").textContent =
            this.item.question;

        const list = document.getElementById("requestsList");

        list.textContent = "";

        const statusNames = {
            pending: "بانتظار المراجعة",
            accepted: "مقبول",
            rejected: "مرفوض"
        };

        const hasAccepted = this.requests.some(
            request => request.status === "accepted"
        );

        for (const request of this.requests) {

            const card = document.createElement("section");
            card.className = "card";

            const student = document.createElement("h3");
            student.textContent = request.user;

            const answer = document.createElement("p");
            answer.textContent = "الإجابة: " + request.answer;

            const status = document.createElement("p");
            status.textContent =
                "حالة الطلب: " + statusNames[request.status];

            card.appendChild(student);
            card.appendChild(answer);
            card.appendChild(status);

            if (request.status === "pending" && !hasAccepted) {

                const acceptBtn = document.createElement("button");
                acceptBtn.textContent = "قبول الطلب";
                acceptBtn.className = "button button-green";

                acceptBtn.addEventListener("click", () => {
                    this.openPickupForm(request);
                });

                const rejectBtn = document.createElement("button");
                rejectBtn.textContent = "رفض الطلب";
                rejectBtn.className = "button button-primary";

                rejectBtn.addEventListener("click", () => {
                    this.rejectRequest(request);
                });

                card.appendChild(acceptBtn);
                card.appendChild(rejectBtn);
            }

            if (request.status === "accepted") {

                const pickup = document.createElement("p");

                pickup.textContent =
                    "مكان الاستلام: " + request.place +
                    " | الموعد: " + request.time;

                card.appendChild(pickup);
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

        this.selectedRequest = request;

        document.getElementById("pickupForm").reset();

        document.getElementById("pickupSection").hidden = false;
    }

    closePickupForm() {

        this.selectedRequest = null;

        document.getElementById("pickupSection").hidden = true;
    }

    acceptRequest(event) {

        event.preventDefault();

        if (!this.selectedRequest ||
            this.selectedRequest.status !== "pending") {
            return;
        }

        const place =
            document.getElementById("place").value.trim();

        const time =
            document.getElementById("time").value;

        if (place === "" || time === "") {
            document.getElementById("msg").textContent =
                "الرجاء تحديد مكان ووقت الاستلام.";
            return;
        }

        this.selectedRequest.place = place;
        this.selectedRequest.time = time;
        this.selectedRequest.status = "accepted";

        this.closePickupForm();
        this.displayRequests();

        document.getElementById("msg").textContent =
            "تم قبول الطلب تجريبيًا.";
    }

    rejectRequest(request) {

        request.status = "rejected";

        if (this.selectedRequest === request) {
            this.closePickupForm();
        }

        this.displayRequests();

        document.getElementById("msg").textContent =
            "تم رفض الطلب تجريبيًا.";
    }
}

if (document.getElementById("requestsList")) {

    new ReviewRequests({

        id: 1,
        title: "سماعات بيضاء",
        question: "وش العلامة الموجودة داخل علبة السماعات؟"

    }, [

        {
            id: 101,
            user: "الطالبة الأولى",
            answer: "فيه ملصق على شكل نجمة داخل العلبة.",
            status: "pending"
        },

        {
            id: 102,
            user: "الطالبة الثانية",
            answer: "فيه حرف A داخل العلبة.",
            status: "pending"
        }

    ]);
}