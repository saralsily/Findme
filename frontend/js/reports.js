class ReportForm {
    constructor() {
        this.form = document.getElementById("lostReportForm") ||
                    document.getElementById("foundReportForm");
        this.status = document.getElementById("status");
        this.verify = document.getElementById("verify");
        this.question = document.getElementById("question");
        this.button = this.form.querySelector("button[type='submit']");
        if (this.status) {
            this.status.addEventListener("change", () => this.toggleQuestion());
            this.toggleQuestion();
            this.form.elements.updated.value = FindMeAPI.localInput();
        }
        this.form.elements.at.value = FindMeAPI.localInput();
        this.form.addEventListener("submit", event => this.submitReport(event));
        this.button.disabled = false;
    }

    toggleQuestion() {
        const held = this.status.value === "held";
        this.verify.hidden = !held;
        this.question.required = held;
        if (!held) this.question.value = "";
    }

    async readPhoto() {
        const file = this.form.elements.photo.files[0];
        if (!file) return "";
        if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) ||
            file.size > 1024 * 1024) {
            throw new Error("اختاري صورة JPG أو PNG أو WebP لا تتجاوز ١ ميغابايت.");
        }
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(reader.result);
            reader.onerror = () => reject(new Error("تعذر قراءة الصورة."));
            reader.readAsDataURL(file);
        });
    }

    async submitReport(event) {
        event.preventDefault();
        const fields = this.form.elements;
        const msg = document.getElementById("msg");
        const report = {
            type: fields.kind.value,
            title: fields.title.value.trim(),
            category: fields.category.value,
            location: fields.location.value.trim(),
            eventTime: new Date(fields.at.value).toISOString(),
            description: fields.description.value.trim()
        };
        if (!report.title || !report.location) {
            msg.textContent = "الرجاء تعبئة الحقول المطلوبة.";
            return;
        }
        if (report.type === "found") {
            report.custody = this.status.value;
            report.currentLocation = fields.current.value.trim();
            report.custodyUpdatedAt = new Date(fields.updated.value).toISOString();
            report.verificationQuestion = this.question.value.trim();
            if (!report.currentLocation || (report.custody === "held" && !report.verificationQuestion)) {
                msg.textContent = "الرجاء إكمال معلومات الغرض.";
                return;
            }
        }
        this.button.disabled = true;
        try {
            report.image = await this.readPhoto();
            const data = await FindMeAPI.request("/api/reports", "POST", report);
            msg.textContent = "تم نشر البلاغ بنجاح.";
            window.location.assign(FindMeAPI.detailLink(data.report.id));
        } catch (error) {
            FindMeAPI.showError(error);
            this.button.disabled = false;
        }
    }
}

FindMeAPI.requireUser().then(user => {
    if (user) new ReportForm();
}).catch(error => FindMeAPI.showError(error));
