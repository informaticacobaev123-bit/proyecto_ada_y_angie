let materias = [];
let idContador = 1;
let criterioContador = 0;
const LETRAS = 'ABCDEFGHIJ';

// ── LOCALSTORAGE ──────────────────────────────────────────────────────────

function guardarLocal() {
  localStorage.setItem('boleta', JSON.stringify({ idContador, materias }));
}

function cargarLocal() {
  const datos = localStorage.getItem('boleta');
  if (datos) {
    const parsed = JSON.parse(datos);
    materias = parsed.materias || [];
    idContador = parsed.idContador || (materias.length + 1);
    return true;
  }
  return false;
}

// ── CARGAR DESDE boleta.json (si no hay localStorage) ─────────────────────

async function cargarJSON() {
  const hayLocal = cargarLocal();
  if (hayLocal && materias.length > 0) {
    renderizar();
    return;
  }

  try {
    const respuesta = await fetch('boleta.json');
    const datos = await respuesta.json();
    materias = datos.materias || [];
    idContador = datos.idContador || (materias.length + 1);
  } catch (error) {
    console.warn('No se pudo leer boleta.json, iniciando vacío.');
    materias = [];
    idContador = 1;
  }
  renderizar();
}

// ── EXPORTAR / IMPORTAR ────────────────────────────────────────────────────

function exportarJSON() {
  const datos = { idContador, materias };
  const contenido = JSON.stringify(datos, null, 2);
  const blob = new Blob([contenido], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'boleta.json';
  a.click();
  URL.revokeObjectURL(url);
}

function importarJSON(event) {
  const archivo = event.target.files[0];
  if (!archivo) return;

  const lector = new FileReader();
  lector.onload = function(e) {
    try {
      const datos = JSON.parse(e.target.result);
      if (datos.materias && Array.isArray(datos.materias)) {
        materias = datos.materias;
        idContador = datos.idContador || (materias.length + 1);
        guardarLocal();
        renderizar();
        alert('✅ Boleta importada correctamente.');
      } else {
        alert('❌ El archivo JSON no tiene el formato correcto.');
      }
    } catch (err) {
      alert('❌ Error al leer el archivo JSON.');
    }
  };
  lector.readAsText(archivo);
  event.target.value = '';
}

function limpiarDatos() {
  if (confirm('¿Seguro que quieres borrar toda la boleta?')) {
    materias = [];
    idContador = 1;
    localStorage.removeItem('boleta');
    renderizar();
  }
}

// ── CRITERIOS DEL FORMULARIO ──────────────────────────────────────────────

function agregarCriterio() {
  const contenedor = document.getElementById('criterios');
  const id = criterioContador++;
  const indice = document.querySelectorAll('.criterio-fila').length;
  const letra = LETRAS[indice] || (indice + 1);

  const div = document.createElement('div');
  div.className = 'criterio-fila';
  div.id = `criterio-${id}`;
  div.innerHTML = `
    <div class="criterio-letra">${letra})</div>
    <input class="input-nombre" type="text" placeholder="Criterio (ej: Examen)" id="cnombre-${id}">
    <input class="input-pct" type="number" min="1" max="100" placeholder="% vale" id="cpct-${id}">
    <input class="input-nota" type="number" min="0" max="10" step="0.1" placeholder="Nota" id="cnota-${id}">
    <button class="btn-quitar-criterio" onclick="quitarCriterio(${id})" title="Quitar">✕</button>
  `;
  contenedor.appendChild(div);

  div.querySelectorAll('input').forEach(inp => {
    inp.addEventListener('input', () => {
      validarCriterioFila(div);
      actualizarPorcentaje();
    });
  });

  actualizarVisibilidadVacio();
  actualizarPorcentaje();
  div.querySelector('.input-nombre').focus();
}

function quitarCriterio(id) {
  const el = document.getElementById(`criterio-${id}`);
  if (el) el.remove();
  reletrarCriterios();
  actualizarVisibilidadVacio();
  actualizarPorcentaje();
}

function reletrarCriterios() {
  document.querySelectorAll('.criterio-fila').forEach((fila, index) => {
    fila.querySelector('.criterio-letra').textContent = `${LETRAS[index] || (index + 1)})`;
  });
}

function actualizarVisibilidadVacio() {
  const hay = document.querySelectorAll('.criterio-fila').length > 0;
  document.getElementById('criterios-vacio').style.display = hay ? 'none' : 'block';
}

function validarCriterioFila(fila) {
  const nombre = fila.querySelector('.input-nombre').value.trim();
  const pct = fila.querySelector('.input-pct').value;
  const nota = fila.querySelector('.input-nota').value;
  const valido = nombre && pct !== '' && nota !== '';
  fila.classList.toggle('criterio-valido', valido);
}

function actualizarPorcentaje() {
  const filas = document.querySelectorAll('.criterio-fila');
  let total = 0;
  filas.forEach(f => {
    total += parseFloat(f.querySelector('.input-pct').value) || 0;
  });

  const relleno = document.getElementById('barra-relleno');
  const texto = document.getElementById('barra-texto');
  relleno.style.width = Math.min(total, 100) + '%';
  relleno.classList.remove('completo', 'excedido');
  if (total === 100) relleno.classList.add('completo');
  else if (total > 100) relleno.classList.add('excedido');

  texto.textContent = `${total} / 100%`;
  actualizarBotonGuardar(total, filas.length);
}

function todosCriteriosValidos() {
  const filas = document.querySelectorAll('.criterio-fila');
  if (filas.length === 0) return false;
  for (const f of filas) {
    const nombre = f.querySelector('.input-nombre').value.trim();
    const pct = f.querySelector('.input-pct').value;
    const nota = f.querySelector('.input-nota').value;
    if (!nombre || pct === '' || nota === '') return false;
  }
  return true;
}

function actualizarBotonGuardar(totalPct, cantidadCriterios) {
  const boton = document.getElementById('btn-guardar-materia');
  const nombreMateria = document.getElementById('input-materia').value.trim();

  if (!nombreMateria) {
    boton.disabled = true;
    boton.textContent = 'Escribe el nombre de la materia';
    return;
  }
  if (cantidadCriterios === 0) {
    boton.disabled = true;
    boton.textContent = 'Agrega al menos un criterio';
    return;
  }
  if (!todosCriteriosValidos()) {
    boton.disabled = true;
    boton.textContent = 'Completa todos los campos';
    return;
  }
  if (totalPct !== 100) {
    boton.disabled = true;
    boton.textContent = totalPct < 100
      ? `Faltan ${100 - totalPct}% por repartir`
      : `Te pasaste por ${totalPct - 100}%`;
    return;
  }

  boton.disabled = false;
  boton.textContent = 'Sellar y guardar materia';
}

function leerCriterios() {
  const filas = document.querySelectorAll('.criterio-fila');
  const criterios = [];
  for (const f of filas) {
    const nombre = f.querySelector('.input-nombre').value.trim();
    const pct = parseFloat(f.querySelector('.input-pct').value);
    const nota = parseFloat(f.querySelector('.input-nota').value);
    if (!nombre || isNaN(pct) || isNaN(nota)) return null;
    criterios.push({ nombre, porcentaje: pct, nota });
  }
  return criterios;
}

// ── CALCULAR PROMEDIO ─────────────────────────────────────────────────────

function calcularPromedio(criterios) {
  let total = 0;
  let pctAcum = 0;
  criterios.forEach(c => {
    total += (c.nota * c.porcentaje) / 100;
    pctAcum += c.porcentaje;
  });
  if (pctAcum === 0) return 0;
  return parseFloat(((total / pctAcum) * 100 / 10).toFixed(2));
}

// ── AGREGAR MATERIA ───────────────────────────────────────────────────────

function agregarMateria() {
  const nombre = document.getElementById('input-materia').value.trim();
  const criterios = leerCriterios();
  if (!nombre || !criterios || criterios.length === 0) return;

  const pctTotal = criterios.reduce((s, c) => s + c.porcentaje, 0);
  if (pctTotal !== 100) return;

  const promedio = calcularPromedio(criterios);
  materias.push({ id: idContador++, nombre, criterios, promedio });
  guardarLocal();

  document.getElementById('input-materia').value = '';
  document.getElementById('criterios').innerHTML = '';
  criterioContador = 0;
  actualizarVisibilidadVacio();
  actualizarPorcentaje();

  renderizar();
}

function eliminarMateria(id) {
  materias = materias.filter(m => m.id !== id);
  guardarLocal();
  renderizar();
}

// ── RENDERIZAR ─────────────────────────────────────────────────────────────

function renderizar() {
  const contenedor = document.getElementById('lista-materias');

  if (materias.length === 0) {
    contenedor.innerHTML = `<div class="materia-vacia" id="materia-vacia">No has registrado ninguna materia todavía.</div>`;
    document.getElementById('prom-numero').textContent = '—';
    return;
  }

  contenedor.innerHTML = materias.map(m => {
    const aprobado = m.promedio >= 6;
    const claseCard = aprobado ? 'aprobada' : 'reprobada';
    const estampa = aprobado ? 'APROBADO' : 'REPROBADO';

    const detalleCriterios = m.criterios.map(c =>
      `<span>${c.nombre}: ${c.nota} (${c.porcentaje}%)</span>`
    ).join('');

    return `
      <div class="materia-card ${claseCard}">
        <div class="materia-top">
          <div class="materia-nombre">${m.nombre}</div>
          <div class="materia-prom-num">${m.promedio}</div>
        </div>
        <div class="materia-criterios">${detalleCriterios}</div>
        <div class="materia-bottom">
          <span class="estampa">${estampa}</span>
          <button class="btn-tachar" onclick="eliminarMateria(${m.id})">quitar de la boleta</button>
        </div>
      </div>
    `;
  }).join('');

  const promedioGeneral = (materias.reduce((s, m) => s + m.promedio, 0) / materias.length).toFixed(2);
  const spanProm = document.getElementById('prom-numero');
  spanProm.textContent = promedioGeneral;
  spanProm.style.color = promedioGeneral >= 6 ? '#2e7d32' : '#c62828';
}

// ── INICIO ────────────────────────────────────────────────────────────────

document.getElementById('input-materia').addEventListener('input', () => {
  const filas = document.querySelectorAll('.criterio-fila');
  let total = 0;
  filas.forEach(f => total += parseFloat(f.querySelector('.input-pct').value) || 0);
  actualizarBotonGuardar(total, filas.length);
});

actualizarVisibilidadVacio();
cargarJSON();