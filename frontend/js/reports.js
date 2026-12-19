class ReportForm {

    constructor() {

        this.form = document.getElementById("lostReportForm") ||
                    document.getElementById("foundReportForm");

        this.status = document.getElementById("status");
        this.verify = document.getElementById("verify");
        this.question = document.getElementById("question");

        if (this.status) {

            this.status.addEventListener("change", () => {
                this.toggleQuestion();
            });

            this.toggleQuestion();
        }

        this.form.addEventListener("submit", (event) => {
            this.submitReport(event);
        });

        this.form.querySelector("button[type='submit']")
            .disabled = false;
    }

    toggleQuestion() {

        if (this.status.value === "held") {

            this.verify.hidden = false;
            this.question.required = true;

        } else {

            this.verify.hidden = true;
            this.question.required = false;
            this.question.value = "";
        }
    }

    submitReport(event) {

        event.preventDefault();

        const report = {
            kind: this.form.elements["kind"].value,
            title: this.form.elements["title"].value.trim(),
            category: this.form.elements["category"].value,
            location: this.form.elements["location"].value.trim(),
            at: this.form.elements["at"].value,
            description: this.form.elements["description"].value.trim()
        };

        if (report.title === "" || report.location === "") {

            document.getElementById("msg").textContent =
                "الرجاء تعبئة الحقول المطلوبة.";

            return;
        }

        if (report.kind === "found") {

            report.status = this.status.value;

            report.current =
                this.form.elements["current"].value.trim();

            report.updated =
                this.form.elements["updated"].value;

            report.question = this.question.value.trim();

            if (report.current === "" ||
                (report.status === "held" && report.question === "")) {

                document.getElementById("msg").textContent =
                    "الرجاء إكمال معلومات الغرض.";

                return;
            }
        }

        console.log(report);

        document.getElementById("msg").textContent =
            "تم تجهيز بيانات البلاغ بنجاح تجريبيًا.";
    }
}

new ReportForm();