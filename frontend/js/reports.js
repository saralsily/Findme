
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

    readImage(file) {

        return new Promise((resolve, reject) => {

            const reader = new FileReader();

            reader.onload = () => resolve(reader.result);

            reader.onerror = () => reject(reader.error);

            reader.readAsDataURL(file);
        });
    }

    async submitReport(event) {

        event.preventDefault();

        const msg = document.getElementById("msg");

        const report = {
            type: this.form.elements["kind"].value,
            title: this.form.elements["title"].value.trim(),
            category: this.form.elements["category"].value,
            location: this.form.elements["location"].value.trim(),
            eventTime: this.form.elements["at"].value,
            description: this.form.elements["description"].value.trim()
        };

        if (report.title === "" || report.location === "") {

            msg.textContent = "الرجاء تعبئة الحقول المطلوبة.";

            return;
        }

        if (report.type === "found") {

            report.custody = this.status.value;

            report.currentLocation =
                this.form.elements["current"].value.trim();

            report.verificationQuestion =
                this.question.value.trim();

            if (report.currentLocation === "" ||
                (report.custody === "held" &&
                 report.verificationQuestion === "")) {

                msg.textContent = "الرجاء إكمال معلومات الغرض.";

                return;
            }
        }

        const token = localStorage.getItem("token");

        if (!token) {

            msg.textContent = "الرجاء تسجيل الدخول أولاً.";

            return;
        }

        const submitButton =
            this.form.querySelector("button[type='submit']");

        submitButton.disabled = true;

        try {

            const photoInput = this.form.elements["photo"];
            const photo = photoInput ? photoInput.files[0] : null;

            if (photo) {

                if (photo.size > 60 * 1024) {

                    msg.textContent =
                        "حجم الصورة يجب ألا يتجاوز 60 KB.";

                    return;
                }

                report.image = await this.readImage(photo);
            }

            const response = await fetch("/api/reports", {

                method: "POST",

                headers: {
                    "Content-Type": "application/json",
                    "Authorization": "Bearer " + token
                },

                body: JSON.stringify(report)
            });

            const data = await response.json();

            if (response.ok) {

                msg.textContent = "تم إرسال البلاغ بنجاح.";

                this.form.reset();

                if (this.status) {
                    this.toggleQuestion();
                }

            } else {

                msg.textContent =
                    data.message || "تعذر إرسال البلاغ.";
            }

        } catch (error) {

            msg.textContent = "حدث خطأ أثناء إرسال البلاغ.";

        } finally {

            submitButton.disabled = false;
        }
    }
}

new ReportForm();
