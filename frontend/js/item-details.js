class ItemDetails {

    constructor(item, currentUser) {
        this.item = item;
        this.currentUser = currentUser;

        this.displayDetails();
        this.setupEvents();
    }

    displayDetails() {

        document.getElementById("itemTitle").textContent =
            this.item.title;

        document.getElementById("itemKind").textContent =
            this.item.kind === "found" ? "غرض موجود" : "غرض مفقود";

        document.getElementById("itemCategory").textContent =
            this.item.category;

        document.getElementById("itemLocation").textContent =
            this.item.location;

        document.getElementById("itemAt").textContent =
            this.item.at;

        document.getElementById("itemDescription").textContent =
            this.item.description;

        if (this.item.kind === "found") {
            this.displayCustody();
        }
    }

    displayCustody() {

        document.getElementById("custodyDetails").hidden = false;

        const statusNames = {
            held: "مع الطالبة",
            security: "عند الأمن",
            left: "آخر مشاهدة"
        };

        document.getElementById("itemStatus").textContent =
            statusNames[this.item.status];

        document.getElementById("itemCurrent").textContent =
            this.item.current;

        document.getElementById("itemUpdated").textContent =
            this.item.updated;

        if (this.item.user === this.currentUser) {

            document.getElementById("updateBtn").hidden = false;

        } else if (this.item.status === "held") {

            document.getElementById("claimBtn").hidden = false;
        }
    }
    setupEvents() {
        document.getElementById("claimBtn")
    .addEventListener("click", () => {
        window.location.href = "claim-item.html";
    });

    document.getElementById("updateBtn")
        .addEventListener("click", () => {
            this.openUpdateForm();
        });

    document.getElementById("cancelBtn")
        .addEventListener("click", () => {
            document.getElementById("updateSection").hidden = true;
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
        this.item.status;

    document.getElementById("newCurrent").value =
        this.item.current;

    document.getElementById("newUpdated").value =
        this.item.updated.replace(" ", "T");

    document.getElementById("newQuestion").value =
        this.item.question || "";

    this.toggleQuestion();
}

toggleQuestion() {

    const status = document.getElementById("newStatus").value;
    const question = document.getElementById("newQuestion");

    if (status === "held") {
        document.getElementById("updateVerify").hidden = false;
        question.required = true;
    } else {
        document.getElementById("updateVerify").hidden = true;
        question.required = false;
        question.value = "";
    }
}

updateItem(event) {

    event.preventDefault();

    if (this.item.user !== this.currentUser ||
        this.item.kind !== "found") {
        return;
    }

    this.item.status =
        document.getElementById("newStatus").value;

    this.item.current =
        document.getElementById("newCurrent").value;

    this.item.updated =
        document.getElementById("newUpdated").value;

    this.item.question =
        document.getElementById("newQuestion").value;

    this.displayDetails();

    document.getElementById("updateSection").hidden = true;

    document.getElementById("msg").textContent =
        "تم تحديث بيانات الغرض تجريبيًا.";
}
}

// Temporary mock data
new ItemDetails({
    id: 1,
    user: "student1",
    kind: "found",
    title: "سماعات بيضاء",
    category: "سماعات",
    location: "المكتبة",
    at: "2026-12-10 09:00",
    description: "سماعات داخل علبة بيضاء",
    status: "held",
    current: "كلية الحاسب",
    updated: "2026-12-10 10:00"
}, "student1");