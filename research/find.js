// Enhance the existing list. No query leaves the browser.
const search = document.querySelector("search");
const field = search.querySelector("input");
const statusLine = search.querySelector('[role="status"]');
const empty = document.querySelector(".empty");
const menu = document.querySelector(".subjects");

function normalize(text) {
  return text.normalize("NFKD").replace(/\p{M}/gu, "").toLowerCase()
    .replace(/(\d),(?=\d{3}\b)/g, "$1").replace(/(\d)\s*[×x]\s*(?=\d)/g, "$1x")
    .replace(/[^\p{L}\p{N}]+/gu, " ").trim();
}

const sections = Array.from(document.querySelectorAll(".topic"), section => {
  const subject = section.querySelector("h2").textContent;
  const papers = Array.from(section.querySelectorAll(".paper"), item => ({
    item,
    text: normalize(subject + " " + item.textContent)
  }));
  return {section, papers};
});
const total = sections.reduce((n, group) => n + group.papers.length, 0);

function update() {
  const terms = normalize(field.value).split(" ");
  let count = 0;
  for (const {section, papers} of sections) {
    const start = count;
    for (const {item, text} of papers) {
      item.hidden = !terms.every(term => text.includes(term));
      if (!item.hidden) count++;
    }
    section.hidden = count === start;
  }
  empty.hidden = count !== 0;
  statusLine.textContent = count === total ? total + " entries"
    : count === 0 ? "No results" : count + " of " + total + " entries";
}

function clearSearch() {
  field.value = "";
  update();
  field.focus();
}

// Hash changes are delivered asynchronously. If typing resumed at the new
// URL, its pending navigation must not clear the reader's newer query.
let typedAt;
field.addEventListener("input", () => {
  typedAt = location.hash;
  update();
});
field.addEventListener("keydown", event => {
  if (event.key === "Escape") {
    event.preventDefault();
    clearSearch();
  }
});
search.querySelector("button").addEventListener("click", clearSearch);

// All subjects are always available, even when a search has hidden their entries.
menu.addEventListener("click", event => {
  if (!event.target.closest("a")) return;
  field.value = "";
  update();
  menu.open = false;
});

function revealTarget() {
  const target = document.getElementById(location.hash.slice(1));
  if (target?.closest("[hidden]")) {
    field.value = "";
    update();
    target.scrollIntoView();
  }
}
window.addEventListener("hashchange", () => {
  if (typedAt === location.hash) return;
  typedAt = undefined;
  revealTarget();
});
// When Back rebuilds the list from scratch, restore the query that led to
// this article. A new visit to the same subject link must still show it.
document.addEventListener("click", event => {
  const link = event.target.closest("a[href]");
  if (!link || link.origin !== location.origin || link.pathname === location.pathname) return;
  const h = window.history;
  h.replaceState({ ...h.state, paperSearch: field.value }, "");
});
window.addEventListener("pageshow", event => {
  const saved = window.history.state?.paperSearch;
  const back = window.performance.getEntriesByType("navigation")[0]?.type === "back_forward";
  if (!event.persisted && back && typeof saved === "string") field.value = saved;
  update();
  if (event.persisted || (back && typeof saved === "string")) {
    typedAt = location.hash;
  } else {
    typedAt = undefined;
    revealTarget();
  }
});
update();
search.hidden = false;
