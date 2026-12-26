const trackingForm = document.querySelector("#tracking-form");
const trackingInput = document.querySelector("#tracking-number");
const trackingDisplay = document.querySelector("#tracking-display");
const contactModal = document.querySelector("#contact-modal");
const toast = document.querySelector("#toast");
let toastTimeout;

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("visible");
  window.clearTimeout(toastTimeout);
  toastTimeout = window.setTimeout(() => toast.classList.remove("visible"), 2800);
}

function setView(name) {
  const receiptIsActive = name === "receipt";
  document.querySelector("#track-view").classList.toggle("hidden", receiptIsActive);
  document.querySelector("#receipt-view").classList.toggle("hidden", !receiptIsActive);
  document.querySelector("#breadcrumb-label").textContent = receiptIsActive ? "Receipt studio" : "Track shipment";
  document.querySelectorAll("[data-view-link]").forEach((link) => {
    const active = link.dataset.viewLink === (receiptIsActive ? "receipt" : "track");
    link.classList.toggle("active", active);
    if (active) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  });
}

function normalizedTrackingNumber(value) {
  return value.trim().toUpperCase().replace(/\s+/g, "");
}

function trackPackage(value, updateUrl = true) {
  const trackingNumber = normalizedTrackingNumber(value);
  if (!trackingNumber) {
    showToast("Enter a tracking number to continue.");
    trackingInput.focus();
    return;
  }

  trackingInput.value = trackingNumber;
  trackingDisplay.textContent = trackingNumber;
  document.querySelector('[name="receiptTracking"]').value = trackingNumber;
  document.querySelector('[data-receipt="tracking"]').textContent = trackingNumber;
  const isDemoShipment = trackingNumber === "TW-2048-7193";
  document.querySelector("#status-value").textContent = isDemoShipment ? "On the way" : "Tracking requested";
  document.querySelector(".stat-card:first-child .stat-foot").innerHTML = isDemoShipment
    ? '<span class="mini-dot orange-dot"></span> Moving through the network'
    : "We’ll show updates when available";

  if (updateUrl) {
    const url = new URL(window.location.href);
    url.searchParams.set("tracking", trackingNumber);
    url.hash = "track";
    window.history.replaceState({}, "", url);
  }

  showToast(isDemoShipment ? "Latest shipment details are shown." : "Tracking number saved. Live carrier updates need to be connected.");
}

trackingForm.addEventListener("submit", (event) => {
  event.preventDefault();
  trackPackage(trackingInput.value);
});

document.querySelectorAll("[data-view-link]").forEach((link) => {
  link.addEventListener("click", () => setView(link.dataset.viewLink));
});

document.querySelectorAll("[data-contact-link]").forEach((link) => {
  link.addEventListener("click", (event) => {
    event.preventDefault();
    contactModal.classList.remove("hidden");
    document.querySelector("#chat-input").focus();
    const url = new URL(window.location.href);
    url.searchParams.set("tracking", normalizedTrackingNumber(trackingInput.value || "TW-2048-7193"));
    url.hash = "contact";
    window.history.replaceState({}, "", url);
  });
});

function closeChat() {
  contactModal.classList.add("hidden");
  if (window.location.hash === "#contact") {
    const url = new URL(window.location.href);
    url.hash = "track";
    window.history.replaceState({}, "", url);
  }
}

document.querySelector(".close-chat").addEventListener("click", closeChat);
contactModal.addEventListener("click", (event) => {
  if (event.target === contactModal) closeChat();
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && !contactModal.classList.contains("hidden")) closeChat();
});

document.querySelector("#chat-form").addEventListener("submit", (event) => {
  event.preventDefault();
  const input = document.querySelector("#chat-input");
  const text = input.value.trim();
  if (!text) return;

  const message = document.createElement("div");
  message.className = "message client-message-bubble";
  const content = document.createElement("span");
  content.textContent = text;
  const time = document.createElement("small");
  time.textContent = new Intl.DateTimeFormat(undefined, { hour: "numeric", minute: "2-digit" }).format(new Date());
  message.append(content, time);
  const messages = document.querySelector("#chat-messages");
  messages.append(message);
  messages.scrollTop = messages.scrollHeight;
  input.value = "";
  showToast("Message added to this demo conversation.");
});

document.querySelector("#copy-contact-link").addEventListener("click", async () => {
  const url = new URL(window.location.href);
  url.searchParams.set("tracking", normalizedTrackingNumber(trackingInput.value || "TW-2048-7193"));
  url.hash = "contact";
  try {
    await navigator.clipboard.writeText(url.toString());
    showToast("Courier contact link copied.");
  } catch {
    showToast(url.toString());
  }
});

document.querySelector("#copy-tracking").addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(trackingDisplay.textContent);
    showToast("Tracking number copied.");
  } catch {
    showToast(`Tracking number: ${trackingDisplay.textContent}`);
  }
});

document.querySelector("#call-courier").addEventListener("click", () => {
  showToast("Call requests are a demo. Connect a courier service to send this request.");
});

const receiptForm = document.querySelector("#receipt-form");
const deliveryDateInput = receiptForm.elements.deliveryDate;
const today = new Date();
deliveryDateInput.value = [
  today.getFullYear(),
  String(today.getMonth() + 1).padStart(2, "0"),
  String(today.getDate()).padStart(2, "0"),
].join("-");
deliveryDateInput.defaultValue = deliveryDateInput.value;
const receiptFields = {
  sender: "sender",
  tracking: "receiptTracking",
  recipient: "recipient",
  address: "address",
  package: "package",
  notes: "notes",
};

function formatReceiptDate(value) {
  if (!value) return "Not specified";
  const date = new Date(`${value}T12:00:00`);
  return new Intl.DateTimeFormat(undefined, { year: "numeric", month: "long", day: "numeric" }).format(date);
}

function updateReceiptPreview() {
  const formData = new FormData(receiptForm);
  Object.entries(receiptFields).forEach(([previewName, inputName]) => {
    const preview = document.querySelector(`[data-receipt="${previewName}"]`);
    preview.textContent = String(formData.get(inputName) || "").trim() || "—";
  });
  document.querySelector('[data-receipt="date"]').textContent = formatReceiptDate(formData.get("deliveryDate"));
  document.querySelector("#signature-area").classList.toggle("hidden", !formData.has("signature"));
}

receiptForm.addEventListener("input", updateReceiptPreview);
receiptForm.addEventListener("change", updateReceiptPreview);
receiptForm.addEventListener("reset", () => window.setTimeout(updateReceiptPreview, 0));
updateReceiptPreview();
document.querySelector("#print-receipt").addEventListener("click", () => {
  if (!receiptForm.reportValidity()) return;
  updateReceiptPreview();
  window.print();
});

const params = new URLSearchParams(window.location.search);
const initialTracking = params.get("tracking");
if (initialTracking) trackPackage(initialTracking, false);
if (window.location.hash === "#receipt") setView("receipt");
if (window.location.hash === "#contact") {
  contactModal.classList.remove("hidden");
}
