const menuToggle = document.getElementById("menuToggle");
const navLinks = document.getElementById("navLinks");
menuToggle?.addEventListener("click", () => {
  const opened = navLinks.classList.toggle("open");
  menuToggle.setAttribute("aria-expanded", String(opened));
});
navLinks?.querySelectorAll("a").forEach((link) => link.addEventListener("click", () => {
  navLinks.classList.remove("open");
  menuToggle?.setAttribute("aria-expanded", "false");
}));

const form = document.getElementById("leadForm");
const statusBox = document.getElementById("formStatus");
const submitButton = form?.querySelector('button[type="submit"]');

form?.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!form.reportValidity()) return;

  const data = Object.fromEntries(new FormData(form).entries());
  const consent = form.querySelector('input[type="checkbox"]');
  if (!consent.checked) {
    statusBox.textContent = "Подтвердите согласие на обработку данных.";
    statusBox.className = "form-status error";
    return;
  }

  submitButton.disabled = true;
  submitButton.querySelector("span").textContent = "Отправляем...";
  statusBox.textContent = "";
  statusBox.className = "form-status";

  try {
    const response = await fetch("/api/lead", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data)
    });
    const result = await response.json();
    if (!response.ok || !result.ok) throw new Error(result.message || "Не удалось отправить заявку.");
    statusBox.textContent = "Заявка отправлена! Мы свяжемся с вами.";
    statusBox.className = "form-status success";
    form.reset();
  } catch (error) {
    statusBox.textContent = error.message || "Ошибка отправки. Попробуйте ещё раз.";
    statusBox.className = "form-status error";
  } finally {
    submitButton.disabled = false;
    submitButton.querySelector("span").textContent = "Отправить заявку";
  }
});
