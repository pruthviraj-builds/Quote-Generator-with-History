// Calls your Flask API and returns { ok, status, data }. It never throws, so one place handles every error.
async function api(method, url, body) {
  const options = { method, headers: {} };
  if (body !== undefined) {
    options.headers["Content-Type"] = "application/json";
    options.body = JSON.stringify(body);
  }
  try {
    const res = await fetch(url, options);
    const data = await res.json().catch(() => null);
    return { ok: res.ok, status: res.status, data };
  } catch (err) {
    return { ok: false, status: 0, data: { error: "Cannot reach the server. Is it running?" } };
  }
}

// Picks a readable message from an error reply such as {"error": "..."} or {"errors": {"name": "..."}}.
function errorText(data) {
  if (data && typeof data.error === "string") return data.error;
  if (data && data.errors && typeof data.errors === "object") return Object.values(data.errors).join(" ");
  return "Something went wrong. Please try again.";
}

const quoteCard = document.getElementById("quote");
const quoteText = document.getElementById("quote-text");
const quoteAuthor = document.getElementById("quote-author");
const nextButton = document.getElementById("next");
const message = document.getElementById("message");
const historyList = document.getElementById("history");

function setMessage(text, isError = false) {
  message.textContent = text;
  message.classList.toggle("error", isError && Boolean(text));
}

function showQuote(quote) {
  quoteText.textContent = quote.text;
  quoteAuthor.textContent = quote.author;
  quoteCard.hidden = false;
}

function showHistory(quotes) {
  historyList.replaceChildren();
  if (!Array.isArray(quotes)) {
    return;
  }
  for (const quote of quotes) {
    const item = document.createElement("li");
    const textNode = document.createTextNode(quote.text);
    const meta = document.createElement("small");
    const fetchedAt = quote.fetched_at ? ` · ${quote.fetched_at} UTC` : "";
    meta.textContent = `${quote.author}${fetchedAt}`;
    item.append(textNode, meta);
    historyList.appendChild(item);
  }
}

async function getQuote() {
  nextButton.disabled = true;
  setMessage("Fetching quote...");
  try {
    const result = await api("GET", "/api/quote");
    if (result.ok && result.data && result.data.quote) {
      setMessage("");
      showQuote(result.data.quote);
      if (Array.isArray(result.data.history)) {
        showHistory(result.data.history);
      }
    } else {
      setMessage(errorText(result.data), true);
      if (result.data && Array.isArray(result.data.history)) {
        showHistory(result.data.history);
      }
    }
  } finally {
    nextButton.disabled = false;
  }
}

async function loadHistory() {
  const result = await api("GET", "/api/history");
  if (result.ok && Array.isArray(result.data)) {
    showHistory(result.data);
  } else {
    setMessage(errorText(result.data), true);
  }
}

nextButton.addEventListener("click", getQuote);
loadHistory();
