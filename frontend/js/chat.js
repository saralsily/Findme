async function openChat() {
    const user = await FindMeAPI.requireUser();
    if (!user) return;
    const id = new URLSearchParams(location.search).get("requestId");
    if (!id) throw new Error("لم يتم تحديد الطلب.");
    const path = "/api/claims/" + encodeURIComponent(id) + "/messages";
    const list = document.getElementById("messagesList");
    const form = document.getElementById("chatForm");
    const input = document.getElementById("chatMessage");
    let refreshing = false;

    function render(messages) {
        list.textContent = "";
        if (!messages.length) list.textContent = "لا توجد رسائل بعد.";
        for (const message of messages) {
            const bubble = document.createElement("article");
            const mine = String(message.senderId) === user.id;
            bubble.className = "chat-bubble" + (mine ? " mine" : "");
            const label = document.createElement("small");
            label.textContent = (mine ? "أنتِ" : "الطالبة الأخرى") + " · " + FindMeAPI.formatDate(message.sentAt);
            const text = document.createElement("p");
            text.textContent = message.text;
            bubble.append(label, text);
            list.appendChild(bubble);
        }
        list.scrollTop = list.scrollHeight;
    }

    async function refresh() {
        if (refreshing) return;
        refreshing = true;
        try {
            const data = await FindMeAPI.request(path);
            document.getElementById("itemTitle").textContent = data.title;
            form.hidden = data.status !== "accepted";
            document.getElementById("chatBack").href = data.isFinder
                ? "/pages/review-requests.html?id=" + encodeURIComponent(data.reportId) : "/#requests";
            render(data.messages);
        } catch (error) { FindMeAPI.showError(error); }
        finally { refreshing = false; }
    }

    form.addEventListener("submit", async event => {
        event.preventDefault();
        const text = input.value.trim();
        if (!text) return;
        const button = form.querySelector("button");
        button.disabled = true;
        try {
            const data = await FindMeAPI.request(path, "POST", { text });
            input.value = "";
            render(data.messages);
            document.getElementById("msg").textContent = "";
        } catch (error) { FindMeAPI.showError(error); }
        finally { button.disabled = false; }
    });
    document.getElementById("refreshChat").addEventListener("click", refresh);
    await refresh();
    const interval = setInterval(refresh, 5000);
    window.addEventListener("pagehide", () => clearInterval(interval), { once: true });
}
openChat().catch(error => FindMeAPI.showError(error));
