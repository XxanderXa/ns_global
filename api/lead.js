const ALLOWED_ORIGIN = process.env.ALLOWED_ORIGIN || "";

function clean(value, max = 500) {
  return String(value ?? "").replace(/[\u0000-\u001f\u007f]/g, " ").trim().slice(0, max);
}

function escapeHtml(value) {
  return clean(value).replace(/[&<>"']/g, (c) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[c]));
}

module.exports = async (req, res) => {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ ok: false, message: "Метод не поддерживается" });
  }

  if (ALLOWED_ORIGIN) {
    const origin = req.headers.origin || "";
    if (origin && origin !== ALLOWED_ORIGIN) {
      return res.status(403).json({ ok: false, message: "Запрос отклонён" });
    }
  }

  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;
  if (!token || !chatId) {
    return res.status(500).json({
      ok: false,
      message: "Приём заявок пока не настроен. Попробуйте связаться с нами по телефону."
    });
  }

  let body = req.body;
  if (typeof body === "string") {
    try { body = JSON.parse(body); } catch { body = {}; }
  }
  body = body && typeof body === "object" ? body : {};

  // Honeypot field: silently accept bots without forwarding their messages.
  if (clean(body.website, 200)) return res.status(200).json({ ok: true });

  const name = clean(body.name, 100);
  const phone = clean(body.phone, 50);
  const brand = clean(body.brand, 100);
  const model = clean(body.model, 100);
  const budget = clean(body.budget, 100);
  const year = clean(body.year, 30);
  const comment = clean(body.comment, 1200);

  if (name.length < 2 || phone.length < 5) {
    return res.status(400).json({ ok: false, message: "Укажите имя и корректный номер телефона." });
  }

  const lines = [
    "🚘 <b>НОВАЯ ЗАЯВКА — NS GLOBAL</b>",
    "",
    `👤 <b>Имя:</b> ${escapeHtml(name)}`,
    `📞 <b>Телефон:</b> ${escapeHtml(phone)}`,
    `🚗 <b>Марка:</b> ${escapeHtml(brand || "Не указана")}`,
    `🔎 <b>Модель:</b> ${escapeHtml(model || "Не указана")}`,
    `📅 <b>Год:</b> ${escapeHtml(year || "Не указан")}`,
    `💶 <b>Бюджет:</b> ${escapeHtml(budget || "Не указан")}`,
    `💬 <b>Комментарий:</b> ${escapeHtml(comment || "Нет")}`,
    "",
    `🕒 <b>Время:</b> ${new Date().toLocaleString("ru-RU", { timeZone: "Europe/Minsk" })}`
  ];

  try {
    const response = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chat_id: chatId,
        text: lines.join("\n"),
        parse_mode: "HTML",
        disable_web_page_preview: true
      })
    });

    const result = await response.json();
    if (!response.ok || !result.ok) {
      console.error("Telegram delivery failed:", result);
      return res.status(502).json({
        ok: false,
        message: "Не удалось отправить заявку. Позвоните нам или попробуйте позже."
      });
    }

    return res.status(200).json({ ok: true, message: "Заявка отправлена!" });
  } catch (error) {
    console.error("Lead endpoint error:", error);
    return res.status(502).json({ ok: false, message: "Ошибка отправки. Попробуйте позже." });
  }
};
