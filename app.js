const estado = {
  datos: null,
  canal: "ambos",
  totalVisible: 0,
  animacionTotal: 0,
  lightboxFotos: [],
  lightboxIndice: 0,
};

const formato = new Intl.NumberFormat("es-MX", {
  style: "currency",
  currency: "MXN",
  maximumFractionDigits: 0,
});

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];
const movimientoReducido = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function dinero(valor) {
  return formato.format(valor || 0);
}

function telefonoWhatsApp(datos) {
  return `https://wa.me/${datos.negocio.whatsapp}`;
}

async function cargarDatos() {
  const respuesta = await fetch("data/precios.json?v=20261227f");
  if (!respuesta.ok) {
    throw new Error("No se pudo cargar la lista de precios.");
  }
  estado.datos = await respuesta.json();
}

function pintarContacto() {
  const { negocio } = estado.datos;
  const enlace = telefonoWhatsApp(estado.datos);
  ["header-whatsapp", "aside-whatsapp", "float-whatsapp", "footer-whatsapp"].forEach((id) => {
    const nodo = document.getElementById(id);
    if (nodo) nodo.href = enlace;
  });
  $$("[data-email]").forEach((nodo) => {
    nodo.href = `mailto:${negocio.correo}`;
    nodo.textContent = negocio.correo;
  });
  document.title = `Cotizaciones | ${negocio.nombre}`;
  const anio = $("#anio");
  if (anio) anio.textContent = String(new Date().getFullYear());
}

function fotosDe(servicio) {
  return servicio.galeria?.length ? servicio.galeria : [servicio.imagen];
}

function fotoCompleta(ruta) {
  if (!ruta || ruta.endsWith(".svg")) return ruta;
  const nombre = ruta.split("/").pop();
  return `assets/servicios/full/${nombre}`;
}

function tarjetaHtml(servicio, indice) {
  const fotos = fotosDe(servicio);
  const destino = servicio.cotizar || servicio.id;
  return `
        <article class="card reveal" style="transition-delay: ${indice * 60}ms">
          <div class="card-media">
            <img class="photo-slot" src="${fotos[0]}" alt="Foto de ${servicio.nombre}" data-full="${fotoCompleta(fotos[0])}" role="button" tabindex="0" />
            ${
              fotos.length > 1
                ? `<div class="card-thumbs">${fotos
                    .map(
                      (foto, fotoIndice) => `
                        <button type="button" class="thumb${fotoIndice === 0 ? " is-active" : ""}" data-foto="${foto}" data-full="${fotoCompleta(foto)}" aria-label="Ver foto ${fotoIndice + 1} de ${servicio.nombre}">
                          <img src="${foto}" alt="" />
                        </button>
                      `
                    )
                    .join("")}</div>`
                : ""
            }
          </div>
          <div class="card-body">
            <h3>${servicio.nombre}</h3>
            <p>${servicio.resumen}</p>
            <a href="#cotizar" data-servicio="${destino}" data-transporte="${servicio.id === "transporte" ? "1" : ""}">Cotizar este servicio</a>
          </div>
        </article>
      `;
}

function pintarCatalogo() {
  const catalogo = $("#catalogo");
  const tarjetas = [...estado.datos.categorias, ...(estado.datos.vitrina || [])];
  catalogo.innerHTML = tarjetas.map((servicio, indice) => tarjetaHtml(servicio, indice)).join("");

  catalogo.querySelectorAll("[data-servicio]").forEach((enlace) => {
    enlace.addEventListener("click", () => {
      const check = document.querySelector(`input[name="servicio"][value="${enlace.dataset.servicio}"]`);
      if (check) {
        check.checked = true;
        actualizarDetalles();
        if (enlace.dataset.transporte === "1") {
          const transporte = document.querySelector('[name="poda-arbol.transporte"]');
          if (transporte) transporte.checked = true;
        }
        calcular();
      }
    });
  });

  catalogo.querySelectorAll(".thumb").forEach((boton) => {
    boton.addEventListener("click", () => {
      const media = boton.closest(".card-media");
      const principal = media.querySelector(".photo-slot");
      principal.src = boton.dataset.foto;
      principal.dataset.full = boton.dataset.full;
      media.querySelectorAll(".thumb").forEach((item) => item.classList.toggle("is-active", item === boton));
    });
  });

  catalogo.querySelectorAll(".photo-slot").forEach((foto) => {
    foto.addEventListener("click", () => abrirLightbox(foto.closest(".card")));
    foto.addEventListener("keydown", (evento) => {
      if (evento.key === "Enter" || evento.key === " ") {
        evento.preventDefault();
        abrirLightbox(foto.closest(".card"));
      }
    });
  });
}

function fotosCompletasDeTarjeta(tarjeta) {
  const thumbs = [...tarjeta.querySelectorAll(".thumb")];
  if (thumbs.length) return thumbs.map((thumb) => thumb.dataset.full);
  return [tarjeta.querySelector(".photo-slot").dataset.full];
}

function abrirLightbox(tarjeta) {
  const fotos = fotosCompletasDeTarjeta(tarjeta);
  const actual = tarjeta.querySelector(".photo-slot").dataset.full;
  abrirLightboxFotos(fotos, Math.max(0, fotos.indexOf(actual)));
}

function abrirLightboxFotos(fotos, indice) {
  estado.lightboxFotos = fotos;
  estado.lightboxIndice = indice;
  mostrarFotoLightbox();
  $("#lightbox").hidden = false;
  document.body.classList.add("lightbox-open");
}

function mostrarFotoLightbox() {
  const img = $("#lightbox-img");
  img.src = estado.lightboxFotos[estado.lightboxIndice];
  const varias = estado.lightboxFotos.length > 1;
  $("#lightbox-prev").hidden = !varias;
  $("#lightbox-next").hidden = !varias;
}

function cerrarLightbox() {
  $("#lightbox").hidden = true;
  document.body.classList.remove("lightbox-open");
}

function moverLightbox(paso) {
  const total = estado.lightboxFotos.length;
  estado.lightboxIndice = (estado.lightboxIndice + paso + total) % total;
  mostrarFotoLightbox();
}

function activarLightbox() {
  $("#lightbox-close").addEventListener("click", cerrarLightbox);
  $("#lightbox-prev").addEventListener("click", () => moverLightbox(-1));
  $("#lightbox-next").addEventListener("click", () => moverLightbox(1));
  $("#lightbox").addEventListener("click", (evento) => {
    if (evento.target.id === "lightbox") cerrarLightbox();
  });
  document.addEventListener("keydown", (evento) => {
    if ($("#lightbox").hidden) return;
    if (evento.key === "Escape") cerrarLightbox();
    if (evento.key === "ArrowLeft") moverLightbox(-1);
    if (evento.key === "ArrowRight") moverLightbox(1);
  });
}

function pintarPrecios() {
  $("#aviso-precios").textContent = estado.datos.avisoGeneral;
  $("#tabla-precios").innerHTML = estado.datos.categorias
    .map(
      (servicio, indice) => `
        <article class="price-card reveal" style="transition-delay: ${indice * 50}ms">
          <h3>${servicio.nombre}</h3>
          <table>
            ${servicio.preciosLista
              .map((fila) => `<tr><td>${fila.concepto}</td><td>${fila.precio}</td></tr>`)
              .join("")}
          </table>
        </article>
      `
    )
    .join("");
}

function pintarSelector() {
  $("#selector-servicios").innerHTML = estado.datos.categorias
    .map(
      (servicio) => `
        <label class="pick">
          <input type="checkbox" name="servicio" value="${servicio.id}" />
          <span>${servicio.nombre}</span>
        </label>
      `
    )
    .join("");

  $("#selector-servicios").addEventListener("change", () => {
    actualizarDetalles();
    calcular();
  });
}

function campoHtml(servicio, campo) {
  const nombre = `${servicio.id}.${campo.id}`;
  if (campo.tipo === "info") {
    return `<p>${campo.etiqueta}</p>`;
  }
  if (campo.tipo === "select") {
    return `
      <label>
        ${campo.etiqueta}
        <select name="${nombre}">
          ${campo.opciones
            .map((opcion) => `<option value="${opcion.id}">${opcion.etiqueta} · ${dinero(opcion.precio)}</option>`)
            .join("")}
        </select>
      </label>
    `;
  }
  if (campo.tipo === "checkbox") {
    return `
      <label class="pick">
        <input type="checkbox" name="${nombre}" />
        <span>${campo.etiqueta}${campo.precio ? ` · ${campo.desde ? "desde " : ""}${dinero(campo.precio)}` : ""}</span>
      </label>
    `;
  }
  return `
    <label>
      ${campo.etiqueta}
      <input type="number" name="${nombre}" min="${campo.min ?? 0}" value="${campo.valor ?? 0}" />
    </label>
  `;
}

function serviciosElegidos() {
  return [...document.querySelectorAll('input[name="servicio"]:checked')].map((input) => input.value);
}

function leerValoresDetalle() {
  const valores = {};
  document.querySelectorAll("#detalle-servicios [name]").forEach((campo) => {
    valores[campo.name] = campo.type === "checkbox" ? campo.checked : campo.value;
  });
  return valores;
}

function restaurarValoresDetalle(valores) {
  Object.entries(valores).forEach(([nombre, valor]) => {
    const campo = [...document.querySelectorAll("#detalle-servicios [name]")].find((item) => item.name === nombre);
    if (!campo) return;
    if (campo.type === "checkbox") campo.checked = Boolean(valor);
    else campo.value = valor;
  });
}

function actualizarDetalles() {
  const valores = leerValoresDetalle();
  const elegidos = serviciosElegidos();
  const contenedor = $("#detalle-servicios");
  contenedor.innerHTML = estado.datos.categorias
    .filter((servicio) => elegidos.includes(servicio.id))
    .map(
      (servicio) => `
        <div class="detalle" data-detalle="${servicio.id}">
          <h3>${servicio.nombre}</h3>
          <div class="fields">
            ${servicio.campos.map((campo) => campoHtml(servicio, campo)).join("")}
          </div>
        </div>
      `
    )
    .join("");

  restaurarValoresDetalle(valores);

  contenedor.querySelectorAll("input, select").forEach((campo) => {
    campo.addEventListener("input", calcular);
    campo.addEventListener("change", calcular);
  });
}

function valorCampo(servicioId, campoId) {
  const campo = document.querySelector(`[name="${servicioId}.${campoId}"]`);
  if (!campo) return null;
  if (campo.type === "checkbox") return campo.checked;
  if (campo.type === "number") return Number(campo.value || 0);
  return campo.value;
}

function agregar(lineas, concepto, monto, desde = false) {
  if (!monto) return;
  lineas.push({ concepto, monto, desde });
}

function calcularServicio(servicio, lineas) {
  if (servicio.id === "poda-arbol") {
    const altura = servicio.campos[0].opciones.find((opcion) => opcion.id === valorCampo(servicio.id, "altura"));
    const cantidad = Math.max(1, valorCampo(servicio.id, "cantidad") || 1);
    if (altura) agregar(lineas, `${altura.etiqueta} × ${cantidad}`, altura.precio * cantidad);
    if (valorCampo(servicio.id, "transporte")) agregar(lineas, "Transporte de residuos", 1500);
    const viajes = valorCampo(servicio.id, "viajes-extra") || 0;
    if (viajes) agregar(lineas, `Viajes extra × ${viajes}`, viajes * 300);
    return;
  }

  if (servicio.id === "ornamentales") {
    agregar(lineas, "Poda de ornamentales y topiarias", servicio.precioBase, true);
    return;
  }

  if (servicio.id === "diseno") {
    if (valorCampo(servicio.id, "trabajo")) agregar(lineas, "Diseño de jardines", 2000, true);
    if (valorCampo(servicio.id, "cita")) agregar(lineas, "Cita para consulta y presupuesto", 300);
    if (!valorCampo(servicio.id, "trabajo") && !valorCampo(servicio.id, "cita")) {
      agregar(lineas, "Diseño de jardines", 2000, true);
    }
    return;
  }

  servicio.campos.forEach((campo) => {
    if (campo.tipo === "select") {
      const opcion = campo.opciones.find((item) => item.id === valorCampo(servicio.id, campo.id));
      if (opcion) agregar(lineas, `${servicio.nombre}: ${opcion.etiqueta}`, opcion.precio);
    }
    if (campo.tipo === "checkbox" && valorCampo(servicio.id, campo.id) && campo.precio) {
      agregar(lineas, campo.etiqueta, campo.precio, Boolean(campo.desde));
    }
    if (campo.tipo === "number") {
      const cantidad = valorCampo(servicio.id, campo.id) || 0;
      if (campo.precioUnitario && cantidad) {
        agregar(lineas, `${campo.etiqueta}: ${cantidad} ${campo.unidad || ""}`.trim(), cantidad * campo.precioUnitario);
      }
      if (campo.precioBloque && cantidad) {
        const bloques = Math.ceil(cantidad / campo.bloque);
        agregar(lineas, `${campo.etiqueta}: ${cantidad} m²`, bloques * campo.precioBloque);
      }
    }
  });
}

function animarTotal(destino, hayDesde) {
  const totalNodo = $("#estimado-total");
  const prefijo = hayDesde ? "Desde " : "";
  cancelAnimationFrame(estado.animacionTotal);

  if (movimientoReducido) {
    estado.totalVisible = destino;
    totalNodo.textContent = `${prefijo}${dinero(destino)}`;
    return;
  }

  const inicio = estado.totalVisible;
  const diferencia = destino - inicio;
  const duracion = 420;
  const comienzo = performance.now();

  const paso = (ahora) => {
    const avance = Math.min(1, (ahora - comienzo) / duracion);
    const suave = 1 - (1 - avance) ** 3;
    const actual = Math.round(inicio + diferencia * suave);
    estado.totalVisible = actual;
    totalNodo.textContent = `${prefijo}${dinero(actual)}`;
    if (avance < 1) estado.animacionTotal = requestAnimationFrame(paso);
  };

  estado.animacionTotal = requestAnimationFrame(paso);
}

function calcular() {
  const lineas = [];
  estado.datos.categorias
    .filter((servicio) => serviciosElegidos().includes(servicio.id))
    .forEach((servicio) => calcularServicio(servicio, lineas));

  const total = lineas.reduce((suma, linea) => suma + linea.monto, 0);
  const hayDesde = lineas.some((linea) => linea.desde);
  animarTotal(total, hayDesde);
  $("#estimado-nota").textContent = lineas.length
    ? estado.datos.avisoGeneral
    : "Selecciona al menos un servicio para ver el cálculo.";
  $("#estimado-lista").innerHTML = lineas
    .map((linea) => `<li>${linea.concepto}: ${linea.desde ? "desde " : ""}${dinero(linea.monto)}</li>`)
    .join("");

  const calculadora = $("#calculadora");
  calculadora.classList.remove("is-updated");
  void calculadora.offsetWidth;
  if (lineas.length) calculadora.classList.add("is-updated");

  return { lineas, total, hayDesde };
}

function leerFormulario() {
  const form = $("#form-cotizacion");
  const datos = Object.fromEntries(new FormData(form).entries());
  const estimado = calcular();
  const servicios = estado.datos.categorias
    .filter((servicio) => serviciosElegidos().includes(servicio.id))
    .map((servicio) => {
      const detalles = servicio.campos
        .map((campo) => {
          if (campo.tipo === "info") return campo.etiqueta;
          const valor = valorCampo(servicio.id, campo.id);
          if (campo.tipo === "checkbox") return valor ? campo.etiqueta : null;
          if (campo.tipo === "select") {
            const opcion = campo.opciones.find((item) => item.id === valor);
            return opcion ? `${campo.etiqueta}: ${opcion.etiqueta}` : null;
          }
          if (campo.tipo === "number") return `${campo.etiqueta}: ${valor} ${campo.unidad || ""}`.trim();
          return null;
        })
        .filter(Boolean);
      return `${servicio.nombre}${detalles.length ? ` (${detalles.join("; ")})` : ""}`;
    });

  return { datos, estimado, servicios };
}

function validar(datos) {
  if (!datos.nombre || !datos.telefono || !datos.correo || !datos.direccion) {
    return "Completa nombre, teléfono, correo y dirección.";
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(datos.correo)) {
    return "Escribe un correo válido.";
  }
  if (!serviciosElegidos().length) {
    return "Selecciona al menos un servicio.";
  }
  return "";
}

function armarMensaje(paquete) {
  const { datos, estimado, servicios } = paquete;
  const lineas = estimado.lineas.map((linea) => `• ${linea.concepto}: ${linea.desde ? "desde " : ""}${dinero(linea.monto)}`);
  return [
    `Nueva solicitud de cotización · ${estado.datos.negocio.nombre}`,
    "",
    `Nombre: ${datos.nombre}`,
    `Teléfono: ${datos.telefono}`,
    `Correo: ${datos.correo}`,
    `Dirección: ${datos.direccion}`,
    `Municipio: ${datos.municipio || "No indicado"}`,
    `Fecha preferida: ${datos.fecha || "No indicada"}`,
    `Contacto preferido: ${datos.preferencia}`,
    "",
    "Servicios:",
    ...servicios.map((servicio) => `• ${servicio}`),
    "",
    "Estimado:",
    ...lineas,
    `Total de referencia: ${estimado.hayDesde ? "desde " : ""}${dinero(estimado.total)}`,
    "",
    `Comentarios: ${datos.comentarios || "Sin comentarios"}`,
    "",
    estado.datos.avisoGeneral,
  ].join("\n");
}

function mostrarError(texto) {
  const error = $("#form-error");
  const ok = $("#form-ok");
  ok.hidden = true;
  error.hidden = !texto;
  error.textContent = texto;
}

function mostrarOk(texto) {
  const error = $("#form-error");
  const ok = $("#form-ok");
  error.hidden = true;
  ok.hidden = !texto;
  ok.innerHTML = texto;
}

function enlaceCorreo(paquete, mensaje) {
  const correo = estado.datos.negocio.correo;
  const asunto = `Cotización ${estado.datos.negocio.nombre}: ${paquete.datos.nombre}`;
  return {
    gmail: `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(correo)}&su=${encodeURIComponent(asunto)}&body=${encodeURIComponent(mensaje)}`,
    mailto: `mailto:${correo}?subject=${encodeURIComponent(asunto)}&body=${encodeURIComponent(mensaje)}`,
  };
}

function abrirCorreo(paquete, mensaje) {
  const enlaces = enlaceCorreo(paquete, mensaje);
  const ventana = window.open(enlaces.gmail, "_blank", "noopener");
  if (!ventana) {
    window.location.href = enlaces.mailto;
  }
  return enlaces;
}

function abrirWhatsApp(mensaje) {
  const url = `${telefonoWhatsApp(estado.datos)}?text=${encodeURIComponent(mensaje)}`;
  window.open(url, "_blank", "noopener");
  return url;
}

async function enviar(evento) {
  evento.preventDefault();
  const boton = evento.submitter;
  estado.canal = boton?.dataset.canal || "ambos";
  const paquete = leerFormulario();
  const problema = validar(paquete.datos);
  if (problema) {
    mostrarError(problema);
    return;
  }
  if (paquete.datos._honey) {
    return;
  }

  const mensaje = armarMensaje(paquete);
  mostrarError("");

  const enlacesCorreo = estado.canal === "whatsapp" ? null : abrirCorreo(paquete, mensaje);
  const enlaceWa = estado.canal === "correo" ? null : abrirWhatsApp(mensaje);
  const extras = [];
  if (enlacesCorreo) extras.push(`<a href="${enlacesCorreo.gmail}" target="_blank" rel="noopener">Abrir correo</a>`);
  if (enlaceWa) extras.push(`<a href="${enlaceWa}" target="_blank" rel="noopener">Abrir WhatsApp</a>`);

  if (estado.canal === "correo") {
    mostrarOk(`Se abrió el correo con la cotización lista para ${estado.datos.negocio.correo}. Confirma el envío. ${extras.join(" · ")}`);
  } else if (estado.canal === "whatsapp") {
    mostrarOk(`Se abrió WhatsApp con tus datos. Confirma el envío en la app. ${extras.join(" · ")}`);
  } else {
    mostrarOk(`Se abrieron el correo y WhatsApp con la cotización. Confirma ambos envíos. ${extras.join(" · ")}`);
  }
}

function pintarGaleria() {
  const fotos = [
    ["assets/servicios/topiaria.jpg", "assets/servicios/full/topiaria.jpg", "Poda topiaria"],
    ["assets/servicios/diseno.jpg", "assets/servicios/full/diseno.jpg", "Diseño de jardín"],
    ["assets/servicios/limpieza-antes.jpg", "assets/servicios/full/limpieza-antes.jpg", "Limpieza de terreno, antes"],
    ["assets/servicios/limpieza-despues.jpg", "assets/servicios/full/limpieza-despues.jpg", "Limpieza de terreno, después"],
    ["assets/servicios/poda-arbol.jpg", "assets/servicios/full/poda-arbol.jpg", "Poda de árbol"],
    ["assets/servicios/poda-arbustos.jpg", "assets/servicios/full/poda-arbustos.jpg", "Poda de arbustos"],
    ["assets/servicios/ornamentales.jpg", "assets/servicios/full/ornamentales.jpg", "Poda de ornamentales"],
    ["assets/servicios/transporte.jpg", "assets/servicios/full/transporte.jpg", "Transporte de residuos"],
    ["assets/servicios/laboratorio.jpg", "assets/servicios/full/laboratorio.jpg", "Análisis de laboratorio"],
  ];
  const galeria = $("#galeria-fotos");
  galeria.innerHTML = fotos
    .map(
      ([mini, completa, nombre], indice) => `
        <button class="gallery-item reveal" type="button" data-galeria="${indice}" aria-label="Ver foto completa: ${nombre}">
          <img src="${mini}" alt="${nombre}" />
        </button>
      `
    )
    .join("");

  galeria.querySelectorAll("[data-galeria]").forEach((boton) => {
    boton.addEventListener("click", () => {
      abrirLightboxFotos(
        fotos.map((foto) => foto[1]),
        Number(boton.dataset.galeria)
      );
    });
  });
}

function activarHero() {
  const slides = $$(".hero-slide");
  if (slides.length < 2 || movimientoReducido) return;
  let actual = 0;
  setInterval(() => {
    slides[actual].classList.remove("is-active");
    actual = (actual + 1) % slides.length;
    slides[actual].classList.add("is-active");
  }, 5000);
}

function activarRevelado() {
  const observer = new IntersectionObserver(
    (entradas) => {
      entradas.forEach((entrada) => {
        if (entrada.isIntersecting) {
          entrada.target.classList.add("is-visible");
          observer.unobserve(entrada.target);
        }
      });
    },
    { threshold: 0.16 }
  );

  $$(".reveal").forEach((nodo) => observer.observe(nodo));
}

function activarNavegacion() {
  const secciones = ["servicios", "galeria", "precios", "cotizar"]
    .map((id) => document.getElementById(id))
    .filter(Boolean);

  const observer = new IntersectionObserver(
    (entradas) => {
      entradas.forEach((entrada) => {
        if (!entrada.isIntersecting) return;
        $$("[data-nav]").forEach((enlace) => {
          enlace.classList.toggle("is-active", enlace.dataset.nav === entrada.target.id);
        });
      });
    },
    { rootMargin: "-35% 0px -50% 0px", threshold: 0.1 }
  );

  secciones.forEach((seccion) => observer.observe(seccion));
}

function activarScroll() {
  const topbar = $("#topbar");

  const actualizar = () => {
    topbar.classList.toggle("is-scrolled", window.scrollY > 12);
  };

  actualizar();
  window.addEventListener("scroll", actualizar, { passive: true });
}

function activarBotones() {
  $$(".btn").forEach((boton) => {
    boton.addEventListener("pointerdown", () => {
      boton.classList.add("is-pressed");
    });
    boton.addEventListener("pointerup", () => {
      boton.classList.remove("is-pressed");
    });
  });
}

async function iniciar() {
  try {
    await cargarDatos();
    pintarContacto();
    pintarCatalogo();
    pintarGaleria();
    pintarPrecios();
    pintarSelector();
    actualizarDetalles();
    calcular();
    activarRevelado();
    activarNavegacion();
    activarScroll();
    activarBotones();
    activarLightbox();
    activarHero();
    $("#form-cotizacion").addEventListener("submit", enviar);
  } catch (error) {
    mostrarError(error.message);
  }
}

iniciar();
