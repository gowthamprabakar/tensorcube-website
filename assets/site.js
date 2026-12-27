// Everything here is a comfort: without it the menu still opens by click or key, and every answer is open.
document.addEventListener("DOMContentLoaded", function () {
  // The visitor counter comes last: a slow Cloudflare must hold up nothing of ours.
  // Without spa: false it follows every step inside a page, the waiting-list mail too.
  var ours = document.querySelector("script[data-counter]");
  if (ours) addEventListener("load", function () {
    var script = document.createElement("script");
    script.type = "module";
    script.src = "https://static.cloudflareinsights.com/beacon.min.js";
    script.dataset.cfBeacon = JSON.stringify({ token: ours.dataset.counter, spa: false });
    document.body.append(script);
  });

  // FAQ fold: every answer is open in the HTML; after load only the first of each list stays open.
  document.querySelectorAll(".faq-list").forEach(function (list) {
    list.querySelectorAll("details.faq").forEach(function (item, i) {
      if (i > 0) item.removeAttribute("open");
    });
  });

  // Menu: a mouse opens it by pointing. Touch and keys use the click that <details> already has.
  var wide = matchMedia("(min-width: 1024px)");
  var menus = document.querySelectorAll("details.menu");
  function close() {
    document.querySelectorAll("details.menu[open]").forEach(function (menu) { menu.open = false; });
  }
  menus.forEach(function (menu) {
    var pointed = 0;
    menu.addEventListener("pointerenter", function (e) {
      if (e.pointerType !== "mouse" || !wide.matches || menu.open) return;
      close();
      menu.open = true;
      pointed = Date.now();
    });
    menu.addEventListener("pointerleave", function (e) {
      if (e.pointerType === "mouse" && wide.matches) menu.open = false;
    });
    menu.addEventListener("focusout", function (e) {
      if (wide.matches && e.relatedTarget && !menu.contains(e.relatedTarget)) menu.open = false;
    });
    // the click that follows the pointing must not shut what the pointing has just opened
    menu.querySelector("summary").addEventListener("click", function (e) {
      if (Date.now() - pointed < 500) e.preventDefault();
    });
  });
  document.addEventListener("click", function (e) {
    if (wide.matches && !e.target.closest("details.menu")) close();
    var burger = document.querySelector("details.burger[open]");
    if (burger && (!e.target.closest(".topbar") || e.target.closest("a"))) burger.open = false;
  });
  document.addEventListener("keydown", function (e) {
    if (e.key !== "Escape") return;
    var open = document.querySelector("details.menu[open], details.burger[open]");
    if (!open) return;
    open.open = false;
    open.querySelector("summary").focus();
  });

  // The sentence of a prompt box goes to the waiting-list form by way of this browser's own store, never in the address.
  var prompt = document.querySelector(".prompt"), field = document.querySelector(".form #process");
  if (prompt) prompt.addEventListener("submit", function () {
    try { sessionStorage.setItem("process", prompt.querySelector("textarea").value.trim()); } catch (e) { /* no store: the form opens empty */ }
  });
  if (field) try {
    if (!field.value) field.value = sessionStorage.getItem("process") || "";
    sessionStorage.removeItem("process");
  } catch (e) { /* no store */ }

  // Until there is a list, the visitor's own mail program brings us the details.
  var letter = document.querySelector(".form[data-mail]");
  if (letter) letter.addEventListener("submit", function (e) {
    e.preventDefault();
    var lines = Array.from(letter.querySelectorAll(".field"), function (field) {
      var said = field.querySelector("input, textarea").value.replace(/\s+/g, " ").trim();
      return said && field.querySelector("label").textContent.replace(" (optional)", "") + ": " + said;
    }).filter(Boolean);
    var start = "mailto:" + letter.dataset.mail + "?subject=" + encodeURIComponent(letter.querySelector("button").textContent.trim()) + "&body=";
    var said = Array.from(lines.join("\r\n"));   // whole characters, so that the cut never goes through one
    while (start.length + encodeURIComponent(said.join("")).length > 2000) said.pop();   // Windows drops a longer address without a word
    location.href = start + encodeURIComponent(said.join(""));
  });

  // On a host without PHP the list is kept elsewhere: the form is sent from here, and our own pages say how it went.
  var form = document.querySelector(".form[data-away]");
  if (form) form.addEventListener("submit", function (e) {
    e.preventDefault();
    var button = form.querySelector("button");
    button.disabled = true;
    fetch(form.action, { method: "POST", body: new URLSearchParams(new FormData(form)), signal: AbortSignal.timeout(20000) })
      .then(function (reply) { return reply.json(); })
      .then(function (said) { return said.ok === true; })
      .catch(function () { return false; })
      .then(function (ok) {
        button.disabled = false;
        location.assign(ok ? "/waiting-list/joined/" : "/waiting-list/not-sent/");
      });
  });
});
