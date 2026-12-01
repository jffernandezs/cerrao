/* =========================================================
   Cerrao · Sistema de cotizaciones
   App web estática. Los datos se guardan en localStorage.
   ========================================================= */
(() => {
  'use strict';

  const STORAGE_KEY = 'cerrao_db_v1';

  const ESTADOS = {
    borrador:  { label: 'Borrador',  color: '#64748b' },
    enviada:   { label: 'Enviada',   color: '#2563eb' },
    aceptada:  { label: 'Aceptada',  color: '#15803d' },
    rechazada: { label: 'Rechazada', color: '#b91c1c' },
    vencida:   { label: 'Vencida',   color: '#b45309' },
  };

  const DEFAULT_CONFIG = {
    empresa: 'Mi Empresa S.A.C.',
    ruc: '',
    direccion: '',
    telefono: '',
    email: '',
    web: '',
    logo: '',
    moneda: 'S/',
    monedaNombre: 'SOLES',
    impuestoNombre: 'IGV',
    impuestoPct: 18,
    preciosIncluyenImpuesto: false,
    prefijo: 'COT',
    siguiente: 1,
    validezDias: 15,
    condiciones: 'Forma de pago: 50% adelanto, 50% contra entrega.\nTiempo de entrega: a coordinar.\nPrecios sujetos a variación sin previo aviso pasada la fecha de validez.',
    piePagina: 'Gracias por su preferencia.',
    firmante: '',
  };

  /* ---------------- Utilidades ---------------- */
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const num = (v) => { const n = parseFloat(String(v).replace(',', '.')); return isFinite(n) ? n : 0; };
  const round2 = (n) => Math.round((n + Number.EPSILON) * 100) / 100;
  const todayISO = () => { const d = new Date(); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 10); };
  const addDays = (iso, days) => { const d = new Date(iso + 'T12:00:00'); d.setDate(d.getDate() + Number(days || 0)); return d.toISOString().slice(0, 10); };
  const fmtDate = (iso) => { if (!iso) return '—'; const [y, m, d] = iso.slice(0, 10).split('-'); return `${d}/${m}/${y}`; };
  const nf = new Intl.NumberFormat('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const money = (n, sym) => `${sym ?? db.config.moneda} ${nf.format(n || 0)}`;

  /* ---------------- Base de datos ---------------- */
  let db = load();

  function load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const data = JSON.parse(raw);
        return {
          config: { ...DEFAULT_CONFIG, ...(data.config || {}) },
          usuarios: data.usuarios || [],
          clientes: data.clientes || [],
          productos: data.productos || [],
          cotizaciones: data.cotizaciones || [],
        };
      }
    } catch (e) { console.warn('No se pudo leer la base de datos', e); }
    return seed();
  }

  function save() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(db)); }
    catch (e) { toast('No se pudo guardar (¿almacenamiento lleno? prueba con un logo más liviano)'); }
  }

  function seed() {
    const c1 = { id: uid(), nombre: 'Constructora Andina S.A.C.', documento: '20512345678', contacto: 'María Torres', email: 'compras@andina.pe', telefono: '987 654 321', direccion: 'Av. Javier Prado 1234, Lima' };
    const c2 = { id: uid(), nombre: 'Colegio San Martín', documento: '20600011122', contacto: 'Luis Ramírez', email: 'administracion@sanmartin.edu.pe', telefono: '01 456 7890', direccion: 'Jr. Los Olivos 456, Lima' };
    const productos = [
      { id: uid(), codigo: 'SRV-001', nombre: 'Instalación de red estructurada', descripcion: 'Punto de red Cat6 certificado', unidad: 'PTO', precio: 120 },
      { id: uid(), codigo: 'EQP-010', nombre: 'Laptop Core i5 16GB 512GB SSD', descripcion: '', unidad: 'UND', precio: 3200 },
      { id: uid(), codigo: 'SRV-002', nombre: 'Soporte técnico mensual', descripcion: 'Hasta 20 horas', unidad: 'MES', precio: 850 },
      { id: uid(), codigo: 'EQP-021', nombre: 'Switch 24 puertos gigabit', descripcion: '', unidad: 'UND', precio: 690 },
    ];
    const hoy = todayISO();
    const base = { config: { ...DEFAULT_CONFIG, siguiente: 3 }, usuarios: [], clientes: [c1, c2], productos, cotizaciones: [] };
    const mk = (n, cli, estado, items, fecha) => ({
      id: uid(), numero: `COT-${String(n).padStart(5, '0')}`, clienteId: cli.id, fecha, validez: addDays(fecha, 15),
      estado, items, descuentoGlobal: 0, aplicaImpuesto: true, notas: '', condiciones: DEFAULT_CONFIG.condiciones,
      referencia: '', historial: [{ fecha: new Date().toISOString(), estado }], creado: new Date().toISOString(), actualizado: new Date().toISOString(),
    });
    base.cotizaciones.push(mk(1, c1, 'aceptada', [
      { id: uid(), productoId: productos[0].id, descripcion: productos[0].nombre, unidad: 'PTO', cantidad: 24, precio: 120, descuento: 0 },
      { id: uid(), productoId: productos[3].id, descripcion: productos[3].nombre, unidad: 'UND', cantidad: 1, precio: 690, descuento: 0 },
    ], addDays(hoy, -10)));
    base.cotizaciones.push(mk(2, c2, 'enviada', [
      { id: uid(), productoId: productos[1].id, descripcion: productos[1].nombre, unidad: 'UND', cantidad: 5, precio: 3200, descuento: 5 },
      { id: uid(), productoId: productos[2].id, descripcion: productos[2].nombre, unidad: 'MES', cantidad: 3, precio: 850, descuento: 0 },
    ], addDays(hoy, -2)));
    localStorage.setItem(STORAGE_KEY, JSON.stringify(base));
    return base;
  }

  const getCliente = (id) => db.clientes.find((c) => c.id === id);
  /** Devuelve la cotización sólo si el usuario actual puede verla. */
  const getCot = (id) => visibles(db.cotizaciones).find((c) => c.id === id);

  /* ---------------- Sesión y usuarios ---------------- */
  const SESSION_KEY = 'cerrao_sesion';
  let usuario = null;
  const esAdmin = () => usuario?.rol === 'admin';
  /** Admin ve todo; un vendedor sólo lo que creó. */
  const visibles = (arr) => (esAdmin() ? arr : arr.filter((x) => x.ownerId === usuario?.id));
  const getUsuario = (id) => db.usuarios.find((u) => u.id === id);
  const nombreUsuario = (id) => getUsuario(id)?.nombre || '—';
  const iniciales = (n) => String(n || '?').trim().split(/\s+/).slice(0, 2).map((p) => p[0]).join('').toUpperCase();

  async function hashPass(pass, salt) {
    if (!window.crypto?.subtle) throw new Error('Este navegador no permite cifrar contraseñas. Abre Cerrao con Chrome, Edge o Firefox actualizados.');
    const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`${salt}:${pass}`));
    return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, '0')).join('');
  }
  async function crearCredenciales(pass) {
    const salt = uid() + uid();
    return { salt, hash: await hashPass(pass, salt) };
  }
  async function verificarPass(u, pass) { return (await hashPass(pass, u.salt)) === u.hash; }

  function iniciarSesion(u) {
    usuario = u;
    try { sessionStorage.setItem(SESSION_KEY, u.id); } catch { /* sin sesión persistente */ }
    u.ultimoAcceso = new Date().toISOString(); save();
  }
  function restaurarSesion() {
    let id = null;
    try { id = sessionStorage.getItem(SESSION_KEY); } catch { /* noop */ }
    const u = db.usuarios.find((x) => x.id === id && x.activo !== false);
    usuario = u || null;
  }
  function cerrarSesion() {
    if (editorSucio() && !confirmar('Tienes cambios sin guardar. ¿Cerrar sesión de todas formas?')) return;
    editorSucio = () => false;
    usuario = null;
    try { sessionStorage.removeItem(SESSION_KEY); } catch { /* noop */ }
    history.replaceState(null, '', '#/'); hashActual = '#/';
    router();
  }
  function pintarUsuarioUI() {
    document.body.classList.toggle('is-admin', esAdmin());
    $('#userAvatar').textContent = iniciales(usuario.nombre);
    $('#userName').textContent = usuario.nombre;
    $('#userRole').textContent = esAdmin() ? 'Administrador' : 'Vendedor';
  }

  /** Estado efectivo: una cotización enviada cuya validez ya pasó se muestra como vencida. */
  function estadoDe(cot) {
    if (cot.estado === 'enviada' && cot.validez && cot.validez < todayISO()) return 'vencida';
    return cot.estado;
  }

  /** Cálculo de totales de una cotización. */
  function calcular(cot) {
    const cfg = db.config;
    const pct = num(cot.impuestoPct ?? cfg.impuestoPct) / 100;
    const incluye = cot.preciosIncluyenImpuesto ?? cfg.preciosIncluyenImpuesto;
    let bruto = 0;
    const lineas = (cot.items || []).map((it) => {
      const importe = round2(num(it.cantidad) * num(it.precio) * (1 - num(it.descuento) / 100));
      bruto += importe;
      return { ...it, importe };
    });
    bruto = round2(bruto);
    const descuento = round2(bruto * num(cot.descuentoGlobal) / 100);
    const neto = round2(bruto - descuento);
    let subtotal, impuesto, total;
    if (!cot.aplicaImpuesto) { subtotal = neto; impuesto = 0; total = neto; }
    else if (incluye) { total = neto; subtotal = round2(neto / (1 + pct)); impuesto = round2(total - subtotal); }
    else { subtotal = neto; impuesto = round2(neto * pct); total = round2(subtotal + impuesto); }
    return { lineas, bruto, descuento, subtotal, impuesto, total, pct: pct * 100 };
  }

  function siguienteNumero() {
    const cfg = db.config;
    const n = Number(cfg.siguiente) || 1;
    cfg.siguiente = n + 1;
    return `${cfg.prefijo || 'COT'}-${String(n).padStart(5, '0')}`;
  }

  /* ---------------- Número a letras ---------------- */
  function numeroALetras(valor, monedaNombre) {
    const U = ['', 'UNO', 'DOS', 'TRES', 'CUATRO', 'CINCO', 'SEIS', 'SIETE', 'OCHO', 'NUEVE', 'DIEZ', 'ONCE', 'DOCE', 'TRECE', 'CATORCE', 'QUINCE', 'DIECISÉIS', 'DIECISIETE', 'DIECIOCHO', 'DIECINUEVE', 'VEINTE', 'VEINTIUNO', 'VEINTIDÓS', 'VEINTITRÉS', 'VEINTICUATRO', 'VEINTICINCO', 'VEINTISÉIS', 'VEINTISIETE', 'VEINTIOCHO', 'VEINTINUEVE'];
    const D = ['', '', '', 'TREINTA', 'CUARENTA', 'CINCUENTA', 'SESENTA', 'SETENTA', 'OCHENTA', 'NOVENTA'];
    const C = ['', 'CIENTO', 'DOSCIENTOS', 'TRESCIENTOS', 'CUATROCIENTOS', 'QUINIENTOS', 'SEISCIENTOS', 'SETECIENTOS', 'OCHOCIENTOS', 'NOVECIENTOS'];
    const decenas = (n) => n < 30 ? U[n] : D[Math.floor(n / 10)] + (n % 10 ? ' Y ' + U[n % 10] : '');
    const centenas = (n) => n === 100 ? 'CIEN' : (C[Math.floor(n / 100)] + (n % 100 ? ' ' + decenas(n % 100) : '')).trim();
    const miles = (n) => {
      const m = Math.floor(n / 1000), r = n % 1000;
      const pre = m === 0 ? '' : m === 1 ? 'MIL' : centenas(m) + ' MIL';
      return (pre + (r ? ' ' + centenas(r) : '')).trim();
    };
    const convertir = (n) => {
      if (n === 0) return 'CERO';
      const mill = Math.floor(n / 1e6), r = n % 1e6;
      const pre = mill === 0 ? '' : mill === 1 ? 'UN MILLÓN' : miles(mill) + ' MILLONES';
      return (pre + (r ? ' ' + miles(r) : '')).trim();
    };
    const entero = Math.floor(round2(valor));
    const cent = Math.round((round2(valor) - entero) * 100);
    const txt = convertir(entero).replace(/VEINTIUNO (MIL|MILLONES)/g, 'VEINTIÚN $1').replace(/UNO (MIL|MILLONES)/g, 'UN $1');
    return `SON: ${txt} CON ${String(cent).padStart(2, '0')}/100 ${monedaNombre || ''}`.trim();
  }

  /* ---------------- UI helpers ---------------- */
  function toast(msg) {
    const t = $('#toast');
    t.textContent = msg; t.hidden = false;
    clearTimeout(toast._t);
    toast._t = setTimeout(() => { t.hidden = true; }, 2600);
  }

  function openModal(title, html, onMount) {
    $('#modalTitle').textContent = title;
    $('#modalBody').innerHTML = html;
    $('#modal').hidden = false;
    onMount && onMount($('#modalBody'));
    const first = $('#modalBody input, #modalBody select, #modalBody textarea');
    first && first.focus();
  }
  function closeModal() { $('#modal').hidden = true; $('#modalBody').innerHTML = ''; }

  function confirmar(msg) { return window.confirm(msg); }

  const badge = (estado) => `<span class="badge st-${estado}">${ESTADOS[estado]?.label || estado}</span>`;

  function setHeader(title, actionsHtml = '') {
    $('#pageTitle').textContent = title;
    $('#topActions').innerHTML = actionsHtml;
    document.title = `${title} · Cerrao`;
  }

  /* ---------------- Router ---------------- */
  const routes = [
    [/^#?\/?$/, viewDashboard, 'dashboard'],
    [/^#\/cotizaciones$/, viewCotizaciones, 'cotizaciones'],
    [/^#\/cotizacion\/nueva$/, () => viewEditor(null), 'cotizaciones'],
    [/^#\/cotizacion\/([\w-]+)$/, (id) => viewEditor(id), 'cotizaciones'],
    [/^#\/ver\/([\w-]+)$/, (id) => viewDocumento(id), 'cotizaciones'],
    [/^#\/clientes$/, viewClientes, 'clientes'],
    [/^#\/productos$/, viewProductos, 'productos'],
    [/^#\/config$/, viewConfig, 'config', true],
    [/^#\/usuarios$/, viewUsuarios, 'usuarios', true],
    [/^#\/cuenta$/, viewCuenta, ''],
  ];

  function router() {
    // Control de acceso
    if (!db.usuarios.length) { mostrarAuth(viewSetup); return; }
    if (!usuario) restaurarSesion();
    if (!usuario) { mostrarAuth(viewLogin); return; }
    $('#auth').hidden = true; $('#auth').innerHTML = ''; $('.app').hidden = false;
    pintarUsuarioUI();

    const hash = location.hash || '#/';
    $('#sidebar').classList.remove('open');
    for (const [re, fn, nav, soloAdmin] of routes) {
      const m = hash.match(re);
      if (m) {
        if (soloAdmin && !esAdmin()) { toast('Sólo el administrador puede entrar ahí'); location.hash = '#/'; return; }
        $$('.nav a').forEach((a) => a.classList.toggle('active', a.dataset.route === nav));
        window.scrollTo(0, 0);
        fn(...m.slice(1));
        return;
      }
    }
    location.hash = '#/';
  }

  /* =========================================================
     LOGIN Y PRIMER ADMINISTRADOR
     ========================================================= */
  function mostrarAuth(fn) {
    $('.app').hidden = true; closeModal();
    $('#auth').hidden = false;
    document.body.classList.remove('is-admin');
    fn();
  }

  const authBrand = `<div class="brand"><div class="brand-mark">C</div><div><div class="brand-name">Cerrao</div><div class="brand-sub">Cotizaciones</div></div></div>`;

  function viewLogin() {
    document.title = 'Iniciar sesión · Cerrao';
    $('#auth').innerHTML = `<div class="auth-card">
      ${authBrand}
      <h2>Iniciar sesión</h2><p class="lead">Ingresa con tu usuario y contraseña</p>
      <form id="frmLogin" autocomplete="on">
        <label class="field">Usuario <input name="usuario" autocomplete="username" required autofocus></label>
        <label class="field">Contraseña <input name="pass" type="password" autocomplete="current-password" required></label>
        <p class="auth-err" id="authErr"></p>
        <button class="btn btn-primary btn-block">Ingresar</button>
      </form></div>`;
    $('#frmLogin input').focus();
    $('#frmLogin').addEventListener('submit', async (e) => {
      e.preventDefault();
      const f = Object.fromEntries(new FormData(e.target));
      const u = db.usuarios.find((x) => x.usuario === f.usuario.trim().toLowerCase());
      try {
        if (!u || !(await verificarPass(u, f.pass))) { $('#authErr').textContent = 'Usuario o contraseña incorrectos'; return; }
      } catch (err) { $('#authErr').textContent = err.message; return; }
      if (u.activo === false) { $('#authErr').textContent = 'Tu usuario está desactivado. Consulta con el administrador.'; return; }
      iniciarSesion(u); hashActual = location.hash; router();
      toast(`Hola, ${u.nombre.split(' ')[0]}`);
    });
  }

  function viewSetup() {
    document.title = 'Configuración inicial · Cerrao';
    $('#auth').innerHTML = `<div class="auth-card">
      ${authBrand}
      <h2>Bienvenido a Cerrao</h2><p class="lead">Crea la cuenta del administrador. Podrá crear a los demás usuarios y ver todo.</p>
      <form id="frmSetup">
        <label class="field">Nombre completo <input name="nombre" required></label>
        <label class="field">Usuario <input name="usuario" required autocomplete="username" placeholder="Ej. admin"></label>
        <label class="field">Contraseña <span class="hint">Mínimo 6 caracteres</span><input name="pass" type="password" minlength="6" required autocomplete="new-password"></label>
        <label class="field">Repite la contraseña <input name="pass2" type="password" minlength="6" required autocomplete="new-password"></label>
        <p class="auth-err" id="authErr"></p>
        <button class="btn btn-primary btn-block">Crear administrador</button>
      </form></div>`;
    $('#frmSetup input').focus();
    $('#frmSetup').addEventListener('submit', async (e) => {
      e.preventDefault();
      const f = Object.fromEntries(new FormData(e.target));
      const login = f.usuario.trim().toLowerCase();
      if (!/^[a-z0-9._-]{3,30}$/.test(login)) { $('#authErr').textContent = 'Usuario: 3 a 30 caracteres, sin espacios (letras, números, . _ -)'; return; }
      if (f.pass !== f.pass2) { $('#authErr').textContent = 'Las contraseñas no coinciden'; return; }
      let cred;
      try { cred = await crearCredenciales(f.pass); } catch (err) { $('#authErr').textContent = err.message; return; }
      const admin = { id: uid(), nombre: f.nombre.trim(), usuario: login, cargo: 'Administrador', rol: 'admin', activo: true, creado: new Date().toISOString(), ...cred };
      db.usuarios.push(admin);
      // Los datos que ya existían (o los de ejemplo) pasan a ser del administrador
      [...db.productos, ...db.cotizaciones].forEach((x) => { if (!x.ownerId) x.ownerId = admin.id; });
      db.clientes.forEach((x) => { if (!x.creadoPor) x.creadoPor = admin.id; });
      save(); iniciarSesion(admin); router();
      toast('Administrador creado');
    });
  }

  /* =========================================================
     USUARIOS (sólo admin)
     ========================================================= */
  function viewUsuarios() {
    setHeader('Usuarios', `<button class="btn btn-primary" id="btnNuevo">+ Nuevo usuario</button>`);
    $('#view').innerHTML = `<div class="card"><div id="lista"></div></div>
      <p class="small muted">Los vendedores sólo ven sus propios productos y cotizaciones. Los clientes son compartidos. El administrador ve y edita todo.</p>`;
    const pintar = () => {
      const lista = [...db.usuarios].sort((a, b) => (a.rol === b.rol ? a.nombre.localeCompare(b.nombre) : a.rol === 'admin' ? -1 : 1));
      $('#lista').innerHTML = `<div class="table-wrap"><table>
        <thead><tr><th>Nombre</th><th>Usuario</th><th>Rol</th><th>Estado</th><th class="num">Cotizaciones</th><th class="num">Cerrado</th><th>Último acceso</th><th></th></tr></thead>
        <tbody>${lista.map((u) => {
          const cs = db.cotizaciones.filter((c) => c.ownerId === u.id);
          const cerrado = cs.filter((c) => c.estado === 'aceptada').reduce((s, c) => s + calcular(c).total, 0);
          return `<tr>
            <td><div style="display:flex;align-items:center;gap:10px"><div class="avatar" style="background:var(--brand-soft);color:var(--brand)">${esc(iniciales(u.nombre))}</div><div><div class="strong">${esc(u.nombre)}${u.id === usuario.id ? ' <span class="small muted">(tú)</span>' : ''}</div><div class="small muted">${esc(u.cargo || '')}</div></div></div></td>
            <td>${esc(u.usuario)}</td>
            <td>${u.rol === 'admin' ? '<span class="badge st-enviada">Administrador</span>' : '<span class="badge st-borrador">Vendedor</span>'}</td>
            <td>${u.activo === false ? '<span class="badge st-rechazada">Inactivo</span>' : '<span class="badge st-aceptada">Activo</span>'}</td>
            <td class="num">${cs.length}</td><td class="num">${money(cerrado)}</td>
            <td class="small muted">${u.ultimoAcceso ? new Date(u.ultimoAcceso).toLocaleString('es-PE', { dateStyle: 'short', timeStyle: 'short' }) : 'Nunca'}</td>
            <td><div class="row-actions">
              <button class="icon-btn" data-edit="${u.id}" title="Editar / cambiar contraseña">✎</button>
              ${u.id !== usuario.id ? `<button class="icon-btn" data-toggle="${u.id}" title="${u.activo === false ? 'Activar' : 'Desactivar'}">${u.activo === false ? '↺' : '⊘'}</button>` : ''}
            </div></td></tr>`;
        }).join('')}</tbody></table></div>`;
    };
    pintar();
    $('#btnNuevo').addEventListener('click', () => formUsuario(null, pintar));
    $('#lista').addEventListener('click', (e) => {
      const ed = e.target.closest('[data-edit]'), tg = e.target.closest('[data-toggle]');
      if (ed) formUsuario(getUsuario(ed.dataset.edit), pintar);
      if (tg) {
        const u = getUsuario(tg.dataset.toggle);
        const activar = u.activo === false;
        if (!activar && u.rol === 'admin' && db.usuarios.filter((x) => x.rol === 'admin' && x.activo !== false).length <= 1) { toast('Debe quedar al menos un administrador activo'); return; }
        if (!confirmar(`¿${activar ? 'Activar' : 'Desactivar'} a ${u.nombre}?${activar ? '' : ' No podrá iniciar sesión; sus cotizaciones se conservan.'}`)) return;
        u.activo = activar; save(); pintar(); toast(activar ? 'Usuario activado' : 'Usuario desactivado');
      }
    });
  }

  function formUsuario(u, onSaved) {
    const d = u || { nombre: '', usuario: '', cargo: '', rol: 'vendedor' };
    const esYo = u && u.id === usuario.id;
    openModal(u ? 'Editar usuario' : 'Nuevo usuario', `
      <form id="frm" class="form-grid">
        <label class="field">Nombre completo * <input name="nombre" required value="${esc(d.nombre)}"></label>
        <label class="field">Cargo <span class="hint">Aparece en la firma de sus cotizaciones</span><input name="cargo" value="${esc(d.cargo)}" placeholder="Ej. Ejecutivo de ventas"></label>
        <label class="field">Usuario * <input name="usuario" required value="${esc(d.usuario)}" autocomplete="off"></label>
        <label class="field">Rol
          <select name="rol" ${esYo ? 'disabled' : ''}>
            <option value="vendedor" ${d.rol === 'vendedor' ? 'selected' : ''}>Vendedor</option>
            <option value="admin" ${d.rol === 'admin' ? 'selected' : ''}>Administrador</option>
          </select></label>
        <label class="field">${u ? 'Nueva contraseña <span class="hint">Déjala vacía para no cambiarla</span>' : 'Contraseña * <span class="hint">Mínimo 6</span>'}
          <input name="pass" type="password" minlength="6" ${u ? '' : 'required'} autocomplete="new-password"></label>
        <label class="field">Repite la contraseña <input name="pass2" type="password" minlength="6" autocomplete="new-password"></label>
        <p class="auth-err full" id="frmErr" style="text-align:left"></p>
        <div class="form-actions full"><button type="button" class="btn" data-close>Cancelar</button><button class="btn btn-primary">Guardar</button></div>
      </form>`, (root) => {
      $('#frm', root).addEventListener('submit', async (e) => {
        e.preventDefault();
        const f = Object.fromEntries(new FormData(e.target));
        const err = (m) => { $('#frmErr').textContent = m; };
        const login = f.usuario.trim().toLowerCase();
        if (!/^[a-z0-9._-]{3,30}$/.test(login)) return err('Usuario: 3 a 30 caracteres, sin espacios (letras, números, . _ -)');
        if (db.usuarios.some((x) => x.usuario === login && x.id !== u?.id)) return err('Ese usuario ya existe');
        if (f.pass || f.pass2) { if (f.pass !== f.pass2) return err('Las contraseñas no coinciden'); }
        const rol = esYo ? u.rol : f.rol;
        if (u && u.rol === 'admin' && rol !== 'admin' && db.usuarios.filter((x) => x.rol === 'admin' && x.activo !== false).length <= 1) return err('Debe quedar al menos un administrador');
        const datos = { nombre: f.nombre.trim(), cargo: f.cargo.trim(), usuario: login, rol };
        try { if (f.pass) Object.assign(datos, await crearCredenciales(f.pass)); } catch (ex) { return err(ex.message); }
        if (u) Object.assign(u, datos);
        else db.usuarios.push({ id: uid(), activo: true, creado: new Date().toISOString(), ...datos });
        save(); closeModal(); toast('Usuario guardado');
        if (esYo) pintarUsuarioUI();
        onSaved && onSaved();
      });
    });
  }

  /* =========================================================
     MI CUENTA
     ========================================================= */
  function viewCuenta() {
    setHeader('Mi cuenta');
    $('#view').innerHTML = `<div class="grid two-col">
      <div class="card card-pad">
        <h3 class="section-title">Mis datos</h3>
        <form id="frmDatos" class="form-grid">
          <label class="field">Nombre completo <input name="nombre" required value="${esc(usuario.nombre)}"></label>
          <label class="field">Cargo <input name="cargo" value="${esc(usuario.cargo || '')}"></label>
          <label class="field">Usuario <input value="${esc(usuario.usuario)}" disabled></label>
          <label class="field">Rol <input value="${esAdmin() ? 'Administrador' : 'Vendedor'}" disabled></label>
          <div class="form-actions full"><button class="btn btn-primary">Guardar datos</button></div>
        </form>
      </div>
      <div class="card card-pad">
        <h3 class="section-title">Cambiar contraseña</h3>
        <form id="frmPass" style="display:grid;gap:14px">
          <label class="field">Contraseña actual <input name="actual" type="password" required autocomplete="current-password"></label>
          <label class="field">Nueva contraseña <input name="pass" type="password" minlength="6" required autocomplete="new-password"></label>
          <label class="field">Repite la nueva <input name="pass2" type="password" minlength="6" required autocomplete="new-password"></label>
          <p class="auth-err" id="passErr" style="text-align:left"></p>
          <div class="form-actions" style="margin-top:0"><button class="btn btn-primary">Cambiar contraseña</button></div>
        </form>
      </div></div>`;
    $('#frmDatos').addEventListener('submit', (e) => {
      e.preventDefault();
      const f = Object.fromEntries(new FormData(e.target));
      usuario.nombre = f.nombre.trim(); usuario.cargo = f.cargo.trim();
      save(); pintarUsuarioUI(); toast('Datos guardados');
    });
    $('#frmPass').addEventListener('submit', async (e) => {
      e.preventDefault();
      const f = Object.fromEntries(new FormData(e.target));
      try {
        if (!(await verificarPass(usuario, f.actual))) { $('#passErr').textContent = 'La contraseña actual no es correcta'; return; }
        if (f.pass !== f.pass2) { $('#passErr').textContent = 'Las contraseñas nuevas no coinciden'; return; }
        Object.assign(usuario, await crearCredenciales(f.pass));
      } catch (ex) { $('#passErr').textContent = ex.message; return; }
      save(); e.target.reset(); $('#passErr').textContent = ''; toast('Contraseña actualizada');
    });
  }

  /* =========================================================
     PANEL
     ========================================================= */
  function viewDashboard() {
    setHeader('Panel', `<a class="btn btn-primary" href="#/cotizacion/nueva">+ Nueva cotización</a>`);
    const cots = visibles(db.cotizaciones);
    const porEstado = {}; const montoEstado = {};
    Object.keys(ESTADOS).forEach((k) => { porEstado[k] = 0; montoEstado[k] = 0; });
    cots.forEach((c) => { const e = estadoDe(c); porEstado[e]++; montoEstado[e] += calcular(c).total; });

    const decididas = porEstado.aceptada + porEstado.rechazada + porEstado.vencida;
    const tasa = decididas ? Math.round((porEstado.aceptada / decididas) * 100) : 0;
    const mes = todayISO().slice(0, 7);
    const delMes = cots.filter((c) => c.fecha?.startsWith(mes));
    const cerradoMes = delMes.filter((c) => c.estado === 'aceptada').reduce((s, c) => s + calcular(c).total, 0);

    const totalCount = cots.length || 1;
    const pipeline = Object.keys(ESTADOS).map((k) => porEstado[k] ? `<span style="width:${(porEstado[k] / totalCount) * 100}%;background:${ESTADOS[k].color}" title="${ESTADOS[k].label}: ${porEstado[k]}"></span>` : '').join('');

    const hoy = todayISO(); const en5 = addDays(hoy, 5);
    const porVencer = cots.filter((c) => c.estado === 'enviada' && c.validez >= hoy && c.validez <= en5)
      .sort((a, b) => a.validez.localeCompare(b.validez));
    const recientes = [...cots].sort((a, b) => (b.actualizado || '').localeCompare(a.actualizado || '')).slice(0, 6);

    $('#view').innerHTML = `
      <div class="grid kpis">
        <div class="card kpi"><div class="kpi-label">En seguimiento</div><div class="kpi-value">${money(montoEstado.enviada)}</div><div class="kpi-sub">${porEstado.enviada} cotización(es) enviada(s)</div></div>
        <div class="card kpi"><div class="kpi-label">Cerrado este mes</div><div class="kpi-value">${money(cerradoMes)}</div><div class="kpi-sub">${delMes.filter((c) => c.estado === 'aceptada').length} aceptada(s)</div></div>
        <div class="card kpi"><div class="kpi-label">Tasa de cierre</div><div class="kpi-value">${tasa}%</div><div class="kpi-sub">${porEstado.aceptada} de ${decididas} decididas</div></div>
        <div class="card kpi"><div class="kpi-label">Cotizaciones</div><div class="kpi-value">${cots.length}</div><div class="kpi-sub">${delMes.length} este mes</div></div>
      </div>
      <div class="grid two-col">
        <div class="card">
          <div class="card-head"><h3>Actividad reciente</h3><a href="#/cotizaciones" class="small">Ver todas →</a></div>
          ${recientes.length ? tablaCotizaciones(recientes, true) : `<div class="empty"><strong>Aún no hay cotizaciones</strong>Crea la primera con el botón “Nueva cotización”.</div>`}
        </div>
        <div class="stack">
          <div class="card card-pad">
            <h3 class="section-title">Embudo por estado</h3>
            <div class="pipeline">${pipeline}</div>
            <div class="legend">
              ${Object.keys(ESTADOS).map((k) => `<div class="legend-row"><span><span class="dot" style="background:${ESTADOS[k].color}"></span>${ESTADOS[k].label}</span><span class="small muted">${porEstado[k]} · ${money(montoEstado[k])}</span></div>`).join('')}
            </div>
          </div>
          <div class="card">
            <div class="card-head"><h3>Por vencer (5 días)</h3></div>
            ${porVencer.length ? `<div class="table-wrap"><table><tbody>${porVencer.map((c) => `
              <tr><td><a href="#/cotizacion/${c.id}" class="strong">${esc(c.numero)}</a><div class="small muted">${esc(getCliente(c.clienteId)?.nombre || '—')}</div></td>
              <td class="num small">${fmtDate(c.validez)}</td></tr>`).join('')}</tbody></table></div>`
              : `<div class="empty small">Nada por vencer pronto.</div>`}
          </div>
        </div>
      </div>
      ${esAdmin() ? `<div class="card" style="margin-top:16px">
        <div class="card-head"><h3>Rendimiento por usuario</h3><a href="#/usuarios" class="small">Gestionar usuarios →</a></div>
        <div class="table-wrap"><table>
          <thead><tr><th>Usuario</th><th class="num">Cotizaciones</th><th class="num">En seguimiento</th><th class="num">Cerrado (total)</th><th class="num">Tasa de cierre</th></tr></thead>
          <tbody>${db.usuarios.map((u) => {
            const cs = cots.filter((c) => c.ownerId === u.id);
            const suma = (arr) => arr.reduce((s, c) => s + calcular(c).total, 0);
            const ace = cs.filter((c) => c.estado === 'aceptada');
            const dec = cs.filter((c) => ['aceptada', 'rechazada', 'vencida'].includes(estadoDe(c))).length;
            return `<tr><td class="strong">${esc(u.nombre)}${u.activo === false ? ' <span class="small muted">(inactivo)</span>' : ''}</td>
              <td class="num">${cs.length}</td><td class="num">${money(suma(cs.filter((c) => estadoDe(c) === 'enviada')))}</td>
              <td class="num strong">${money(suma(ace))}</td><td class="num">${dec ? Math.round((ace.length / dec) * 100) + '%' : '—'}</td></tr>`;
          }).join('')}</tbody></table></div>
      </div>` : ''}`;
  }

  function tablaCotizaciones(lista, compacta = false) {
    return `<div class="table-wrap"><table>
      <thead><tr><th>N.º</th><th>Cliente</th>${esAdmin() ? '<th>Usuario</th>' : ''}${compacta ? '' : '<th>Fecha</th><th>Validez</th>'}<th>Estado</th><th class="num">Total</th>${compacta ? '' : '<th></th>'}</tr></thead>
      <tbody>${lista.map((c) => {
        const e = estadoDe(c); const t = calcular(c);
        return `<tr>
          <td><a href="#/cotizacion/${c.id}" class="strong">${esc(c.numero)}</a>${c.referencia ? `<div class="small muted">${esc(c.referencia)}</div>` : ''}</td>
          <td>${esc(getCliente(c.clienteId)?.nombre || '— Sin cliente —')}</td>
          ${esAdmin() ? `<td class="small">${esc(nombreUsuario(c.ownerId))}</td>` : ''}
          ${compacta ? '' : `<td>${fmtDate(c.fecha)}</td><td>${fmtDate(c.validez)}</td>`}
          <td>${badge(e)}</td>
          <td class="num strong">${money(t.total)}</td>
          ${compacta ? '' : `<td><div class="row-actions">
            <a class="icon-btn" href="#/ver/${c.id}" title="Ver / imprimir">⎙</a>
            <button class="icon-btn" data-dup="${c.id}" title="Duplicar">⧉</button>
            <button class="icon-btn" data-del="${c.id}" title="Eliminar">🗑</button>
          </div></td>`}
        </tr>`;
      }).join('')}</tbody></table></div>`;
  }

  /* =========================================================
     LISTA DE COTIZACIONES
     ========================================================= */
  const filtros = { q: '', estado: 'todas', usuario: '' };

  function viewCotizaciones() {
    setHeader('Cotizaciones', `<a class="btn btn-primary" href="#/cotizacion/nueva">+ Nueva cotización</a>`);
    $('#view').innerHTML = `
      <div class="card">
        <div class="toolbar">
          <input class="search" id="q" placeholder="Buscar por número, cliente o referencia…" value="${esc(filtros.q)}">
          ${esAdmin() ? `<select id="fUsuario"><option value="">Todos los usuarios</option>${db.usuarios.map((u) => `<option value="${u.id}" ${filtros.usuario === u.id ? 'selected' : ''}>${esc(u.nombre)}</option>`).join('')}</select>` : ''}
          <div class="chips" id="chips">
            ${['todas', ...Object.keys(ESTADOS)].map((k) => `<button class="chip ${filtros.estado === k ? 'active' : ''}" data-estado="${k}">${k === 'todas' ? 'Todas' : ESTADOS[k].label}</button>`).join('')}
          </div>
        </div>
        <div id="lista"></div>
      </div>`;

    const pintar = () => {
      const q = filtros.q.trim().toLowerCase();
      const lista = visibles(db.cotizaciones)
        .filter((c) => !esAdmin() || !filtros.usuario || c.ownerId === filtros.usuario)
        .filter((c) => filtros.estado === 'todas' || estadoDe(c) === filtros.estado)
        .filter((c) => !q || [c.numero, getCliente(c.clienteId)?.nombre, c.referencia].join(' ').toLowerCase().includes(q))
        .sort((a, b) => (b.fecha + b.numero).localeCompare(a.fecha + a.numero));
      $('#lista').innerHTML = lista.length ? tablaCotizaciones(lista)
        : `<div class="empty"><strong>No hay resultados</strong>${visibles(db.cotizaciones).length ? 'Prueba con otro filtro.' : 'Crea tu primera cotización.'}</div>`;
    };
    pintar();
    $('#fUsuario')?.addEventListener('change', (e) => { filtros.usuario = e.target.value; pintar(); });

    $('#q').addEventListener('input', (e) => { filtros.q = e.target.value; pintar(); });
    $('#chips').addEventListener('click', (e) => {
      const b = e.target.closest('[data-estado]'); if (!b) return;
      filtros.estado = b.dataset.estado;
      $$('.chip').forEach((x) => x.classList.toggle('active', x === b));
      pintar();
    });
    $('#lista').addEventListener('click', (e) => {
      const dup = e.target.closest('[data-dup]'); const del = e.target.closest('[data-del]');
      if (dup) { const nueva = duplicar(dup.dataset.dup); toast(`Duplicada como ${nueva.numero}`); location.hash = `#/cotizacion/${nueva.id}`; }
      if (del) {
        const c = getCot(del.dataset.del);
        if (confirmar(`¿Eliminar la cotización ${c.numero}? Esta acción no se puede deshacer.`)) {
          db.cotizaciones = db.cotizaciones.filter((x) => x.id !== c.id); save(); pintar(); toast('Cotización eliminada');
        }
      }
    });
  }

  function duplicar(id) {
    const o = getCot(id);
    const hoy = todayISO();
    const c = JSON.parse(JSON.stringify(o));
    Object.assign(c, {
      id: uid(), numero: siguienteNumero(), ownerId: usuario.id, estado: 'borrador', fecha: hoy, validez: addDays(hoy, db.config.validezDias),
      historial: [{ fecha: new Date().toISOString(), estado: 'borrador', nota: `Duplicada de ${o.numero}` }],
      creado: new Date().toISOString(), actualizado: new Date().toISOString(),
    });
    c.items.forEach((it) => { it.id = uid(); });
    db.cotizaciones.push(c); save();
    return c;
  }

  /* =========================================================
     EDITOR DE COTIZACIÓN
     ========================================================= */
  function viewEditor(id) {
    const cfg = db.config;
    const existente = id ? getCot(id) : null;
    if (id && !existente) { toast('Cotización no encontrada'); location.hash = '#/cotizaciones'; return; }
    const hoy = todayISO();
    // Trabajamos sobre una copia; sólo se guarda al presionar "Guardar".
    const cot = existente ? JSON.parse(JSON.stringify(existente)) : {
      id: uid(), numero: null, ownerId: usuario.id, clienteId: '', fecha: hoy, validez: addDays(hoy, cfg.validezDias), estado: 'borrador',
      items: [], descuentoGlobal: 0, aplicaImpuesto: true, notas: '', condiciones: cfg.condiciones, referencia: '',
      historial: [], creado: null, actualizado: null,
    };
    // Preselección de cliente al crear desde la lista de clientes
    if (!existente && nuevaParaCliente) { cot.clienteId = nuevaParaCliente; nuevaParaCliente = null; }
    let sucio = false;

    setHeader(existente ? `Cotización ${cot.numero}` : 'Nueva cotización', `
      ${existente ? `<a class="btn" href="#/ver/${cot.id}">⎙ Ver / imprimir</a>` : ''}
      <button class="btn btn-primary" id="btnGuardar">Guardar</button>`);

    const opcionesClientes = () => `<option value="">— Selecciona un cliente —</option>` +
      [...db.clientes].sort((a, b) => a.nombre.localeCompare(b.nombre)).map((c) => `<option value="${c.id}" ${c.id === cot.clienteId ? 'selected' : ''}>${esc(c.nombre)}${c.documento ? ' · ' + esc(c.documento) : ''}</option>`).join('');

    $('#view').innerHTML = `
      <div class="grid editor">
        <div class="stack">
          <div class="card card-pad">
            <div class="form-grid">
              <label class="field full">Cliente
                <div style="display:flex;gap:8px">
                  <select id="fCliente">${opcionesClientes()}</select>
                  <button class="btn" id="btnNuevoCliente" type="button" title="Nuevo cliente">+ Cliente</button>
                </div>
              </label>
              <label class="field">Fecha de emisión <input type="date" id="fFecha" value="${cot.fecha}"></label>
              <label class="field">Válida hasta <input type="date" id="fValidez" value="${cot.validez}"></label>
              <label class="field full">Referencia / asunto <input id="fRef" placeholder="Ej. Implementación de laboratorio de cómputo" value="${esc(cot.referencia)}"></label>
            </div>
          </div>

          <div class="card">
            <div class="card-head"><h3>Detalle</h3><span class="small muted" id="itemCount"></span></div>
            <div class="table-wrap">
              <table class="items-table">
                <thead><tr>
                  <th class="c-desc">Descripción</th><th class="c-un">Unidad</th><th class="c-qty num">Cant.</th>
                  <th class="c-price num">P. unit.</th><th class="c-disc num">Dsc. %</th><th class="c-total num">Importe</th><th class="c-del"></th>
                </tr></thead>
                <tbody id="items"></tbody>
              </table>
            </div>
            <div class="add-line">
              <input id="buscarProd" list="dlProductos" placeholder="Buscar producto del catálogo y presionar Enter…">
              <datalist id="dlProductos">${misProductos().map((p) => `<option value="${esc(p.codigo ? p.codigo + ' · ' : '')}${esc(p.nombre)}"></option>`).join('')}</datalist>
              <button class="btn" id="btnAddProd" type="button">Agregar</button>
              <button class="btn" id="btnAddLinea" type="button">+ Línea libre</button>
            </div>
          </div>

          <div class="card card-pad">
            <div class="form-grid">
              <label class="field full">Condiciones comerciales <textarea id="fCond" rows="4">${esc(cot.condiciones)}</textarea></label>
              <label class="field full">Notas internas <span class="hint">No se imprimen</span><textarea id="fNotas" rows="2">${esc(cot.notas)}</textarea></label>
            </div>
          </div>
        </div>

        <div class="stack sticky">
          <div class="card card-pad">
            <h3 class="section-title">Resumen</h3>
            <div class="totals" id="totales"></div>
            <div style="display:grid;gap:12px;margin-top:16px">
              <label class="field">Descuento global (%) <input type="number" min="0" max="100" step="0.01" id="fDescGlobal" value="${cot.descuentoGlobal || 0}"></label>
              <label class="check"><input type="checkbox" id="fImpuesto" ${cot.aplicaImpuesto ? 'checked' : ''}> Aplicar ${esc(cfg.impuestoNombre)} (${cfg.impuestoPct}%)</label>
              ${cfg.preciosIncluyenImpuesto ? `<div class="hint">Los precios incluyen ${esc(cfg.impuestoNombre)} (según configuración).</div>` : ''}
            </div>
          </div>

          <div class="card card-pad">
            <h3 class="section-title">Estado</h3>
            ${esAdmin() && existente ? `<p class="small muted" style="margin:-6px 0 10px">Creada por <b>${esc(nombreUsuario(cot.ownerId))}</b></p>` : ''}
            <select id="fEstado">${['borrador', 'enviada', 'aceptada', 'rechazada'].map((k) => `<option value="${k}" ${cot.estado === k ? 'selected' : ''}>${ESTADOS[k].label}</option>`).join('')}</select>
            ${estadoDe(cot) === 'vencida' ? `<p class="small" style="color:var(--st-vencida);margin:8px 0 0">⚠ La fecha de validez ya pasó.</p>` : ''}
            ${cot.historial?.length ? `<h4 class="small muted" style="margin:16px 0 8px">HISTORIAL</h4><ul class="timeline">${[...cot.historial].reverse().map((h) => `
              <li>${badge(h.estado)}<span class="muted small">${new Date(h.fecha).toLocaleString('es-PE', { dateStyle: 'short', timeStyle: 'short' })}${h.nota ? ' · ' + esc(h.nota) : ''}</span></li>`).join('')}</ul>` : ''}
          </div>

          ${existente ? `<div style="display:flex;gap:8px">
            <button class="btn btn-block" id="btnDuplicar">⧉ Duplicar</button>
            <button class="btn btn-danger btn-block" id="btnEliminar">Eliminar</button>
          </div>` : ''}
        </div>
      </div>`;

    const itemsEl = $('#items');

    function pintarItems() {
      if (!cot.items.length) {
        itemsEl.innerHTML = `<tr><td colspan="7"><div class="empty small"><strong>Sin ítems</strong>Busca un producto del catálogo o agrega una línea libre.</div></td></tr>`;
      } else {
        itemsEl.innerHTML = cot.items.map((it) => `
          <tr data-id="${it.id}">
            <td class="c-desc"><input data-f="descripcion" value="${esc(it.descripcion)}" placeholder="Descripción del ítem"></td>
            <td class="c-un"><input data-f="unidad" value="${esc(it.unidad)}"></td>
            <td class="c-qty"><input data-f="cantidad" type="number" step="any" min="0" class="num" value="${it.cantidad}"></td>
            <td class="c-price"><input data-f="precio" type="number" step="0.01" min="0" class="num" value="${it.precio}"></td>
            <td class="c-disc"><input data-f="descuento" type="number" step="0.01" min="0" max="100" class="num" value="${it.descuento || 0}"></td>
            <td class="c-total num strong" data-importe></td>
            <td class="c-del"><button class="icon-btn" data-quitar title="Quitar">✕</button></td>
          </tr>`).join('');
      }
      pintarTotales();
    }

    function pintarTotales() {
      const t = calcular(cot);
      t.lineas.forEach((l) => { const td = $(`tr[data-id="${l.id}"] [data-importe]`, itemsEl); if (td) td.textContent = nf.format(l.importe); });
      $('#itemCount').textContent = `${cot.items.length} ítem(s)`;
      $('#totales').innerHTML = `
        ${t.descuento ? `<div class="totals-row"><span class="muted">Importe bruto</span><span>${money(t.bruto)}</span></div>
        <div class="totals-row"><span class="muted">Descuento (${cot.descuentoGlobal}%)</span><span>− ${money(t.descuento)}</span></div>` : ''}
        <div class="totals-row"><span class="muted">${cot.aplicaImpuesto ? 'Op. gravada' : 'Subtotal'}</span><span>${money(t.subtotal)}</span></div>
        ${cot.aplicaImpuesto ? `<div class="totals-row"><span class="muted">${esc(cfg.impuestoNombre)} (${t.pct}%)</span><span>${money(t.impuesto)}</span></div>` : ''}
        <div class="totals-row total"><span>Total</span><span>${money(t.total)}</span></div>`;
    }

    const marcar = () => { sucio = true; };

    itemsEl.addEventListener('input', (e) => {
      const tr = e.target.closest('tr[data-id]'); const f = e.target.dataset.f; if (!tr || !f) return;
      const it = cot.items.find((x) => x.id === tr.dataset.id);
      it[f] = ['cantidad', 'precio', 'descuento'].includes(f) ? num(e.target.value) : e.target.value;
      marcar(); pintarTotales();
    });
    itemsEl.addEventListener('click', (e) => {
      if (!e.target.closest('[data-quitar]')) return;
      const id = e.target.closest('tr').dataset.id;
      cot.items = cot.items.filter((x) => x.id !== id); marcar(); pintarItems();
    });

    function agregarProducto() {
      const v = $('#buscarProd').value.trim().toLowerCase(); if (!v) return;
      const p = misProductos().find((p) => `${p.codigo ? p.codigo + ' · ' : ''}${p.nombre}`.toLowerCase() === v)
        || misProductos().find((p) => p.nombre.toLowerCase().includes(v) || (p.codigo || '').toLowerCase() === v);
      if (!p) { toast('Producto no encontrado en el catálogo'); return; }
      const ya = cot.items.find((x) => x.productoId === p.id);
      if (ya) ya.cantidad = num(ya.cantidad) + 1;
      else cot.items.push({ id: uid(), productoId: p.id, descripcion: p.nombre + (p.descripcion ? ` — ${p.descripcion}` : ''), unidad: p.unidad || 'UND', cantidad: 1, precio: num(p.precio), descuento: 0 });
      $('#buscarProd').value = ''; marcar(); pintarItems();
    }
    $('#buscarProd').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); agregarProducto(); } });
    $('#buscarProd').addEventListener('change', agregarProducto);
    $('#btnAddProd').addEventListener('click', agregarProducto);
    $('#btnAddLinea').addEventListener('click', () => {
      cot.items.push({ id: uid(), productoId: null, descripcion: '', unidad: 'UND', cantidad: 1, precio: 0, descuento: 0 });
      marcar(); pintarItems();
      const inputs = $$('input[data-f="descripcion"]', itemsEl); inputs[inputs.length - 1]?.focus();
    });

    $('#fCliente').addEventListener('change', (e) => { cot.clienteId = e.target.value; marcar(); });
    $('#btnNuevoCliente').addEventListener('click', () => formCliente(null, (c) => {
      cot.clienteId = c.id; $('#fCliente').innerHTML = opcionesClientes(); marcar();
    }));
    $('#fFecha').addEventListener('change', (e) => { cot.fecha = e.target.value; cot.validez = addDays(cot.fecha, cfg.validezDias); $('#fValidez').value = cot.validez; marcar(); });
    $('#fValidez').addEventListener('change', (e) => { cot.validez = e.target.value; marcar(); });
    $('#fRef').addEventListener('input', (e) => { cot.referencia = e.target.value; marcar(); });
    $('#fCond').addEventListener('input', (e) => { cot.condiciones = e.target.value; marcar(); });
    $('#fNotas').addEventListener('input', (e) => { cot.notas = e.target.value; marcar(); });
    $('#fDescGlobal').addEventListener('input', (e) => { cot.descuentoGlobal = Math.min(100, Math.max(0, num(e.target.value))); marcar(); pintarTotales(); });
    $('#fImpuesto').addEventListener('change', (e) => { cot.aplicaImpuesto = e.target.checked; marcar(); pintarTotales(); });
    $('#fEstado').addEventListener('change', (e) => { cot.estado = e.target.value; marcar(); });

    $('#btnGuardar').addEventListener('click', () => {
      if (!cot.clienteId) { toast('Selecciona un cliente'); $('#fCliente').focus(); return; }
      if (!cot.items.length) { toast('Agrega al menos un ítem'); return; }
      if (cot.items.some((i) => !String(i.descripcion).trim())) { toast('Hay ítems sin descripción'); return; }
      const ahora = new Date().toISOString();
      if (!existente) {
        cot.numero = siguienteNumero(); cot.creado = ahora;
        cot.historial = [{ fecha: ahora, estado: cot.estado }];
        db.cotizaciones.push(cot);
      } else {
        if (existente.estado !== cot.estado) cot.historial.push({ fecha: ahora, estado: cot.estado });
        Object.assign(existente, cot);
      }
      cot.actualizado = ahora;
      if (existente) existente.actualizado = ahora;
      sucio = false; save();
      toast(`Cotización ${cot.numero} guardada`);
      location.hash = `#/cotizacion/${cot.id}`;
      if (existente) viewEditor(cot.id);
    });

    if (existente) {
      $('#btnDuplicar').addEventListener('click', () => {
        if (sucio && !confirmar('Hay cambios sin guardar que no se copiarán. ¿Continuar?')) return;
        const n = duplicar(cot.id); toast(`Duplicada como ${n.numero}`); location.hash = `#/cotizacion/${n.id}`;
      });
      $('#btnEliminar').addEventListener('click', () => {
        if (!confirmar(`¿Eliminar la cotización ${cot.numero}? Esta acción no se puede deshacer.`)) return;
        db.cotizaciones = db.cotizaciones.filter((x) => x.id !== cot.id); save(); sucio = false;
        toast('Cotización eliminada'); location.hash = '#/cotizaciones';
      });
    }

    // Aviso de cambios sin guardar al salir de la vista
    editorSucio = () => sucio;

    pintarItems();
  }

  let editorSucio = () => false;

  /** Productos que el usuario puede usar en sus cotizaciones (admin: todos). */
  const misProductos = () => visibles(db.productos);

  /* =========================================================
     DOCUMENTO IMPRIMIBLE
     ========================================================= */
  function viewDocumento(id) {
    const cot = getCot(id);
    if (!cot) { toast('Cotización no encontrada'); location.hash = '#/cotizaciones'; return; }
    const cfg = db.config; const cli = getCliente(cot.clienteId) || {}; const t = calcular(cot);
    setHeader(`Cotización ${cot.numero}`, `
      <a class="btn" href="#/cotizacion/${cot.id}">✎ Editar</a>
      <button class="btn" id="btnCopiar">Copiar resumen</button>
      <button class="btn btn-primary" id="btnPrint">⎙ Imprimir / PDF</button>`);

    const empresaLineas = [cfg.ruc && `RUC: ${cfg.ruc}`, cfg.direccion, [cfg.telefono, cfg.email].filter(Boolean).join(' · '), cfg.web].filter(Boolean);

    $('#view').innerHTML = `
      <div class="doc-wrap"><article class="doc">
        <div class="doc-head">
          <div>
            ${cfg.logo ? `<img class="doc-logo" src="${cfg.logo}" alt="Logo">` : ''}
            <div class="doc-company">${esc(cfg.empresa)}</div>
            ${empresaLineas.map((l) => `<div>${esc(l)}</div>`).join('')}
          </div>
          <div class="doc-box">
            ${cfg.ruc ? `<div class="small">RUC ${esc(cfg.ruc)}</div>` : ''}
            <div class="t">COTIZACIÓN</div>
            <div class="n">${esc(cot.numero)}</div>
          </div>
        </div>

        <div class="doc-meta">
          <div>
            <div class="lbl">Cliente</div>
            <div class="strong">${esc(cli.nombre || '—')}</div>
            ${cli.documento ? `<div>RUC/DNI: ${esc(cli.documento)}</div>` : ''}
            ${cli.direccion ? `<div>${esc(cli.direccion)}</div>` : ''}
            ${cli.contacto ? `<div>Atención: ${esc(cli.contacto)}</div>` : ''}
            ${[cli.telefono, cli.email].filter(Boolean).length ? `<div>${esc([cli.telefono, cli.email].filter(Boolean).join(' · '))}</div>` : ''}
          </div>
          <div>
            <div class="lbl">Datos</div>
            <div>Fecha de emisión: <b>${fmtDate(cot.fecha)}</b></div>
            <div>Válida hasta: <b>${fmtDate(cot.validez)}</b></div>
            <div>Moneda: <b>${esc(cfg.monedaNombre)} (${esc(cfg.moneda)})</b></div>
            ${cot.referencia ? `<div>Referencia: <b>${esc(cot.referencia)}</b></div>` : ''}
          </div>
        </div>

        <table>
          <thead><tr><th style="width:36px">#</th><th>Descripción</th><th>Und.</th><th class="num">Cant.</th><th class="num">P. unit.</th>${t.lineas.some((l) => num(l.descuento)) ? '<th class="num">Dsc.</th>' : ''}<th class="num">Importe</th></tr></thead>
          <tbody>${t.lineas.map((l, i) => `<tr>
            <td>${i + 1}</td><td>${esc(l.descripcion)}</td><td>${esc(l.unidad)}</td>
            <td class="num">${l.cantidad}</td><td class="num">${nf.format(num(l.precio))}</td>
            ${t.lineas.some((x) => num(x.descuento)) ? `<td class="num">${num(l.descuento) ? l.descuento + '%' : '—'}</td>` : ''}
            <td class="num">${nf.format(l.importe)}</td></tr>`).join('')}
          </tbody>
        </table>

        <div class="doc-totals"><table><tbody>
          ${t.descuento ? `<tr><td>Importe bruto</td><td class="num">${money(t.bruto)}</td></tr><tr><td>Descuento (${cot.descuentoGlobal}%)</td><td class="num">− ${money(t.descuento)}</td></tr>` : ''}
          <tr><td>${cot.aplicaImpuesto ? 'Op. gravada' : 'Subtotal'}</td><td class="num">${money(t.subtotal)}</td></tr>
          ${cot.aplicaImpuesto ? `<tr><td>${esc(cfg.impuestoNombre)} (${t.pct}%)</td><td class="num">${money(t.impuesto)}</td></tr>` : ''}
          <tr class="grand"><td>TOTAL</td><td class="num">${money(t.total)}</td></tr>
        </tbody></table></div>
        <div class="doc-words">${esc(numeroALetras(t.total, cfg.monedaNombre))}</div>

        ${cot.condiciones ? `<div class="doc-section"><h4>Condiciones comerciales</h4><p>${esc(cot.condiciones)}</p></div>` : ''}

        <div class="doc-sign"><div>${(() => {
          const autor = getUsuario(cot.ownerId);
          return autor ? `${esc(autor.nombre)}${autor.cargo ? `<br><span class="muted">${esc(autor.cargo)}</span>` : ''}` : esc(cfg.firmante || cfg.empresa);
        })()}</div></div>
        ${cfg.piePagina ? `<div class="doc-foot">${esc(cfg.piePagina)}</div>` : ''}
      </article></div>`;

    $('#btnPrint').addEventListener('click', () => {
      const prev = document.title; document.title = `${cot.numero} - ${cli.nombre || ''}`;
      window.print(); document.title = prev;
    });
    $('#btnCopiar').addEventListener('click', async () => {
      const txt = `*${cfg.empresa}*\nCotización ${cot.numero}\nCliente: ${cli.nombre || '—'}\n` +
        t.lineas.map((l) => `• ${l.cantidad} ${l.unidad} ${l.descripcion}: ${money(l.importe)}`).join('\n') +
        `\n*Total: ${money(t.total)}*${cot.aplicaImpuesto ? ` (inc. ${cfg.impuestoNombre})` : ''}\nVálida hasta: ${fmtDate(cot.validez)}`;
      try { await navigator.clipboard.writeText(txt); toast('Resumen copiado (listo para WhatsApp o correo)'); }
      catch { toast('No se pudo copiar al portapapeles'); }
    });
  }

  /* =========================================================
     CLIENTES
     ========================================================= */
  function viewClientes() {
    setHeader('Clientes', `<button class="btn btn-primary" id="btnNuevo">+ Nuevo cliente</button>`);
    $('#view').innerHTML = `<div class="card">
      <div class="toolbar"><input class="search" id="q" placeholder="Buscar cliente por nombre, documento o contacto…"></div>
      <div id="lista"></div></div>`;
    const pintar = () => {
      const q = $('#q').value.trim().toLowerCase();
      const lista = db.clientes.filter((c) => !q || [c.nombre, c.documento, c.contacto, c.email].join(' ').toLowerCase().includes(q))
        .sort((a, b) => a.nombre.localeCompare(b.nombre));
      $('#lista').innerHTML = lista.length ? `<div class="table-wrap"><table>
        <thead><tr><th>Cliente</th><th>RUC/DNI</th><th>Contacto</th><th class="num">Cotizaciones</th><th class="num">Cerrado</th><th></th></tr></thead>
        <tbody>${lista.map((c) => {
          const cots = visibles(db.cotizaciones).filter((x) => x.clienteId === c.id);
          const cerrado = cots.filter((x) => x.estado === 'aceptada').reduce((s, x) => s + calcular(x).total, 0);
          return `<tr>
            <td class="strong">${esc(c.nombre)}<div class="small muted">${esc(c.direccion || '')}</div></td>
            <td>${esc(c.documento || '—')}</td>
            <td>${esc(c.contacto || '—')}<div class="small muted">${esc([c.telefono, c.email].filter(Boolean).join(' · '))}</div></td>
            <td class="num">${cots.length}</td><td class="num">${money(cerrado)}</td>
            <td><div class="row-actions">
              <button class="icon-btn" data-cot="${c.id}" title="Nueva cotización">＋</button>
              <button class="icon-btn" data-edit="${c.id}" title="Editar">✎</button>
              ${esAdmin() ? `<button class="icon-btn" data-del="${c.id}" title="Eliminar">🗑</button>` : ''}
            </div></td></tr>`;
        }).join('')}</tbody></table></div>`
        : `<div class="empty"><strong>Sin clientes</strong>Registra tu primer cliente.</div>`;
    };
    pintar();
    $('#q').addEventListener('input', pintar);
    $('#btnNuevo').addEventListener('click', () => formCliente(null, pintar));
    $('#lista').addEventListener('click', (e) => {
      const ed = e.target.closest('[data-edit]'), del = e.target.closest('[data-del]'), nc = e.target.closest('[data-cot]');
      if (ed) formCliente(getCliente(ed.dataset.edit), pintar);
      if (nc) { nuevaParaCliente = nc.dataset.cot; location.hash = '#/cotizacion/nueva'; }
      if (del) {
        const c = getCliente(del.dataset.del);
        const usadas = db.cotizaciones.filter((x) => x.clienteId === c.id).length;
        if (usadas) { toast(`No se puede eliminar: tiene ${usadas} cotización(es)`); return; }
        if (confirmar(`¿Eliminar al cliente ${c.nombre}?`)) { db.clientes = db.clientes.filter((x) => x.id !== c.id); save(); pintar(); toast('Cliente eliminado'); }
      }
    });
  }
  let nuevaParaCliente = null;

  function formCliente(cli, onSaved) {
    const c = cli || { nombre: '', documento: '', contacto: '', email: '', telefono: '', direccion: '' };
    openModal(cli ? 'Editar cliente' : 'Nuevo cliente', `
      <form id="frm" class="form-grid">
        <label class="field full">Razón social / Nombre * <input name="nombre" required value="${esc(c.nombre)}"></label>
        <label class="field">RUC / DNI <input name="documento" value="${esc(c.documento)}" inputmode="numeric"></label>
        <label class="field">Persona de contacto <input name="contacto" value="${esc(c.contacto)}"></label>
        <label class="field">Correo <input name="email" type="email" value="${esc(c.email)}"></label>
        <label class="field">Teléfono <input name="telefono" value="${esc(c.telefono)}"></label>
        <label class="field full">Dirección <input name="direccion" value="${esc(c.direccion)}"></label>
        <div class="form-actions full"><button type="button" class="btn" data-close>Cancelar</button><button class="btn btn-primary">Guardar</button></div>
      </form>`, (root) => {
      $('#frm', root).addEventListener('submit', (e) => {
        e.preventDefault();
        const data = Object.fromEntries(new FormData(e.target));
        data.nombre = data.nombre.trim(); if (!data.nombre) return;
        const doc = data.documento.trim();
        if (doc && db.clientes.some((x) => x.documento === doc && x.id !== cli?.id)) { toast('Ya existe un cliente con ese documento'); return; }
        let res;
        if (cli) { Object.assign(cli, data); res = cli; } else { res = { id: uid(), creadoPor: usuario.id, ...data }; db.clientes.push(res); }
        save(); closeModal(); toast('Cliente guardado'); onSaved && onSaved(res);
      });
    });
  }

  /* =========================================================
     PRODUCTOS
     ========================================================= */
  function viewProductos() {
    setHeader('Productos y servicios', `<button class="btn btn-primary" id="btnNuevo">+ Nuevo producto</button>`);
    $('#view').innerHTML = `<div class="card">
      <div class="toolbar"><input class="search" id="q" placeholder="Buscar por código o nombre…"></div>
      <div id="lista"></div></div>`;
    const pintar = () => {
      const q = $('#q').value.trim().toLowerCase();
      const lista = misProductos().filter((p) => !q || [p.codigo, p.nombre, p.descripcion, esAdmin() ? nombreUsuario(p.ownerId) : ''].join(' ').toLowerCase().includes(q))
        .sort((a, b) => (a.codigo || a.nombre).localeCompare(b.codigo || b.nombre));
      $('#lista').innerHTML = lista.length ? `<div class="table-wrap"><table>
        <thead><tr><th>Código</th><th>Nombre</th>${esAdmin() ? '<th>Usuario</th>' : ''}<th>Unidad</th><th class="num">Precio</th><th></th></tr></thead>
        <tbody>${lista.map((p) => `<tr>
          <td class="muted">${esc(p.codigo || '—')}</td>
          <td class="strong">${esc(p.nombre)}<div class="small muted">${esc(p.descripcion || '')}</div></td>
          ${esAdmin() ? `<td class="small">${esc(nombreUsuario(p.ownerId))}</td>` : ''}
          <td>${esc(p.unidad || '')}</td>
          <td class="num strong">${money(num(p.precio))}</td>
          <td><div class="row-actions">
            <button class="icon-btn" data-edit="${p.id}" title="Editar">✎</button>
            <button class="icon-btn" data-del="${p.id}" title="Eliminar">🗑</button>
          </div></td></tr>`).join('')}</tbody></table></div>`
        : `<div class="empty"><strong>Catálogo vacío</strong>Agrega productos o servicios para cotizar más rápido.</div>`;
    };
    pintar();
    $('#q').addEventListener('input', pintar);
    $('#btnNuevo').addEventListener('click', () => formProducto(null, pintar));
    $('#lista').addEventListener('click', (e) => {
      const ed = e.target.closest('[data-edit]'), del = e.target.closest('[data-del]');
      if (ed) formProducto(misProductos().find((p) => p.id === ed.dataset.edit), pintar);
      if (del) {
        const p = misProductos().find((x) => x.id === del.dataset.del);
        if (confirmar(`¿Eliminar "${p.nombre}" del catálogo? Las cotizaciones existentes no se modifican.`)) {
          db.productos = db.productos.filter((x) => x.id !== p.id); save(); pintar(); toast('Producto eliminado');
        }
      }
    });
  }

  function formProducto(prod, onSaved) {
    const p = prod || { codigo: '', nombre: '', descripcion: '', unidad: 'UND', precio: '' };
    const unidades = ['UND', 'SRV', 'HRS', 'MES', 'KG', 'M', 'M2', 'M3', 'LT', 'PZA', 'CJA', 'GLB', 'PTO'];
    openModal(prod ? 'Editar producto' : 'Nuevo producto', `
      <form id="frm" class="form-grid">
        <label class="field">Código <input name="codigo" value="${esc(p.codigo)}"></label>
        <label class="field">Unidad <input name="unidad" list="dlUn" value="${esc(p.unidad)}"><datalist id="dlUn">${unidades.map((u) => `<option value="${u}">`).join('')}</datalist></label>
        <label class="field full">Nombre * <input name="nombre" required value="${esc(p.nombre)}"></label>
        <label class="field full">Descripción <textarea name="descripcion" rows="2">${esc(p.descripcion)}</textarea></label>
        <label class="field">Precio unitario (${esc(db.config.moneda)}) * <input name="precio" type="number" step="0.01" min="0" required value="${p.precio}"></label>
        <div class="field"><span>&nbsp;</span><span class="hint">${db.config.preciosIncluyenImpuesto ? `Precio con ${esc(db.config.impuestoNombre)} incluido` : `Precio sin ${esc(db.config.impuestoNombre)}`}</span></div>
        <div class="form-actions full"><button type="button" class="btn" data-close>Cancelar</button><button class="btn btn-primary">Guardar</button></div>
      </form>`, (root) => {
      $('#frm', root).addEventListener('submit', (e) => {
        e.preventDefault();
        const data = Object.fromEntries(new FormData(e.target));
        data.precio = num(data.precio); data.nombre = data.nombre.trim(); data.unidad = (data.unidad || 'UND').toUpperCase();
        const dueno = prod?.ownerId || usuario.id;
        if (data.codigo && db.productos.some((x) => x.codigo === data.codigo && x.ownerId === dueno && x.id !== prod?.id)) { toast('Ese código ya existe'); return; }
        if (prod) Object.assign(prod, data); else db.productos.push({ id: uid(), ownerId: usuario.id, ...data });
        save(); closeModal(); toast('Producto guardado'); onSaved && onSaved();
      });
    });
  }

  /* =========================================================
     CONFIGURACIÓN
     ========================================================= */
  function viewConfig() {
    const c = db.config;
    setHeader('Configuración', `<button class="btn btn-primary" id="btnGuardarCfg">Guardar cambios</button>`);
    $('#view').innerHTML = `
      <div class="grid two-col">
        <div class="stack">
          <div class="card card-pad">
            <h3 class="section-title">Datos de la empresa</h3>
            <div class="form-grid">
              <label class="field full">Razón social <input id="empresa" value="${esc(c.empresa)}"></label>
              <label class="field">RUC <input id="ruc" value="${esc(c.ruc)}"></label>
              <label class="field">Teléfono <input id="telefono" value="${esc(c.telefono)}"></label>
              <label class="field">Correo <input id="email" value="${esc(c.email)}"></label>
              <label class="field">Web <input id="web" value="${esc(c.web)}"></label>
              <label class="field full">Dirección <input id="direccion" value="${esc(c.direccion)}"></label>
              <label class="field full">Firmante (aparece en la firma) <input id="firmante" placeholder="Ej. Juan Pérez — Gerente Comercial" value="${esc(c.firmante)}"></label>
              <div class="field full">Logo
                <div style="display:flex;gap:14px;align-items:center;flex-wrap:wrap">
                  <div class="logo-preview" id="logoPrev">${c.logo ? `<img src="${c.logo}" alt="">` : 'Sin logo'}</div>
                  <div style="display:grid;gap:6px">
                    <input type="file" id="logoFile" accept="image/*">
                    <button type="button" class="btn btn-sm" id="btnQuitarLogo">Quitar logo</button>
                    <span class="hint">PNG o JPG. Se redimensiona automáticamente.</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
          <div class="card card-pad">
            <h3 class="section-title">Textos por defecto</h3>
            <div class="form-grid">
              <label class="field full">Condiciones comerciales <textarea id="condiciones" rows="4">${esc(c.condiciones)}</textarea></label>
              <label class="field full">Pie de página <textarea id="piePagina" rows="2">${esc(c.piePagina)}</textarea></label>
            </div>
          </div>
        </div>
        <div class="stack">
          <div class="card card-pad">
            <h3 class="section-title">Moneda e impuesto</h3>
            <div class="form-grid">
              <label class="field">Símbolo <input id="moneda" value="${esc(c.moneda)}"></label>
              <label class="field">Nombre (en letras) <input id="monedaNombre" value="${esc(c.monedaNombre)}"></label>
              <label class="field">Impuesto <input id="impuestoNombre" value="${esc(c.impuestoNombre)}"></label>
              <label class="field">Porcentaje (%) <input id="impuestoPct" type="number" step="0.01" min="0" value="${c.impuestoPct}"></label>
              <label class="check full"><input type="checkbox" id="preciosIncluyenImpuesto" ${c.preciosIncluyenImpuesto ? 'checked' : ''}> Los precios ya incluyen el impuesto</label>
              <div class="full chips">
                <button type="button" class="chip" data-preset="PEN">S/ · IGV 18%</button>
                <button type="button" class="chip" data-preset="USD">US$ · IGV 18%</button>
                <button type="button" class="chip" data-preset="NONE">Sin impuesto</button>
              </div>
            </div>
          </div>
          <div class="card card-pad">
            <h3 class="section-title">Numeración y validez</h3>
            <div class="form-grid">
              <label class="field">Prefijo <input id="prefijo" value="${esc(c.prefijo)}"></label>
              <label class="field">Siguiente N.º <input id="siguiente" type="number" min="1" value="${c.siguiente}"></label>
              <label class="field full">Validez por defecto (días) <input id="validezDias" type="number" min="1" value="${c.validezDias}"></label>
            </div>
          </div>
          <div class="card card-pad">
            <h3 class="section-title">Respaldo de datos</h3>
            <p class="small muted" style="margin:0 0 12px">Los datos se guardan en este navegador. Exporta un respaldo periódicamente.</p>
            <div style="display:flex;gap:8px;flex-wrap:wrap">
              <button type="button" class="btn" id="btnExport">⭳ Exportar respaldo</button>
              <label class="btn">⭱ Importar respaldo<input type="file" id="importFile" accept=".json,application/json" hidden></label>
            </div>
            <button type="button" class="btn btn-danger btn-sm" id="btnReset" style="margin-top:12px">Borrar todos los datos</button>
          </div>
        </div>
      </div>`;

    let logo = c.logo;
    const campos = ['empresa', 'ruc', 'telefono', 'email', 'web', 'direccion', 'firmante', 'condiciones', 'piePagina', 'moneda', 'monedaNombre', 'impuestoNombre', 'prefijo'];

    $('#logoFile').addEventListener('change', (e) => {
      const f = e.target.files[0]; if (!f) return;
      const reader = new FileReader();
      reader.onload = () => {
        const img = new Image();
        img.onload = () => {
          const max = 400; const k = Math.min(1, max / Math.max(img.width, img.height));
          const cv = document.createElement('canvas'); cv.width = Math.round(img.width * k); cv.height = Math.round(img.height * k);
          cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
          logo = cv.toDataURL('image/png');
          $('#logoPrev').innerHTML = `<img src="${logo}" alt="">`;
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(f);
    });
    $('#btnQuitarLogo').addEventListener('click', () => { logo = ''; $('#logoPrev').textContent = 'Sin logo'; $('#logoFile').value = ''; });

    $$('[data-preset]').forEach((b) => b.addEventListener('click', () => {
      const p = b.dataset.preset;
      const set = (m, n, i, pct) => { $('#moneda').value = m; $('#monedaNombre').value = n; $('#impuestoNombre').value = i; $('#impuestoPct').value = pct; };
      if (p === 'PEN') set('S/', 'SOLES', 'IGV', 18);
      if (p === 'USD') set('US$', 'DÓLARES AMERICANOS', 'IGV', 18);
      if (p === 'NONE') $('#impuestoPct').value = 0;
    }));

    function valores() {
      const v = {}; campos.forEach((k) => { v[k] = $('#' + k).value; });
      v.impuestoPct = num($('#impuestoPct').value);
      v.siguiente = Math.max(1, parseInt($('#siguiente').value, 10) || 1);
      v.validezDias = Math.max(1, parseInt($('#validezDias').value, 10) || 15);
      v.preciosIncluyenImpuesto = $('#preciosIncluyenImpuesto').checked;
      v.logo = logo;
      return v;
    }

    $('#btnGuardarCfg').addEventListener('click', () => { Object.assign(db.config, valores()); save(); toast('Configuración guardada'); });

    $('#btnExport').addEventListener('click', () => {
      const blob = new Blob([JSON.stringify(db, null, 2)], { type: 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob); a.download = `cerrao-respaldo-${todayISO()}.json`; a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    });
    $('#importFile').addEventListener('change', (e) => {
      const f = e.target.files[0]; if (!f) return;
      const r = new FileReader();
      r.onload = () => {
        try {
          const data = JSON.parse(r.result);
          if (!data || !Array.isArray(data.cotizaciones)) throw new Error('formato');
          if (!confirmar('Esto reemplazará todos los datos actuales por los del respaldo. ¿Continuar?')) return;
          const usuarios = data.usuarios?.length ? data.usuarios : db.usuarios;
          db = { config: { ...DEFAULT_CONFIG, ...data.config }, usuarios, clientes: data.clientes || [], productos: data.productos || [], cotizaciones: data.cotizaciones };
          // Respaldos antiguos (sin usuarios): los datos pasan al admin actual
          [...db.productos, ...db.cotizaciones].forEach((x) => { if (!x.ownerId || !getUsuario(x.ownerId)) x.ownerId = usuario.id; });
          save(); toast('Respaldo importado');
          const yo = db.usuarios.find((u) => u.id === usuario.id && u.rol === 'admin' && u.activo !== false);
          if (yo) { usuario = yo; viewConfig(); } else cerrarSesion();
        } catch { toast('El archivo no es un respaldo válido de Cerrao'); }
      };
      r.readAsText(f);
    });
    $('#btnReset').addEventListener('click', () => {
      if (!confirmar('¿Borrar TODOS los datos (usuarios, cotizaciones, clientes, productos y configuración)? No se puede deshacer. Exporta un respaldo antes.')) return;
      db = { config: { ...DEFAULT_CONFIG }, usuarios: [], clientes: [], productos: [], cotizaciones: [] };
      save(); toast('Datos borrados'); cerrarSesion();
    });
  }

  /* ---------------- Arranque ---------------- */
  let hashActual = location.hash;
  window.addEventListener('hashchange', () => {
    if (editorSucio() && !confirmar('Tienes cambios sin guardar. ¿Salir de todas formas?')) {
      history.replaceState(null, '', hashActual); // permanecer en el editor
      return;
    }
    editorSucio = () => false; hashActual = location.hash; router();
  });
  window.addEventListener('beforeunload', (e) => { if (editorSucio()) { e.preventDefault(); e.returnValue = ''; } });

  document.addEventListener('click', (e) => { if (e.target.closest('[data-close]') || e.target.id === 'modal') closeModal(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !$('#modal').hidden) closeModal(); });
  $('#menuBtn').addEventListener('click', () => $('#sidebar').classList.toggle('open'));
  $('#btnLogout').addEventListener('click', cerrarSesion);

  router();
})();
