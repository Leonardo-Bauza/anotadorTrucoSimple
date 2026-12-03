(function () {
  "use strict";

  /* ========================================================================
     1. ESTADO DE LA PARTIDA Y PERSISTENCIA (localStorage)
     ======================================================================== */
  var STATE_KEY = "truco-anotador-v1";
  var CONTACTS_KEY = "truco-contactos-v1";
  var MAX_HISTORY = 80;

  function createFreshState() {
    return {
      n: ["Nosotros", "Ellos"],
      p: [0, 0],
      w: [0, 0],
      t: 30,
      won: -1
    };
  }

  function loadState() {
    try {
      var raw = localStorage.getItem(STATE_KEY);
      if (!raw) return null;
      var parsed = JSON.parse(raw);
      if (
        parsed &&
        Array.isArray(parsed.n) && parsed.n.length === 2 &&
        Array.isArray(parsed.p) && parsed.p.length === 2 &&
        Array.isArray(parsed.w) && parsed.w.length === 2 &&
        (parsed.t === 15 || parsed.t === 30)
      ) {
        var target = parsed.t;
        return {
          n: [String(parsed.n[0] || ""), String(parsed.n[1] || "")],
          p: [
            Math.max(0, Math.min(target, Number(parsed.p[0]) || 0)),
            Math.max(0, Math.min(target, Number(parsed.p[1]) || 0))
          ],
          w: [
            Math.max(0, Number(parsed.w[0]) || 0),
            Math.max(0, Number(parsed.w[1]) || 0)
          ],
          t: target,
          won: parsed.won === 0 || parsed.won === 1 ? parsed.won : -1
        };
      }
    } catch (e) {}
    return null;
  }

  function saveState() {
    try {
      localStorage.setItem(STATE_KEY, JSON.stringify(state));
    } catch (e) {}
  }

  var state = loadState() || createFreshState();
  var history = [];

  function pushHistory() {
    history.push(JSON.stringify(state));
    if (history.length > MAX_HISTORY) {
      history.shift();
    }
  }

  function vibrateFeedback() {
    try {
      if (navigator.vibrate) {
        navigator.vibrate(15);
      }
    } catch (e) {}
  }

  function $(id) {
    return document.getElementById(id);
  }

  /* ========================================================================
     2. CONSTRUCCIÓN DEL TABLERO Y DIBUJO DE FÓSFOROS (SVG)
     ======================================================================== */
  var board = $("board");
  var teamElements = [];

  [0, 1].forEach(function (index) {
    var section = document.createElement("section");
    section.className = "team";
    section.setAttribute("data-index", index);
    section.innerHTML =
      '<div class="name-field">' +
      '  <input class="team-name" maxlength="14" aria-label="Nombre del equipo ' + (index + 1) + '">' +
      '  <svg class="edit-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '    <path d="M12 20h9"/>' +
      '    <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/>' +
      '  </svg>' +
      "</div>" +
      '<div class="team-score"></div>' +
      '<div class="team-tag"></div>' +
      '<div class="tally"></div>' +
      '<button type="button" class="btn-add-one" aria-label="Sumar 1 punto">+1</button>' +
      '<div class="add-row">' +
      '  <button type="button" aria-label="Sumar 2 puntos">+2</button>' +
      '  <button type="button" aria-label="Sumar 3 puntos">+3</button>' +
      '  <button type="button" class="btn-sub-one" aria-label="Restar 1 punto">-1</button>' +
      "</div>";
    board.appendChild(section);

    var buttons = section.querySelectorAll("button");
    buttons[0].onclick = function () { changePoints(index, 1); };
    buttons[1].onclick = function () { changePoints(index, 2); };
    buttons[2].onclick = function () { changePoints(index, 3); };
    buttons[3].onclick = function () { changePoints(index, -1); };

    var nameInput = section.querySelector(".team-name");
    nameInput.oninput = function () {
      state.n[index] = nameInput.value;
      saveState();
    };

    teamElements.push({
      nameInput: nameInput,
      scoreEl: section.querySelector(".team-score"),
      tagEl: section.querySelector(".team-tag"),
      tallyEl: section.querySelector(".tally"),
      subBtn: buttons[3]
    });
  });

  function renderMatchstickGroup(count) {
    var lines = [
      [6, 6, 6, 34],
      [6, 6, 34, 6],
      [34, 6, 34, 34],
      [6, 34, 34, 34],
      [6, 34, 34, 6]
    ];
    var svgLines = "";
    for (var k = 0; k < count; k++) {
      svgLines +=
        '<line x1="' + lines[k][0] +
        '" y1="' + lines[k][1] +
        '" x2="' + lines[k][2] +
        '" y2="' + lines[k][3] + '"/>';
    }
    return (
      '<svg viewBox="0 0 40 40" fill="none" stroke="currentColor" ' +
      'stroke-width="4" stroke-linecap="round" aria-hidden="true">' +
      svgLines +
      "</svg>"
    );
  }

  function render() {
    [0, 1].forEach(function (index) {
      var el = teamElements[index];
      var points = state.p[index];

      if (document.activeElement !== el.nameInput) {
        el.nameInput.value = state.n[index];
      }
      el.scoreEl.textContent = points;
      el.tagEl.textContent = state.t === 30 && points > 0 ? (points <= 15 ? "Malas" : "Buenas") : "";

      var tallyHtml = "";
      var groups = Math.ceil(points / 5);
      for (var g = 0; g < groups; g++) {
        tallyHtml += renderMatchstickGroup(Math.min(5, points - g * 5));
      }
      el.tallyEl.innerHTML = tallyHtml;
      el.tallyEl.setAttribute("aria-label", points + " puntos");
      el.subBtn.disabled = points <= 0 || state.won >= 0;
    });

    [].forEach.call($("targetSeg").children, function (btn) {
      var isActive = Number(btn.getAttribute("data-target")) === state.t;
      btn.className = isActive ? "on" : "";
      btn.setAttribute("aria-pressed", isActive ? "true" : "false");
    });

    $("winsText").textContent = "Partidas ganadas: " + state.w[0] + " a " + state.w[1];

    var canUndo = history.length > 0;
    $("undoBtn").disabled = !canUndo;
    $("victoryUndoBtn").disabled = !canUndo;

    var overlay = $("victoryOverlay");
    if (state.won >= 0) {
      var winnerName = state.n[state.won] || "el equipo";
      $("victoryTitle").textContent = "¡Ganó " + winnerName + "!";
      $("victoryScore").textContent = state.p[0] + " a " + state.p[1] + " en la partida a " + state.t;
      overlay.hidden = false;
    } else {
      overlay.hidden = true;
    }

    saveState();
  }

  /* ========================================================================
     3. ACCIONES DEL JUEGO (+PUNTOS, -1, DESHACER, NUEVA PARTIDA, REINICIAR)
     ======================================================================== */
  function changePoints(teamIndex, delta) {
    if (state.won >= 0) return;
    if (delta < 0 && state.p[teamIndex] <= 0) return;
    pushHistory();
    state.p[teamIndex] = Math.max(0, Math.min(state.t, state.p[teamIndex] + delta));
    if (state.p[teamIndex] >= state.t) {
      state.won = teamIndex;
      state.w[teamIndex]++;
    }
    vibrateFeedback();
    render();
  }

  function undo() {
    var previous = history.pop();
    if (!previous) return;
    state = JSON.parse(previous);
    render();
  }

  function startNewGame() {
    pushHistory();
    state.p = [0, 0];
    state.won = -1;
    render();
  }

  $("undoBtn").onclick = undo;
  $("victoryUndoBtn").onclick = undo;
  $("victoryNewBtn").onclick = startNewGame;

  $("targetSeg").onclick = function (ev) {
    var btn = ev.target.closest("button[data-target]");
    if (!btn) return;
    var nextTarget = Number(btn.getAttribute("data-target"));
    if (!nextTarget || nextTarget === state.t) return;
    pushHistory();
    state.t = nextTarget;
    state.p = [0, 0];
    state.won = -1;
    render();
  };

  var resetTimer = null;
  $("resetBtn").onclick = function () {
    var btn = $("resetBtn");
    if (btn.getAttribute("data-armed")) {
      clearTimeout(resetTimer);
      btn.removeAttribute("data-armed");
      btn.textContent = "Reiniciar";
      pushHistory();
      var names = state.n;
      var target = state.t;
      state = createFreshState();
      state.n = names;
      state.t = target;
      render();
      return;
    }
    btn.setAttribute("data-armed", "1");
    btn.textContent = "¿Seguro?";
    resetTimer = setTimeout(function () {
      btn.removeAttribute("data-armed");
      btn.textContent = "Reiniciar";
    }, 3000);
  };

  /* ========================================================================
     4. ENVÍO DE RESULTADOS POR WHATSAPP Y SELECTOR DE CONTACTOS
     ======================================================================== */
  var contacts = { me: "", op: "", opName: "" };
  try {
    var savedContacts = JSON.parse(localStorage.getItem(CONTACTS_KEY) || "null");
    if (savedContacts && typeof savedContacts === "object") {
      contacts.me = savedContacts.me || "";
      contacts.op = savedContacts.op || "";
      contacts.opName = savedContacts.opName || "";
    }
  } catch (e) {}

  function saveContacts() {
    try {
      localStorage.setItem(CONTACTS_KEY, JSON.stringify(contacts));
    } catch (e) {}
  }

  function normalizePhone(raw) {
    var digits = String(raw || "").replace(/\D/g, "").replace(/^00/, "").replace(/^0/, "");
    if (digits.length >= 8 && digits.length <= 11 && digits.indexOf("54") !== 0) {
      digits = "54" + digits;
    }
    return digits.length >= 10 ? digits : "";
  }

  function buildWhatsAppMessage() {
    var teamA = state.n[0] || "Nosotros";
    var teamB = state.n[1] || "Ellos";
    var statusLine = state.won >= 0
      ? "Ganó " + (state.n[state.won] || "el equipo") + "."
      : "La partida sigue.";

    return [
      "🃏 Truco a " + state.t,
      teamA + " " + state.p[0] + " – " + teamB + " " + state.p[1],
      statusLine,
      "Partidas ganadas: " + state.w[0] + " a " + state.w[1]
    ].join("\n");
  }

  function buildWhatsAppLink(phone) {
    return "https://wa.me/" + phone + "?text=" + encodeURIComponent(buildWhatsAppMessage());
  }

  function setActionLink(anchor, href) {
    if (href) {
      anchor.href = href;
      anchor.classList.remove("off");
      anchor.removeAttribute("aria-disabled");
    } else {
      anchor.removeAttribute("href");
      anchor.classList.add("off");
      anchor.setAttribute("aria-disabled", "true");
    }
  }

  function updateWhatsAppSheet() {
    var opponentPhone = normalizePhone(contacts.op);
    var myPhone = normalizePhone(contacts.me);

    $("waPreview").textContent = buildWhatsAppMessage();
    setActionLink($("sendToOpponentLink"), opponentPhone ? buildWhatsAppLink(opponentPhone) : "");
    setActionLink($("sendToMeLink"), myPhone ? buildWhatsAppLink(myPhone) : "");
    $("sendToAnyLink").href = buildWhatsAppLink("");

    if (!opponentPhone) {
      $("waHint").textContent =
        "Falta el número del contrincante: elegilo de tus contactos, escribilo o usá “Elegir el chat”.";
    } else {
      $("waHint").textContent = contacts.opName ? "Contrincante: " + contacts.opName : "";
    }
  }

  function openWhatsAppSheet() {
    $("myPhoneInput").value = contacts.me;
    $("opponentPhoneInput").value = contacts.op;
    updateWhatsAppSheet();
    $("whatsappSheet").hidden = false;
  }

  function closeWhatsAppSheet() {
    $("whatsappSheet").hidden = true;
  }

  $("whatsappBtn").onclick = openWhatsAppSheet;
  $("victoryWaBtn").onclick = openWhatsAppSheet;
  $("closeSheetBtn").onclick = closeWhatsAppSheet;

  $("whatsappSheet").onclick = function (ev) {
    if (ev.target === $("whatsappSheet")) {
      closeWhatsAppSheet();
    }
  };

  document.addEventListener("keydown", function (ev) {
    if (ev.key === "Escape" && !$("whatsappSheet").hidden) {
      closeWhatsAppSheet();
    }
  });

  $("myPhoneInput").oninput = function () {
    contacts.me = this.value;
    saveContacts();
    updateWhatsAppSheet();
  };

  $("opponentPhoneInput").oninput = function () {
    contacts.op = this.value;
    contacts.opName = "";
    saveContacts();
    updateWhatsAppSheet();
  };

  var pickContactBtn = $("pickContactBtn");
  pickContactBtn.hidden = !(navigator.contacts && navigator.contacts.select);
  pickContactBtn.onclick = function () {
    navigator.contacts.select(["name", "tel"], { multiple: false }).then(function (result) {
      if (result && result[0]) {
        contacts.op = (result[0].tel || [])[0] || "";
        contacts.opName = (result[0].name || [])[0] || "";
        $("opponentPhoneInput").value = contacts.op;
        saveContacts();
        updateWhatsAppSheet();
      }
    }).catch(function () {
      $("waHint").textContent = "No se pudieron abrir tus contactos. Escribí el número a mano.";
    });
  };

  /* ========================================================================
     5. INSTALACIÓN PWA Y DESCARGA DE ARCHIVO EJECUTABLE PORTABLE (.html)
     ======================================================================== */
  var installBtn = $("installBtn");
  var installHint = $("installHint");
  var deferredInstallPrompt = null;
  var isPortableBuild = Boolean(window.__TRUCO_PORTABLE__);
  var isStandalone = (window.matchMedia && window.matchMedia("(display-mode: standalone)").matches) ||
    Boolean(navigator && navigator.standalone);

  if (isPortableBuild || isStandalone) {
    var installBar = $("installBar");
    if (installBar) installBar.hidden = true;
  }

  window.addEventListener("beforeinstallprompt", function (ev) {
    ev.preventDefault();
    deferredInstallPrompt = ev;
    installBtn.textContent = "Instalar app / acceso directo";
    installHint.textContent = "";
  });

  window.addEventListener("appinstalled", function () {
    deferredInstallPrompt = null;
    installBtn.textContent = "App instalada (descargar copia)";
    installHint.textContent = "Acceso directo creado en tu dispositivo.";
  });

  function isAppleMobile() {
    return /iphone|ipad|ipod/i.test(navigator.userAgent || "") ||
      (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  }

  function triggerDownload(filename, htmlContent) {
    var blob = new Blob([htmlContent], { type: "text/html;charset=utf-8" });
    var url = URL.createObjectURL(blob);
    var link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(function () {
      URL.revokeObjectURL(url);
    }, 1000);
  }

  function downloadPortableHtml() {
    if (location.protocol === "file:") {
      installHint.textContent =
        "Estás abriendo los archivos directo desde la carpeta. Subilo a HTTPS o localhost para instalar o descargar la versión portable.";
      return;
    }

    installBtn.disabled = true;
    installHint.textContent = "Preparando archivo portable...";

    Promise.all([
      fetch("style.css").then(function (r) {
        if (!r.ok) throw new Error("css");
        return r.text();
      }),
      fetch("app.js").then(function (r) {
        if (!r.ok) throw new Error("js");
        return r.text();
      })
    ]).then(function (parts) {
      var cssText = parts[0];
      var jsText = parts[1].replace(/<\/script>/gi, "<\\/script>");
      var clone = document.documentElement.cloneNode(true);

      // Limpiar estado dinámico actual del DOM clonado para que arranque limpio al abrirse
      var clonedBoard = clone.querySelector("#board");
      if (clonedBoard) clonedBoard.innerHTML = "";
      var clonedOverlay = clone.querySelector("#victoryOverlay");
      if (clonedOverlay) clonedOverlay.setAttribute("hidden", "");
      var clonedSheet = clone.querySelector("#whatsappSheet");
      if (clonedSheet) clonedSheet.setAttribute("hidden", "");
      var clonedInstallBar = clone.querySelector("#installBar");
      if (clonedInstallBar) clonedInstallBar.remove();

      // Reemplazar referencias externas por estilo y script embebidos
      [].slice.call(clone.querySelectorAll('link[rel="stylesheet"], link[rel="manifest"], link[rel="icon"], link[rel="apple-touch-icon"], script[src]')).forEach(function (node) {
        node.remove();
      });

      var head = clone.querySelector("head");
      var styleEl = document.createElement("style");
      styleEl.textContent = cssText;
      head.appendChild(styleEl);

      var body = clone.querySelector("body");
      var flagScript = document.createElement("script");
      flagScript.textContent = "window.__TRUCO_PORTABLE__=true;";
      body.appendChild(flagScript);

      var scriptEl = document.createElement("script");
      scriptEl.textContent = jsText;
      body.appendChild(scriptEl);

      var fullHtml = "<!DOCTYPE html>\n" + clone.outerHTML;
      triggerDownload("Anotador-de-Truco.html", fullHtml);

      installHint.textContent = isAppleMobile()
        ? "Descargado. En iPhone/iPad también podés usar Compartir → Agregar a pantalla de inicio."
        : "Descargado Anotador-de-Truco.html: abrilo desde tu PC o celular sin internet.";
    }).catch(function () {
      installHint.textContent =
        "No se pudo generar la descarga automática. Verificá abrir la app desde HTTPS o localhost.";
    }).finally(function () {
      installBtn.disabled = false;
    });
  }

  installBtn.onclick = function () {
    if (deferredInstallPrompt) {
      deferredInstallPrompt.prompt();
      deferredInstallPrompt.userChoice.then(function (choice) {
        if (choice && choice.outcome === "accepted") {
          installHint.textContent = "Instalando acceso directo...";
        } else {
          installBtn.textContent = "Descargar copia portable";
          installHint.textContent = "Instalación cancelada. Si preferís, podés descargar la copia portable.";
        }
        deferredInstallPrompt = null;
      });
      return;
    }
    downloadPortableHtml();
  };

  /* ========================================================================
     6. REGISTRO DEL SERVICE WORKER (MODO OFFLINE E INSTALACIÓN PWA)
     ======================================================================== */
  if (!isPortableBuild && "serviceWorker" in navigator && window.isSecureContext && location.protocol !== "file:") {
    window.addEventListener("load", function () {
      navigator.serviceWorker.register("./sw.js").catch(function () {});
    });
  }

  render();
})();
