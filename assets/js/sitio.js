/* Lalo Associació · comportamiento del sitio.
   Sin cookies, sin analítica y sin peticiones a terceros. */
(function () {
  "use strict";

  /* ---- Menú en pantallas pequeñas ---- */
  var botonMenu = document.querySelector(".menu-boton");
  var nav = document.getElementById("menu");
  if (botonMenu && nav) {
    botonMenu.addEventListener("click", function () {
      var abierta = nav.classList.toggle("abierta");
      botonMenu.setAttribute("aria-expanded", abierta ? "true" : "false");
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && nav.classList.contains("abierta")) {
        nav.classList.remove("abierta");
        botonMenu.setAttribute("aria-expanded", "false");
        botonMenu.focus();
      }
    });
  }

  /* ---- Salida rápida: sustituye la página para que «atrás» no vuelva aquí ---- */
  document.querySelectorAll("[data-salir]").forEach(function (el) {
    el.addEventListener("click", function (e) {
      e.preventDefault();
      window.location.replace(el.getAttribute("href"));
    });
  });

  /* ---- Copiar al portapapeles (IBAN, texto de un formulario) ---- */
  function copiar(texto, avisoEl, mensaje) {
    function hecho() {
      if (avisoEl) { avisoEl.textContent = mensaje || "Copiado."; }
    }
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(texto).then(hecho, function () { copiaAntigua(texto); hecho(); });
    } else {
      copiaAntigua(texto); hecho();
    }
  }
  function copiaAntigua(texto) {
    var t = document.createElement("textarea");
    t.value = texto; t.setAttribute("readonly", "");
    t.style.position = "fixed"; t.style.opacity = "0";
    document.body.appendChild(t); t.select();
    try { document.execCommand("copy"); } catch (err) { /* sin portapapeles */ }
    document.body.removeChild(t);
  }
  document.querySelectorAll("[data-copiar]").forEach(function (boton) {
    boton.addEventListener("click", function () {
      var origen = document.querySelector(boton.getAttribute("data-copiar"));
      var aviso = document.querySelector(boton.getAttribute("data-aviso"));
      if (!origen) { return; }
      var texto = ("value" in origen ? origen.value : origen.textContent).trim();
      copiar(texto, aviso, boton.getAttribute("data-mensaje"));
    });
  });

  /* ---- Imprimir ---- */
  document.querySelectorAll("[data-imprimir]").forEach(function (boton) {
    boton.addEventListener("click", function () { window.print(); });
  });

  /* ---- Formularios que se envían desde el correo de la persona ----
     No hay servidor: el formulario redacta el mensaje y abre la aplicación
     de correo. Nada sale del dispositivo hasta que la persona pulsa «enviar»
     en su propio correo. */
  function redactar(form) {
    var lineas = [];
    var grupoAnterior = null;
    Array.prototype.forEach.call(form.elements, function (el) {
      var etiqueta = el.getAttribute && el.getAttribute("data-etiqueta");
      if (!etiqueta) { return; }
      var valor = "";
      if (el.type === "checkbox") { valor = el.checked ? "Sí" : ""; }
      else if (el.type === "radio") { valor = el.checked ? el.value : ""; }
      else { valor = (el.value || "").trim(); }
      if (!valor) { return; }
      var grupo = el.closest("fieldset");
      var leyenda = grupo ? grupo.querySelector("legend") : null;
      if (leyenda && grupo !== grupoAnterior) {
        lineas.push("", "— " + leyenda.textContent.trim() + " —");
        grupoAnterior = grupo;
      }
      lineas.push(etiqueta + ": " + valor);
    });
    return lineas.join("\n").trim();
  }

  document.querySelectorAll("form[data-correo]").forEach(function (form) {
    var panel = document.querySelector(form.getAttribute("data-panel"));
    var error = form.querySelector(".error-form");

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (error) { error.textContent = ""; }

      /* El consentimiento de salud solo es necesario si se ha escrito algún dato de salud. */
      var salud = form.querySelectorAll("[data-salud]");
      var consentimiento = form.querySelector("[data-consentimiento-salud]");
      if (salud.length && consentimiento) {
        var hayDatos = Array.prototype.some.call(salud, function (c) { return c.value.trim() !== ""; });
        if (hayDatos && !consentimiento.checked) {
          if (error) {
            error.textContent = "Has escrito datos de salud: marca la casilla de consentimiento o deja esos campos en blanco.";
          }
          consentimiento.focus();
          return;
        }
      }

      var cuerpo = redactar(form);
      var cierre = form.getAttribute("data-cierre");
      if (cierre) { cuerpo += "\n\n" + cierre; }
      var destino = form.getAttribute("data-correo");
      var asunto = form.getAttribute("data-asunto") || "Mensaje desde la web";
      var enlace = "mailto:" + destino + "?subject=" + encodeURIComponent(asunto) + "&body=" + encodeURIComponent(cuerpo);

      if (panel) {
        var area = panel.querySelector("textarea");
        var reabrir = panel.querySelector("[data-reabrir]");
        if (area) { area.value = cuerpo; }
        if (reabrir) { reabrir.setAttribute("href", enlace); }
        panel.hidden = false;
        panel.scrollIntoView({ behavior: "smooth", block: "start" });
      }
      window.location.href = enlace;
    });
  });
})();
